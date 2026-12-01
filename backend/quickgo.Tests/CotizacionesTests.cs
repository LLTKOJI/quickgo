using Microsoft.AspNetCore.Mvc;
using quickgo.API.Controllers;
using quickgo.Application.Features.Envios.DTOs;
using quickgo.Application.Interfaces;
using quickgo.Application.Services;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Domain.Enums;
using quickgo.Domain.enums;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

public class CotizacionesTests
{
    private static readonly Guid CotizacionVigenteA = Guid.Parse("11111111-0000-0000-0000-000000000001");
    private static readonly Guid CotizacionVencidaA = Guid.Parse("11111111-0000-0000-0000-000000000002");
    private static readonly Guid CotizacionAceptadaA = Guid.Parse("11111111-0000-0000-0000-000000000003");
    private static readonly Guid CotizacionVigenteB = Guid.Parse("22222222-0000-0000-0000-000000000001");

    private readonly Entorno _entorno = new();

    public CotizacionesTests()
    {
        Sembrar();
    }

    [Fact]
    public async Task Listar_SoloDevuelveCotizacionesDeLaEmpresaDelToken()
    {
        var controller = CrearController(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));

        var resultado = await controller.Listar(new CotizacionFiltroQuery(), default);

        var ok = Assert.IsType<OkObjectResult>(resultado);
        var respuesta = Assert.IsType<CotizacionListadoResponse>(ok.Value);
        Assert.Equal(3, respuesta.Total);
        Assert.Equal(3, respuesta.Items.Count);
        Assert.DoesNotContain(respuesta.Items, i => i.Id == CotizacionVigenteB);
        Assert.All(respuesta.Items, i => {
            Assert.Equal("Cliente A", i.ClienteNombre);
            Assert.Contains("Tegucigalpa", i.OrigenTexto);
        });
    }

    [Theory]
    [InlineData(EstadoCotizacion.Vigente)]
    [InlineData(EstadoCotizacion.Aceptada)]
    [InlineData(EstadoCotizacion.Vencida)]
    public async Task Listar_FiltraPorEstado(EstadoCotizacion estado)
    {
        var controller = CrearController(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));

        var resultado = await controller.Listar(new CotizacionFiltroQuery { Estado = estado }, default);

        var ok = Assert.IsType<OkObjectResult>(resultado);
        var respuesta = Assert.IsType<CotizacionListadoResponse>(ok.Value);
        Assert.NotEmpty(respuesta.Items);
        Assert.All(respuesta.Items, i => Assert.Equal(estado, i.Estado));
    }

    [Fact]
    public async Task Listar_PaginaLosResultados()
    {
        var controller = CrearController(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));

        var resultado = await controller.Listar(new CotizacionFiltroQuery { Pagina = 2, TamanoPagina = 2 }, default);

        var ok = Assert.IsType<OkObjectResult>(resultado);
        var respuesta = Assert.IsType<CotizacionListadoResponse>(ok.Value);
        Assert.Equal(3, respuesta.Total);
        Assert.Single(respuesta.Items);
        Assert.Equal(2, respuesta.Pagina);
        Assert.Equal(2, respuesta.TamanoPagina);
    }

    [Fact]
    public async Task Listar_SinEmpresaEnElToken_Devuelve401()
    {
        var tenant = new TenantFalso {
            EmpresaId = null,
            Rol = Roles.Admin,
            TipoEmpresa = nameof(TipoEmpresa.Transportista)
        };
        var controller = CrearController(tenant);

        var resultado = await controller.Listar(new CotizacionFiltroQuery(), default);

        var problema = Assert.IsAssignableFrom<ObjectResult>(resultado);
        Assert.Equal(401, problema.StatusCode);
    }

    [Theory]
    [InlineData(Roles.Conductor, TipoEmpresa.Transportista)]
    [InlineData(Roles.Contratante, TipoEmpresa.Contratante)]
    [InlineData(Roles.Admin, TipoEmpresa.Contratante)]
    [InlineData(Roles.Despachador, TipoEmpresa.Contratante)]
    public async Task Listar_RolONoTransportista_Devuelve403(string rol, TipoEmpresa tipo)
    {
        var empresaId = tipo == TipoEmpresa.Contratante ? Entorno.EmpresaContratante : Entorno.EmpresaA;
        var controller = CrearController(Entorno.Tenant(empresaId, rol, tipo: tipo));

        var resultado = await controller.Listar(new CotizacionFiltroQuery(), default);

        var problema = Assert.IsAssignableFrom<ObjectResult>(resultado);
        Assert.Equal(403, problema.StatusCode);
    }

    private CotizacionesController CrearController(ITenantContext tenant)
    {
        var db = _entorno.CrearDb(tenant);
        var service = new EnvioService(
            new EnvioRepository(db), tenant, new UsuarioRepository(db), new ConductorRepository(db));
        return new CotizacionesController(service);
    }

    private void Sembrar()
    {
        using var db = _entorno.CrearDb(new TenantFalso());
        var ciudad = new Ciudad {
            Id = Guid.NewGuid(),
            DepartamentoId = Guid.NewGuid(),
            Nombre = "Tegucigalpa"
        };
        db.Ciudades.Add(ciudad);

        var ahora = DateTimeOffset.UtcNow;
        SembrarEmpresa(db, Entorno.EmpresaA, "A", ciudad.Id, new[] {
            (CotizacionVigenteA, 1000m, false, ahora.AddDays(5)),
            (CotizacionVencidaA, 900m, false, ahora.AddDays(-1)),
            (CotizacionAceptadaA, 950m, true, ahora.AddDays(2))
        });
        SembrarEmpresa(db, Entorno.EmpresaB, "B", ciudad.Id, new[] {
            (CotizacionVigenteB, 1500m, false, ahora.AddDays(5))
        });

        db.SaveChanges();
    }

    private static void SembrarEmpresa(QuickGoDbContext db, Guid empresaId, string sufijo, Guid ciudadId,
        IEnumerable<(Guid Id, decimal Monto, bool Aceptada, DateTimeOffset ValidaHasta)> cotizaciones)
    {
        var cliente = new Cliente {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            PrimerNombre = "Cliente",
            PrimerApellido = sufijo,
            Telefono = "2222-0000",
            TipoCliente = "Persona"
        };
        var origen = new Direccion {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            CiudadId = ciudadId,
            CallePrincipal = $"Calle Origen {sufijo}",
            ColoniaSector = "Centro",
            Lat = 14.0723m,
            Lng = -87.1921m
        };
        var destino = new Direccion {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            CiudadId = ciudadId,
            CallePrincipal = $"Calle Destino {sufijo}",
            ColoniaSector = "Centro",
            Lat = 14.0723m,
            Lng = -87.1921m
        };
        var envio = new Envio {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            ClienteId = cliente.Id,
            OrigenDireccionId = origen.Id,
            DestinoDireccionId = destino.Id,
            Estado = EstadoEnvio.Pendiente,
            FechaProgramada = DateTimeOffset.UtcNow.AddDays(1),
            Tarifa = 1000m,
            CostoExterno = 0
        };

        db.Clientes.Add(cliente);
        db.Direcciones.AddRange(origen, destino);
        db.Envios.Add(envio);

        foreach (var (id, monto, aceptada, validaHasta) in cotizaciones)
        {
            db.Cotizaciones.Add(new Cotizacion {
                Id = id,
                EmpresaId = empresaId,
                EnvioId = envio.Id,
                Monto = monto,
                MonedaCodigo = "HNL",
                ValidaHasta = validaHasta,
                Aceptada = aceptada
            });
        }
    }
}
