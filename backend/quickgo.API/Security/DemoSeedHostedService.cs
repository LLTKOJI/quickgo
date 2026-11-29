using Microsoft.EntityFrameworkCore;
using quickgo.Application.Interfaces;
using quickgo.Domain.enums;
using quickgo.Domain.entities;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Data.Configurations;

namespace quickgo.API.Security;

/// <summary>
/// Crea cuentas de demostracion solo en Development, DESPUES de aplicar las migraciones.
/// Asi el frontend se puede probar sin tener que registrar empresas a mano.
/// </summary>
public class DemoSeedHostedService : IHostedService
{
    private const string PasswordDemo = "Demo1234!";
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;
    private readonly IPasswordHasher _hasher;

    public DemoSeedHostedService(
        IServiceScopeFactory scopeFactory,
        IWebHostEnvironment environment,
        IConfiguration configuration,
        IPasswordHasher hasher)
    {
        _scopeFactory = scopeFactory;
        _environment = environment;
        _configuration = configuration;
        _hasher = hasher;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment() || !_configuration.GetValue<bool>("MigrarAlIniciar"))
        {
            return;
        }

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<QuickGoDbContext>();
        var hash = _hasher.Hash(PasswordDemo);

        await AsegurarEmpresaAsync(
            db,
            "Transportista Demo",
            "transportista-demo",
            "0801999999999",
            TipoEmpresa.Transportista,
            new[]
            {
                ("admin@quickgo.demo", "Admin", "Demo", RolConfiguration.AdminId),
                ("desp@quickgo.demo", "Despacho", "Demo", RolConfiguration.DespachadorId),
                ("cond@quickgo.demo", "Conductor", "Demo", RolConfiguration.ConductorId),
            },
            hash,
            cancellationToken);

        await AsegurarEmpresaAsync(
            db,
            "Contratante Demo",
            "contratante-demo",
            "0801999999998",
            TipoEmpresa.Contratante,
            new[]
            {
                ("contratante@quickgo.demo", "Contratante", "Demo", RolConfiguration.ContratanteId),
            },
            hash,
            cancellationToken);
    }

    private async Task AsegurarEmpresaAsync(
        QuickGoDbContext db,
        string nombre,
        string slug,
        string rtn,
        TipoEmpresa tipo,
        IEnumerable<(string Email, string Nombre, string Apellido, Guid RolId)> usuarios,
        string hash,
        CancellationToken cancellationToken)
    {
        var empresa = await db.Empresas.IgnoreQueryFilters()
            .FirstOrDefaultAsync(e => e.Slug == slug, cancellationToken);

        if (empresa is null)
        {
            empresa = new Empresa
            {
                Id = Guid.NewGuid(),
                NombreComercial = nombre,
                RazonSocial = nombre,
                Slug = slug,
                Rtn = rtn,
                Tipo = tipo,
                Activa = true,
            };
            db.Empresas.Add(empresa);
            await db.SaveChangesAsync(cancellationToken);
        }

        foreach (var (email, nombreUsuario, apellido, rolId) in usuarios)
        {
            var existe = await db.Usuarios.IgnoreQueryFilters()
                .AnyAsync(u => u.Email == email, cancellationToken);
            if (existe)
            {
                continue;
            }

            db.Usuarios.Add(new Usuario
            {
                Id = Guid.NewGuid(),
                EmpresaId = empresa.Id,
                RolId = rolId,
                PrimerNombre = nombreUsuario,
                PrimerApellido = apellido,
                Email = email,
                PasswordHash = hash,
                Activo = true,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
