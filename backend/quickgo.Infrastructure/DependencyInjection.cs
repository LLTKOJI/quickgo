using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using quickgo.Application.Interfaces;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;
using quickgo.Application.Features.Subastas;
using quickgo.Infrastructure.Security;

namespace quickgo.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString)
    {

        connectionString = NormalizarConexionPostgres(connectionString);
        // 1. Acceso a PostgreSQL
        services.AddDbContext<QuickGoDbContext>(options =>
            options.UseNpgsql(connectionString, postgres => postgres.EnableRetryOnFailure()));

        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddSingleton<IPasswordHasher, Pbkdf2PasswordHasher>();

        // 2. Repositorios
        services.AddScoped<IDireccionRepository, DireccionRepository>();
        services.AddScoped<IFacturaRepository, FacturaRepository>();
        services.AddScoped<IVehiculoRepository, VehiculoRepository>();
        services.AddScoped<ITipoVehiculoRepository, TipoVehiculoRepository>();
        services.AddScoped<IDocumentoVehiculoRepository, DocumentoVehiculoRepository>();
        services.AddScoped<IAsignacionRepository, AsignacionRepository>();
        services.AddScoped<IEmpresaRepository, EmpresaRepository>();
        services.AddScoped<ISubastaRepository, SubastaRepository>();
        services.AddScoped<SubastaCierreService>();
        services.AddScoped<IRolRepository, RolRepository>();
        services.AddScoped<IUsuarioRepository, UsuarioRepository>();
        services.AddScoped<IConductorRepository, ConductorRepository>();
        services.AddScoped<IClienteRepository, ClienteRepository>();
        services.AddScoped<IContactoRepository, ContactoRepository>();
        services.AddScoped<ICatalogoGeograficoRepository, CatalogoGeograficoRepository>();
        services.AddScoped<IMonedaRepository, MonedaRepository>();
        services.AddScoped<IEnvioRepository, EnvioRepository>();

        return services;
    }

    private static string NormalizarConexionPostgres(string valor)
    {
        valor = valor.Trim();
        if (!valor.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !valor.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            return valor;
        }

        if (!Uri.TryCreate(valor, UriKind.Absolute, out var uri) || uri.Host.Length == 0 ||
            uri.UserInfo.Length == 0 || uri.AbsolutePath.Length <= 1 || uri.Fragment.Length != 0 ||
            (!uri.IsDefaultPort && uri.Port == 0))
        {
            throw new InvalidOperationException("La URL PostgreSQL debe incluir usuario, host y base de datos.");
        }

        var credenciales = uri.UserInfo.Split(':', 2);
        if (credenciales[0].Length == 0)
        {
            throw new InvalidOperationException("La URL PostgreSQL debe incluir un usuario.");
        }

        var conexion = new NpgsqlConnectionStringBuilder
        {
            Host = uri.IdnHost,
            Port = uri.IsDefaultPort ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath[1..]),
            Username = Uri.UnescapeDataString(credenciales[0]),
            SslMode = SslMode.Require
        };
        if (credenciales.Length == 2)
        {
            conexion.Password = Uri.UnescapeDataString(credenciales[1]);
        }

        // Neon puede incluir channel_binding=require en la URL que entrega.
        foreach (var parametro in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var par = parametro.Split('=', 2);
            if (par.Length == 2 && Uri.UnescapeDataString(par[0]).Equals("channel_binding", StringComparison.OrdinalIgnoreCase) &&
                Uri.UnescapeDataString(par[1]).Equals("require", StringComparison.OrdinalIgnoreCase))
            {
                conexion.ChannelBinding = ChannelBinding.Require;
            }
        }

        return conexion.ConnectionString;
    }
}
