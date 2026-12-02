using System.Data.Common;
using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using quickgo.API.Controllers;
using quickgo.API.Security;
using quickgo.Infrastructure.Data;

namespace quickgo.Tests;

public class SaludTests {
    private const string ConexionLocal =
        "Host=127.0.0.1;Port=1;Database=quickgo_test;Username=quickgo_test";

    [Theory]
    [InlineData(true, HttpStatusCode.OK)]
    [InlineData(false, HttpStatusCode.ServiceUnavailable)]
    public async Task Health_PublicoReportaDisponibilidadDeLaBase(bool conecta, HttpStatusCode estado) {
        // AuthController pertenece al ensamblado que contiene el punto de entrada de la API.
        await using var api = new WebApplicationFactory<AuthController>();
        await using var factory = api.WithWebHostBuilder(builder => {
            builder.UseEnvironment("Testing");
            builder.UseSetting("ConnectionStrings:PostgresConnection", ConexionLocal);
            builder.UseSetting("Jwt:Key", "clave-local-de-prueba-de-integracion");
            builder.ConfigureServices(services => {
                services.Remove(services.Single(descriptor =>
                    descriptor.ServiceType == typeof(IHostedService) &&
                    descriptor.ImplementationType == typeof(MigracionesHostedService)));
                services.RemoveAll<IDbContextOptionsConfiguration<QuickGoDbContext>>();
                services.AddDbContext<QuickGoDbContext>(options => {
                    if (conecta)
                        options.UseInMemoryDatabase("SaludTests");
                    else
                        options.UseNpgsql(ConexionLocal).AddInterceptors(new ConexionBloqueada());
                });
                services.AddAuthorization(options => {
                    options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
                });
            });
        });
        using var cliente = factory.CreateClient();

        using var respuesta = await cliente.GetAsync("/health");

        Assert.Equal(estado, respuesta.StatusCode);
        if (conecta) {
            using var cuerpo = JsonDocument.Parse(await respuesta.Content.ReadAsStringAsync());
            Assert.Equal("Healthy", cuerpo.RootElement.GetProperty("status").GetString());
        }
    }

    private sealed class ConexionBloqueada : DbConnectionInterceptor {
        public override ValueTask<InterceptionResult> ConnectionOpeningAsync(
            DbConnection connection, ConnectionEventData eventData, InterceptionResult result,
            CancellationToken cancellationToken = default) =>
            throw new InvalidOperationException("PostgreSQL no disponible en esta prueba.");
    }
}
