using Microsoft.EntityFrameworkCore;
using quickgo.Application.Interfaces;
using quickgo.Domain.enums;
using quickgo.Domain.Enums;
using quickgo.Domain.entities;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Data.Configurations;

namespace quickgo.API.Security;

/// <summary>
/// Crea cuentas y un viaje de demostración solo en Development, con el esquema existente.
/// Asi el frontend se puede probar sin tener que registrar empresas a mano.
/// </summary>
public class DemoSeedHostedService : IHostedService
{
    private const string PasswordDemo = "Demo1234!";
    private const string EmailConductorDemo = "cond@quickgo.demo";
    private static readonly Guid EnvioDemoId = Guid.Parse("d3e00000-0001-4000-8000-000000000001");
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
        if (!_environment.IsDevelopment() || !_configuration.GetValue<bool>("SembrarDemo"))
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
                (EmailConductorDemo, "Conductor", "Demo", RolConfiguration.ConductorId),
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

    private static async Task AsegurarViajeAsync(QuickGoDbContext db, Guid empresaId, Guid conductorId, CancellationToken ct)
    {
        // El ID del envío es estable: al reiniciar se conserva cualquier cambio de estado.
        if (await db.Envios.IgnoreQueryFilters().AnyAsync(e => e.Id == EnvioDemoId, ct))
            return;

        var tipo = await db.TipoVehiculos.OrderBy(t => t.Nombre).FirstAsync(ct);
        var ciudad = await db.Ciudades.FirstOrDefaultAsync(c => c.Nombre == "Tegucigalpa", ct);
        if (ciudad is null)
        {
            var departamento = await db.Departamentos.FirstOrDefaultAsync(
                d => d.PaisId == PaisConfiguration.HondurasId
                    && (d.Nombre == "Francisco Morazán" || d.Nombre == "Francisco Morazan"), ct);
            if (departamento is null)
            {
                departamento = new Departamento { Id = Guid.NewGuid(), PaisId = PaisConfiguration.HondurasId, Nombre = "Francisco Morazán" };
                db.Departamentos.Add(departamento);
            }
            ciudad = new Ciudad { Id = Guid.NewGuid(), DepartamentoId = departamento.Id, Nombre = "Tegucigalpa" };
            db.Ciudades.Add(ciudad);
        }

        var cliente = new Cliente {
            Id = Guid.NewGuid(), EmpresaId = empresaId, PrimerNombre = "Cliente", PrimerApellido = "Demo",
            TipoCliente = "Persona", Telefono = "00000000"
        };
        var origen = new Direccion {
            Id = Guid.NewGuid(), EmpresaId = empresaId, ClienteId = cliente.Id, CiudadId = ciudad.Id,
            CallePrincipal = "Bodega Demo", Lat = 14.0723m, Lng = -87.1921m
        };
        var destino = new Direccion {
            Id = Guid.NewGuid(), EmpresaId = empresaId, ClienteId = cliente.Id, CiudadId = ciudad.Id,
            CallePrincipal = "Entrega Demo", Lat = 14.0877m, Lng = -87.2035m
        };
        var vehiculo = await db.Vehiculos.IgnoreQueryFilters()
            .SingleOrDefaultAsync(v => v.EmpresaId == empresaId && v.Placa == "DEMO01", ct);
        if (vehiculo is null)
        {
            vehiculo = new Vehiculo {
                VehiculoId = Guid.NewGuid(), EmpresaId = empresaId, TipoVehiculoId = tipo.TipoVehiculoId,
                Placa = "DEMO01", Propiedad = PropiedadVehiculo.Propio, Estado = EstadoVehiculo.EnServicio
            };
            db.Vehiculos.Add(vehiculo);
        }

        db.Clientes.Add(cliente);
        db.Direcciones.AddRange(origen, destino);
        db.Envios.Add(new Envio {
            Id = EnvioDemoId, EmpresaId = empresaId, ClienteId = cliente.Id,
            OrigenDireccionId = origen.Id, DestinoDireccionId = destino.Id,
            VehiculoId = vehiculo.VehiculoId, ConductorId = conductorId, Estado = EstadoEnvio.Asignado,
            TipoServicio = TipoServicio.Carga, FechaProgramada = DateTimeOffset.UtcNow.AddHours(1), Tarifa = 500
        });
        await db.SaveChangesAsync(ct);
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
            var usuario = await db.Usuarios.IgnoreQueryFilters()
                .FirstOrDefaultAsync(u => u.Email == email, cancellationToken);
            if (usuario is null)
            {
                usuario = new Usuario
                {
                    Id = Guid.NewGuid(),
                    EmpresaId = empresa.Id,
                    RolId = rolId,
                    PrimerNombre = nombreUsuario,
                    PrimerApellido = apellido,
                    Email = email,
                    PasswordHash = hash,
                    Activo = true,
                };
                db.Usuarios.Add(usuario);
            }

            // Completa también las cuentas demo creadas por versiones anteriores del seed.
            if (email != EmailConductorDemo || usuario.EmpresaId != empresa.Id
                || usuario.RolId != RolConfiguration.ConductorId)
                continue;

            if (!await db.Conductores.IgnoreQueryFilters()
                    .AnyAsync(c => c.Id == usuario.Id, cancellationToken))
            {
                db.Conductores.Add(new Conductor
                {
                    Id = usuario.Id,
                    Usuario = usuario,
                    EmpresaId = empresa.Id,
                    TipoConductor = TipoConductor.Interno,
                    Licencia = "QUICKGO-DEMO",
                    VenceLicencia = DateOnly.FromDateTime(DateTime.UtcNow).AddYears(5),
                });
            }

            await db.SaveChangesAsync(cancellationToken);
            await AsegurarViajeAsync(db, empresa.Id, usuario.Id, cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
