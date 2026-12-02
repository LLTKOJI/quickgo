using quickgo.Application.Common;
using quickgo.Application.Features.Envios.DTOs;
using quickgo.Application.Interfaces;
using quickgo.Application.Services;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Domain.enums;
using quickgo.Domain.Enums;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

/// <summary>
/// Comprueba que un envío solo se expone a la empresa transportista dueña o a la
/// empresa contratante dueña de la subasta que lo originó. Datos nuevos, sin tocar
/// los existentes de la base de producción.
/// </summary>
public class EnviosAislamientoTests
{
    private static readonly Guid ContratanteB = Guid.Parse("dddddddd-0000-0000-0000-00000000000d");

    private sealed record Semilla(Guid EnvioSinSubasta, Guid EnvioDeB, Guid EnvioDeC, Guid EnvioDeD);

    private static Semilla Sembrar(Entorno entorno)
    {
        using var db = entorno.CrearDb(new TenantFalso());

        db.Empresas.Add(new Empresa
        {
            Id = ContratanteB,
            NombreComercial = "Comercial El Roble",
            RazonSocial = "Comercial El Roble S. de R.L.",
            Slug = "comercial-el-roble",
            Rtn = "08019012345678",
            Tipo = TipoEmpresa.Contratante,
            Activa = true
        });

        var tipoVehiculo = new TipoVehiculo
        {
            TipoVehiculoId = Guid.NewGuid(),
            Nombre = "Camión de carga",
            Cantidadkilogramo = 10000,
            LargoMetros = 8,
            AnchoMetros = 2.4m,
            AlturaMetros = 2.8m,
            VolumenMaximoMetrosCubicos = 50
        };
        db.TipoVehiculos.Add(tipoVehiculo);

        var ciudad = new Ciudad { Id = Guid.NewGuid(), Nombre = "Tegucigalpa" };
        db.Ciudades.Add(ciudad);

        var usuarioA = entorno.NuevoUsuario(Entorno.EmpresaA, Roles.Conductor, "conductor.a@transportes.test");
        usuarioA.PrimerNombre = "Julián";
        usuarioA.PrimerApellido = "Mejía";
        var usuarioB = entorno.NuevoUsuario(Entorno.EmpresaB, Roles.Conductor, "conductor.b@transportes.test");
        usuarioB.PrimerNombre = "Óscar";
        usuarioB.PrimerApellido = "Rodríguez";
        var usuarioC = entorno.NuevoUsuario(Entorno.EmpresaContratante, Roles.Admin, "admin.c@comercial.test");
        var usuarioD = entorno.NuevoUsuario(ContratanteB, Roles.Admin, "admin.d@elroble.test");
        db.Usuarios.AddRange(usuarioA, usuarioB, usuarioC, usuarioD);

        var conductorA = new Conductor
        {
            Id = usuarioA.Id,
            EmpresaId = Entorno.EmpresaA,
            TipoConductor = TipoConductor.Interno,
            Licencia = "LIC-2027-4471",
            VenceLicencia = new DateOnly(2028, 11, 30),
            Estado = EstadoConductor.Activo
        };
        var conductorB = new Conductor
        {
            Id = usuarioB.Id,
            EmpresaId = Entorno.EmpresaB,
            TipoConductor = TipoConductor.Interno,
            Licencia = "LIC-2026-0042",
            VenceLicencia = new DateOnly(2027, 2, 28),
            Estado = EstadoConductor.Activo
        };
        db.Conductores.AddRange(conductorA, conductorB);

        var vehiculoA = new Vehiculo
        {
            VehiculoId = Guid.NewGuid(),
            EmpresaId = Entorno.EmpresaA,
            TipoVehiculoId = tipoVehiculo.TipoVehiculoId,
            Placa = "HND-7391",
            Vin = "3HSCNAMR0MN123456",
            Propiedad = PropiedadVehiculo.Propio,
            Estado = EstadoVehiculo.Disponible
        };
        var vehiculoB = new Vehiculo
        {
            VehiculoId = Guid.NewGuid(),
            EmpresaId = Entorno.EmpresaB,
            TipoVehiculoId = tipoVehiculo.TipoVehiculoId,
            Placa = "HND-8842",
            Vin = "3HSCNAMR0MN654321",
            Propiedad = PropiedadVehiculo.Propio,
            Estado = EstadoVehiculo.Disponible
        };
        db.Vehiculos.AddRange(vehiculoA, vehiculoB);

        var clienteA = new Cliente
        {
            Id = Guid.NewGuid(),
            EmpresaId = Entorno.EmpresaA,
            PrimerNombre = "Rosa",
            SegundoNombre = "María",
            PrimerApellido = "Aguilar",
            SegundoApellido = "López",
            Telefono = "9988-4411",
            Email = "rosa.aguilar@ferreterialosalmendros.test",
            TipoCliente = "Empresa"
        };
        var clienteB = new Cliente
        {
            Id = Guid.NewGuid(),
            EmpresaId = Entorno.EmpresaB,
            PrimerNombre = "Carlos",
            PrimerApellido = "Flores",
            Telefono = "9977-2211",
            TipoCliente = "Empresa"
        };
        db.Clientes.AddRange(clienteA, clienteB);

        var dirA1 = NuevaDireccion(entorno, Entorno.EmpresaA, clienteA.Id, ciudad.Id, "Bulevar Morazán", "1204", "Col. Palmira", 14.0723m, -87.1921m);
        var dirA2 = NuevaDireccion(entorno, Entorno.EmpresaA, clienteA.Id, ciudad.Id, "Av. Circunvalación", "18", "Barrio El Centro", 15.5042m, -88.0250m);
        var dirB1 = NuevaDireccion(entorno, Entorno.EmpresaB, clienteB.Id, ciudad.Id, "Calle Los Alcaldes", "221", "Col. Kennedy", 14.0650m, -87.1800m);
        var dirB2 = NuevaDireccion(entorno, Entorno.EmpresaB, clienteB.Id, ciudad.Id, "Bulevar Centroamérica", "90", "Col. Universidad", 15.5100m, -88.0300m);
        var dirC1 = NuevaDireccion(entorno, Entorno.EmpresaContratante, null, ciudad.Id, "Bulevar Suyapa", "Km 5", "Col. Miraflores", 14.0800m, -87.1700m);
        var dirC2 = NuevaDireccion(entorno, Entorno.EmpresaContratante, null, ciudad.Id, "Av. Circunvalación", "120", "Barrio El Benque", 15.5000m, -88.0200m);
        var dirD1 = NuevaDireccion(entorno, ContratanteB, null, ciudad.Id, "Calle Real", "45", "Col. Loma Linda", 14.0900m, -87.1600m);
        var dirD2 = NuevaDireccion(entorno, ContratanteB, null, ciudad.Id, "Bulevar del Sur", "300", "Col. El Sauce", 15.4900m, -88.0400m);
        db.Direcciones.AddRange(dirA1, dirA2, dirB1, dirB2, dirC1, dirC2, dirD1, dirD2);

        var subastaC = NuevaSubasta(Entorno.EmpresaContratante, tipoVehiculo.TipoVehiculoId, dirC1.Id, dirC2.Id, "Traslado de mobiliario de oficina");
        var subastaD = NuevaSubasta(ContratanteB, tipoVehiculo.TipoVehiculoId, dirD1.Id, dirD2.Id, "Reparto de electrodomésticos");
        db.Subastas.AddRange(subastaC, subastaD);

        var envioSinSubasta = NuevoEnvio(Entorno.EmpresaA, clienteA.Id, dirA1.Id, dirA2.Id, vehiculoA.VehiculoId, conductorA.Id, null);
        var envioDeB = NuevoEnvio(Entorno.EmpresaB, clienteB.Id, dirB1.Id, dirB2.Id, vehiculoB.VehiculoId, conductorB.Id, null);
        var envioDeC = NuevoEnvio(Entorno.EmpresaA, clienteA.Id, dirA1.Id, dirA2.Id, vehiculoA.VehiculoId, conductorA.Id, subastaC.Id);
        envioDeC.Estado = EstadoEnvio.Completado;
        var envioDeD = NuevoEnvio(Entorno.EmpresaA, clienteA.Id, dirA1.Id, dirA2.Id, vehiculoA.VehiculoId, conductorA.Id, subastaD.Id);
        db.Envios.AddRange(envioSinSubasta, envioDeB, envioDeC, envioDeD);

        db.SeguimientosEnvio.AddRange(
            new SeguimientoEnvio
            {
                Id = Guid.NewGuid(),
                EmpresaId = Entorno.EmpresaA,
                EnvioId = envioDeC.Id,
                Lat = 14.0723m,
                Lng = -87.1921m,
                Estado = "En ruta",
                Momento = DateTimeOffset.UtcNow.AddHours(-2)
            },
            new SeguimientoEnvio
            {
                Id = Guid.NewGuid(),
                EmpresaId = Entorno.EmpresaA,
                EnvioId = envioDeC.Id,
                Lat = 15.1000m,
                Lng = -87.9000m,
                Estado = "Cerca del destino",
                Momento = DateTimeOffset.UtcNow.AddHours(-1)
            },
            new SeguimientoEnvio
            {
                Id = Guid.NewGuid(),
                EmpresaId = Entorno.EmpresaB,
                EnvioId = envioDeB.Id,
                Lat = 14.0650m,
                Lng = -87.1800m,
                Estado = "En ruta",
                Momento = DateTimeOffset.UtcNow.AddHours(-1)
            });

        db.SaveChanges();
        return new Semilla(envioSinSubasta.Id, envioDeB.Id, envioDeC.Id, envioDeD.Id);
    }

    private static Direccion NuevaDireccion(
        Entorno entorno, Guid empresaId, Guid? clienteId, Guid ciudadId,
        string calle, string numero, string colonia, decimal lat, decimal lng) => new()
        {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            ClienteId = clienteId,
            CiudadId = ciudadId,
            CallePrincipal = calle,
            NumeroExterior = numero,
            ColoniaSector = colonia,
            Lat = lat,
            Lng = lng
        };

    private static Subasta NuevaSubasta(Guid empresaId, Guid tipoVehiculoId, Guid origenId, Guid destinoId, string descripcion) => new()
    {
        Id = Guid.NewGuid(),
        EmpresaId = empresaId,
        TipoVehiculoId = tipoVehiculoId,
        OrigenDireccionId = origenId,
        DestinoDireccionId = destinoId,
        Descripcion = descripcion,
        PesoKg = 2400,
        VolumenM3 = 18,
        PrecioMaximo = 16000,
        MonedaCodigo = "HNL",
        FechaCierre = DateTimeOffset.UtcNow.AddDays(3),
        Estado = EstadoSubasta.Abierta
    };

    private static Envio NuevoEnvio(
        Guid empresaId, Guid clienteId, Guid origenId, Guid destinoId,
        Guid vehiculoId, Guid conductorId, Guid? subastaId) => new()
        {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId,
            ClienteId = clienteId,
            OrigenDireccionId = origenId,
            DestinoDireccionId = destinoId,
            VehiculoId = vehiculoId,
            ConductorId = conductorId,
            SubastaId = subastaId,
            TipoServicio = TipoServicio.Carga,
            Estado = EstadoEnvio.EnCurso,
            PesoKg = 2200,
            VolumenM3 = 14,
            FechaProgramada = DateTimeOffset.UtcNow.AddDays(1),
            Tarifa = 11500,
            CostoExterno = 7000
        };

    private static EnvioService CrearServicio(QuickGoDbContext db, ITenantContext tenant) =>
        new(new EnvioRepository(db), tenant, new UsuarioRepository(db), new ConductorRepository(db));

    [Fact]
    public async Task Contratante_A_no_puede_abrir_ni_listar_el_envio_de_otro_contratante()
    {
        var entorno = new Entorno();
        var semilla = Sembrar(entorno);
        var tenant = Entorno.Tenant(Entorno.EmpresaContratante, Roles.Admin, tipo: TipoEmpresa.Contratante);
        using var db = entorno.CrearDb(tenant);
        var servicio = CrearServicio(db, tenant);

        var detalle = await servicio.ObtenerAsync(semilla.EnvioDeD, CancellationToken.None);
        Assert.False(detalle.Exito);
        Assert.Equal(TipoError.NoEncontrado, detalle.Error);

        var lista = await servicio.ListarAsync(new EnvioFiltroQuery(), CancellationToken.None);
        Assert.True(lista.Exito);
        Assert.Single(lista.Valor!);
        Assert.Equal(semilla.EnvioDeC, lista.Valor![0].Id);
        Assert.DoesNotContain(lista.Valor!, e => e.Id == semilla.EnvioDeD);
    }

    [Fact]
    public async Task Transportista_A_no_ve_envios_de_la_empresa_B()
    {
        var entorno = new Entorno();
        var semilla = Sembrar(entorno);
        var tenant = Entorno.Tenant(Entorno.EmpresaA, Roles.Admin);
        using var db = entorno.CrearDb(tenant);
        var servicio = CrearServicio(db, tenant);

        var lista = await servicio.ListarAsync(new EnvioFiltroQuery(), CancellationToken.None);
        Assert.True(lista.Exito);
        Assert.Equal(3, lista.Valor!.Count);
        Assert.DoesNotContain(lista.Valor!, e => e.Id == semilla.EnvioDeB);

        var detalle = await servicio.ObtenerAsync(semilla.EnvioDeB, CancellationToken.None);
        Assert.False(detalle.Exito);
        Assert.Equal(TipoError.NoEncontrado, detalle.Error);

        var seguimiento = await servicio.ListarSeguimientoAsync(semilla.EnvioDeB, CancellationToken.None);
        Assert.False(seguimiento.Exito);
        Assert.Equal(TipoError.NoEncontrado, seguimiento.Error);
    }

    [Fact]
    public async Task Contratante_A_conserva_el_detalle_y_el_seguimiento_de_su_envio_completado()
    {
        var entorno = new Entorno();
        var semilla = Sembrar(entorno);
        var tenant = Entorno.Tenant(Entorno.EmpresaContratante, Roles.Admin, tipo: TipoEmpresa.Contratante);
        using var db = entorno.CrearDb(tenant);
        var servicio = CrearServicio(db, tenant);

        var detalle = await servicio.ObtenerAsync(semilla.EnvioDeC, CancellationToken.None);
        Assert.True(detalle.Exito);
        Assert.Equal(EstadoEnvio.Completado, detalle.Valor!.Estado);
        Assert.Equal("Rosa María Aguilar López", detalle.Valor!.ClienteNombre);
        var listado = await servicio.ListarAsync(new EnvioFiltroQuery(), CancellationToken.None);
        Assert.Equal(detalle.Valor.ClienteNombre, Assert.Single(listado.Valor!).ClienteNombre);
        Assert.Equal("HND-7391", detalle.Valor.VehiculoPlaca);
        Assert.Contains("Julián", detalle.Valor.ConductorNombre);
        Assert.Contains("Bulevar Morazán", detalle.Valor.OrigenTexto);
        Assert.Contains("Tegucigalpa", detalle.Valor.OrigenTexto);
        Assert.Equal(14.0723m, detalle.Valor.Origen.Lat);

        var seguimiento = await servicio.ListarSeguimientoAsync(semilla.EnvioDeC, CancellationToken.None);
        Assert.True(seguimiento.Exito);
        Assert.Equal(2, seguimiento.Valor!.Count);

        var ultimo = await servicio.UltimoSeguimientoAsync(semilla.EnvioDeC, CancellationToken.None);
        Assert.True(ultimo.Exito);
        Assert.Equal("Cerca del destino", ultimo.Valor!.Estado);
        Assert.Equal(15.1000m, ultimo.Valor.Lat);

        var otroTenant = Entorno.Tenant(ContratanteB, Roles.Admin, tipo: TipoEmpresa.Contratante);
        using var otroDb = entorno.CrearDb(otroTenant);
        var otroServicio = CrearServicio(otroDb, otroTenant);
        var seguimientoAjeno = await otroServicio.ListarSeguimientoAsync(semilla.EnvioDeC, CancellationToken.None);
        var ultimoAjeno = await otroServicio.UltimoSeguimientoAsync(semilla.EnvioDeC, CancellationToken.None);
        Assert.Equal(TipoError.NoEncontrado, seguimientoAjeno.Error);
        Assert.Equal(TipoError.NoEncontrado, ultimoAjeno.Error);
    }

    [Fact]
    public async Task Contratante_A_no_ve_otros_envios_del_mismo_transportista()
    {
        var entorno = new Entorno();
        var semilla = Sembrar(entorno);
        var tenant = Entorno.Tenant(Entorno.EmpresaContratante, Roles.Admin, tipo: TipoEmpresa.Contratante);
        using var db = entorno.CrearDb(tenant);
        var servicio = CrearServicio(db, tenant);

        var sinSubasta = await servicio.ObtenerAsync(semilla.EnvioSinSubasta, CancellationToken.None);
        Assert.False(sinSubasta.Exito);
        Assert.Equal(TipoError.NoEncontrado, sinSubasta.Error);

        var ajeno = await servicio.ObtenerAsync(semilla.EnvioDeD, CancellationToken.None);
        Assert.False(ajeno.Exito);
        Assert.Equal(TipoError.NoEncontrado, ajeno.Error);

        var seguimientoAjeno = await servicio.ListarSeguimientoAsync(semilla.EnvioSinSubasta, CancellationToken.None);
        Assert.False(seguimientoAjeno.Exito);
        Assert.Equal(TipoError.NoEncontrado, seguimientoAjeno.Error);

        var lista = await servicio.ListarAsync(new EnvioFiltroQuery(), CancellationToken.None);
        Assert.Single(lista.Valor!);
    }

    [Fact]
    public async Task Repositorio_exige_que_el_envio_pertenezca_a_la_empresa_consultada()
    {
        var entorno = new Entorno();
        var semilla = Sembrar(entorno);
        using var db = entorno.CrearDb(new TenantFalso());
        var repo = new EnvioRepository(db);

        var propios = await repo.GetDatosRelacionadosAsync(Entorno.EmpresaA, semilla.EnvioDeC);
        Assert.NotNull(propios);
        Assert.NotNull(propios!.Cliente);
        Assert.NotNull(propios.Origen);
        Assert.NotNull(propios.Vehiculo);
        Assert.NotNull(propios.Conductor);

        Assert.Null(await repo.GetDatosRelacionadosAsync(Entorno.EmpresaB, semilla.EnvioDeC));
        Assert.Null(await repo.GetDatosRelacionadosAsync(Entorno.EmpresaContratante, semilla.EnvioDeC));
    }
}
