using quickgo.Application.Common;
using quickgo.Application.Features.Subastas;
using quickgo.Application.Services;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Domain.enums;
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
}
