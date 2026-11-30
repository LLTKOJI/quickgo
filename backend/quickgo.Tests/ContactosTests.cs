using Microsoft.EntityFrameworkCore;
using quickgo.Domain.entities;
using quickgo.Domain.Constants;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

public class ContactosTests {
    private readonly Entorno _entorno = new();

    [Fact]
    public async Task Contactos_SeAislanPorEmpresaYLaEmpresaSeTomaDelTenant() {
        var dbA = _entorno.CrearDb(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));
        var dbB = _entorno.CrearDb(Entorno.Tenant(Entorno.EmpresaB, Roles.Admin));
        var contactoA = new Contacto {
            Id = Guid.NewGuid(),
            NombreCompleto = "Contacto A",
            Telefono = "9999-0001",
            Email = "contacto.a@example.com"
        };
        var contactoB = new Contacto {
            Id = Guid.NewGuid(),
            NombreCompleto = "Contacto B",
            Telefono = "9999-0002",
            Email = "contacto.b@example.com"
        };

        dbA.Contactos.Add(contactoA);
        dbB.Contactos.Add(contactoB);
        await dbA.SaveChangesAsync();
        await dbB.SaveChangesAsync();

        Assert.Equal(Entorno.EmpresaA, contactoA.EmpresaId);
        Assert.Equal(Entorno.EmpresaB, contactoB.EmpresaId);
        Assert.Equal(new[] { contactoA.Id }, await dbA.Contactos.Select(c => c.Id).ToArrayAsync());
        Assert.Equal(new[] { contactoB.Id }, await dbB.Contactos.Select(c => c.Id).ToArrayAsync());

        var repositorioA = new ContactoRepository(dbA);
        Assert.Null(await repositorioA.GetByIdAsync(Entorno.EmpresaA, contactoB.Id));
    }
}
