using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using quickgo.Application.Common;
using quickgo.Application.Features.Subastas;
using quickgo.Application.Services;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Domain.enums;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

public class SubastaPujaTests {
    [Fact]
    public async Task VerPujas_MuestraElConductorDeLaEmpresaOferente_SoloAlPropietario() {
        var entorno = new Entorno();
        var subastaId = Guid.NewGuid();
        var usuario = entorno.NuevoUsuario(Entorno.EmpresaA, Roles.Conductor, "puja@quickgo.demo");
        using (var db = entorno.CrearDb(new TenantFalso())) {
            var tipo = new TipoVehiculo { TipoVehiculoId = Guid.NewGuid(), Nombre = "Camión de prueba" };
            var ciudad = new Ciudad { Id = Guid.NewGuid(), Nombre = "Ciudad de prueba" };
            var origen = new Direccion { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaContratante, CiudadId = ciudad.Id };
            var destino = new Direccion { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaContratante, CiudadId = ciudad.Id };
            db.TipoVehiculos.Add(tipo);
            db.Ciudades.Add(ciudad);
            db.Direcciones.AddRange(origen, destino);
            db.Subastas.Add(new Subasta {
                Id = subastaId, EmpresaId = Entorno.EmpresaContratante,
                TipoVehiculoId = tipo.TipoVehiculoId, OrigenDireccionId = origen.Id, DestinoDireccionId = destino.Id,
                FechaCierre = DateTimeOffset.UtcNow.AddHours(1)
            });
            db.Usuarios.Add(usuario);
            db.Conductores.Add(new Conductor { Id = usuario.Id, EmpresaId = Entorno.EmpresaA });
            db.Pujas.Add(new Puja { Id = Guid.NewGuid(), SubastaId = subastaId, EmpresaId = Entorno.EmpresaA, ConductorId = usuario.Id });
            await db.SaveChangesAsync();
        }

        var propietario = Entorno.Tenant(Entorno.EmpresaContratante, Roles.Contratante, tipo: TipoEmpresa.Contratante);
        using var dbPropietario = entorno.CrearDb(propietario);
        var repo = new SubastaRepository(dbPropietario);
        var resultado = await new SubastaPujaService(repo, new SubastaCierreService(repo), propietario)
            .VerPujasAsync(subastaId, CancellationToken.None);
        Assert.True(resultado.Exito);
        Assert.Equal(usuario.NombreCompleto, Assert.Single(resultado.Valor!).ConductorNombre);

        var externo = Entorno.Tenant(Entorno.EmpresaB, Roles.Admin);
        using var dbExterno = entorno.CrearDb(externo);
        var repoExterno = new SubastaRepository(dbExterno);
        var denegado = await new SubastaPujaService(repoExterno, new SubastaCierreService(repoExterno), externo)
            .VerPujasAsync(subastaId, CancellationToken.None);
        Assert.Equal(TipoError.NoEncontrado, denegado.Error);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Adjudicar_UsaNombreComercialSinGuion_YReutilizaElClienteExistente(bool clienteExistente) {
        var tenant = Entorno.Tenant(Entorno.EmpresaContratante, Roles.Admin, tipo: TipoEmpresa.Contratante);
        var options = new DbContextOptionsBuilder<QuickGoDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        await using var db = new QuickGoDbContext(options, tenant);
        const string nombre = "Transportes Peña y Asociados";
        var origen = new Direccion { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaContratante };
        var destino = new Direccion { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaContratante };
        var subasta = new Subasta
        {
            Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaContratante,
            OrigenDireccionId = origen.Id, DestinoDireccionId = destino.Id
        };
        var ganadora = new Puja { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaA, SubastaId = subasta.Id };
        db.AddRange(origen, destino, subasta, ganadora);
        var idClienteExistente = Guid.NewGuid();
        if (clienteExistente) {
            db.Clientes.Add(new Cliente {
                Id = idClienteExistente, EmpresaId = Entorno.EmpresaA, PrimerNombre = nombre,
                PrimerApellido = "-", Telefono = "-", TipoCliente = "Empresa"
            });
        }
        await db.SaveChangesAsync();

        var envioId = await new SubastaRepository(db).AdjudicarAsync(subasta, ganadora, [ganadora], Entorno.EmpresaA, nombre);

        var cliente = Assert.Single(await db.Clientes.IgnoreQueryFilters().ToListAsync());
        var envio = await db.Envios.IgnoreQueryFilters().SingleAsync(e => e.Id == envioId);
        Assert.Equal(cliente.Id, envio.ClienteId);
        Assert.Equal(Entorno.EmpresaA, cliente.EmpresaId);
        Assert.Equal(nombre, cliente.NombreCompleto);
        if (clienteExistente) {
            Assert.Equal(idClienteExistente, cliente.Id);
            Assert.Equal("-", cliente.PrimerApellido);
        } else {
            Assert.Equal(string.Empty, cliente.PrimerApellido);
            Assert.Equal(string.Empty, cliente.Telefono);
        }
    }
}
