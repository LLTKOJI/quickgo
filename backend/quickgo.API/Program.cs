using DotNetEnv;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;
using quickgo.Infrastructure;
using quickgo.Infrastructure.Data;
using quickgo.API.Middleware;
using quickgo.API.Security;
using quickgo.Application;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
{
    // No se importan claves de un archivo .env en Production.
    try
    {
        Env.TraversePath().Load();
    }
    catch (FileNotFoundException)
    {
        // Sin .env: se usan las variables de entorno del sistema.
    }

    builder.Configuration.AddJsonFile("appsettings.Development.local.json", optional: true)
        .AddEnvironmentVariables()
        .AddCommandLine(args);
}

if (Environment.GetEnvironmentVariable("PORT") is { } port)
{
    if (!int.TryParse(port, out var number) || number is < 1 or > 65535)
    {
        throw new InvalidOperationException("PORT debe ser un puerto válido entre 1 y 65535.");
    }

    builder.WebHost.UseUrls($"http://0.0.0.0:{number}");
}

var connectionString = builder.Configuration.GetConnectionString("PostgresConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    connectionString = Environment.GetEnvironmentVariable("DATABASE_URL");
}

if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Falta la conexión PostgreSQL. Define ConnectionStrings__PostgresConnection o DATABASE_URL.");
}

var migrarAlIniciar = Environment.GetEnvironmentVariable("QUICKGO_MIGRAR_AL_INICIAR");
if (!builder.Environment.IsDevelopment() || migrarAlIniciar is not null)
{
    builder.Configuration["MigrarAlIniciar"] =
        string.Equals(migrarAlIniciar, "true", StringComparison.OrdinalIgnoreCase) ? "true" : "false";
}

builder.Services.AddApplication();
builder.Services.AddInfrastructure(connectionString);
builder.Services.AddQuickGoAuth(builder.Configuration, builder.Environment);
builder.Services.AddHostedService<MigracionesHostedService>();
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<DemoSeedHostedService>();
    builder.Services.AddHostedService<SeguimientoAutomaticoHostedService>();
}
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info = new()
        {
            Title = "QuickGo API",
            Version = "v1",
            Description = "API REST de QuickGo. Autenticacion JWT Bearer. La empresa se toma del token (empresaId); no enviar empresaId en el body. Errores en formato ProblemDetails."
        };
        document.Components ??= new();
        document.Components.SecuritySchemes ??= new Dictionary<string, Microsoft.OpenApi.IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new Microsoft.OpenApi.OpenApiSecurityScheme
        {
            Type = Microsoft.OpenApi.SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = Microsoft.OpenApi.ParameterLocation.Header,
            Description = "Ingresa el token JWT obtenido en POST /api/auth/login."
        };
        return Task.CompletedTask;
    });
    options.AddOperationTransformer((operation, context, cancellationToken) =>
    {
        var metadata = context.Description.ActionDescriptor.EndpointMetadata;
        var hasAuthorize = metadata.OfType<Microsoft.AspNetCore.Authorization.IAuthorizeData>().Any();
        var hasAllowAnonymous = metadata.OfType<Microsoft.AspNetCore.Authorization.IAllowAnonymous>().Any();
        if (hasAuthorize && !hasAllowAnonymous)
        {
            operation.Security ??= [];
            var requirement = new Microsoft.OpenApi.OpenApiSecurityRequirement
            {
                [new Microsoft.OpenApi.OpenApiSecuritySchemeReference("Bearer", null)] = []
            };
            operation.Security.Add(requirement);
        }
        return Task.CompletedTask;
    });
});
builder.Services.AddProblemDetails();

builder.Services.AddControllers()
    .AddJsonOptions(options =>
        // Los enums viajan como texto con el nombre exacto de cada valor
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

const string frontendCors = "frontend";
var origins = ListaConfigurada(builder.Configuration["Cors:AllowedOrigins"])
    .Select(origen =>
    {
        if (!Uri.TryCreate(origen, UriKind.Absolute, out var uri) ||
            uri.Scheme is not ("http" or "https") ||
            uri.HostNameType is UriHostNameType.Unknown || uri.Host.Contains('*') ||
            uri.AbsolutePath != "/" || uri.Query.Length != 0 ||
            uri.Fragment.Length != 0 || uri.UserInfo.Length != 0)
        {
            throw new InvalidOperationException("Cors__AllowedOrigins debe contener orígenes HTTP(S) sin rutas ni comodines.");
        }

        return uri.GetLeftPart(UriPartial.Authority);
    })
    .ToList();

if (builder.Environment.IsDevelopment())
{
    origins.AddRange(["http://localhost:5173", "http://127.0.0.1:5173"]);
}

builder.Services.AddCors(options =>
{
    options.AddPolicy(frontendCors, policy =>
        policy.WithOrigins(origins.Distinct(StringComparer.OrdinalIgnoreCase).ToArray())
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var proxyOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
    ForwardLimit = 1
};
foreach (var red in ListaConfigurada(builder.Configuration["Proxy:TrustedNetworks"]))
{
    if (!System.Net.IPNetwork.TryParse(red, out var network) || network.PrefixLength == 0)
    {
        throw new InvalidOperationException("Proxy__TrustedNetworks debe contener redes CIDR específicas del proxy.");
    }

    proxyOptions.KnownIPNetworks.Add(network);
}

var app = builder.Build();

// Render termina TLS; la API no redirige el tráfico HTTP interno.
app.UseForwardedHeaders(proxyOptions);
app.UseGlobalValidationExceptionHandler();

app.MapGet("/health", async (QuickGoDbContext dbContext, CancellationToken cancellationToken) =>
    await dbContext.Database.CanConnectAsync(cancellationToken)
        ? Results.Ok(new { status = "Healthy" })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable))
    .AllowAnonymous();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(options =>
    {
        options
            .WithTitle("QuickGo API")
            .WithTheme(ScalarTheme.Default)
            .WithDefaultHttpClient(ScalarTarget.CSharp, ScalarClient.HttpClient);
    });
}
else
{
    app.UseExceptionHandler();
}

app.UseStatusCodePages(); // 401, 403 y 404 tambiÃ©n salen como ProblemDetails
app.UseCors(frontendCors);
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

static string[] ListaConfigurada(string? valor) =>
    valor?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries) ?? [];
