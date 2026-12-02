using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

public class ClientesTests
{
    [Fact]
    public async Task Buscar_RequiereTodosLosTerminosYLimitaResultadosALaEmpresa()
    {
        var entorno = new Entorno();
        var cliente = new Cliente
        {
            Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaA,
            PrimerNombre = "José", SegundoNombre = "Andrés",
            PrimerApellido = "Muñoz", SegundoApellido = "Pe\u0301rez", Telefono = "+504 9955-1234",
            TipoCliente = "Particular"
        };
        using (var db = entorno.CrearDb(new TenantFalso()))
        {
            db.Clientes.AddRange(cliente,
                new Cliente { Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaA, PrimerNombre = "José", PrimerApellido = "Muñoz" },
                new Cliente
                {
                    Id = Guid.NewGuid(), EmpresaId = Entorno.EmpresaB,
                    PrimerNombre = cliente.PrimerNombre, SegundoNombre = cliente.SegundoNombre,
                    PrimerApellido = cliente.PrimerApellido, SegundoApellido = cliente.SegundoApellido,
                    Telefono = cliente.Telefono
                });
            await db.SaveChangesAsync();
        }

        using var dbEmpresa = entorno.CrearDb(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));
        var repositorio = new ClienteRepository(dbEmpresa);
        var resultado = await repositorio.BuscarAsync(Entorno.EmpresaA, "  PEREZ  ANDRÉS\tmunoz  JOSE\u0301  9955 ");
        Assert.Equal(cliente.Id, Assert.Single(resultado).Id);
        Assert.Empty(await repositorio.BuscarAsync(Entorno.EmpresaA, "José López"));
        Assert.Empty(await repositorio.BuscarAsync(Entorno.EmpresaA, "%"));
        Assert.Empty(await repositorio.BuscarAsync(Entorno.EmpresaB, "José"));
        Assert.Equal(2, (await repositorio.BuscarAsync(Entorno.EmpresaA, "  ")).Count());
    }

    [Fact]
    public async Task Buscar_PostgresEnviaLosTerminosYLaEmpresaComoParametros()
    {
        var comprobador = new ComprobarComando();
        var options = new DbContextOptionsBuilder<QuickGoDbContext>()
            .UseNpgsql("Host=localhost;Database=quickgo_prueba")
            .AddInterceptors(new SinConexion(), comprobador)
            .Options;
        await using var db = new QuickGoDbContext(options, Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));

        Assert.Empty(await new ClienteRepository(db).BuscarAsync(Entorno.EmpresaA, "O'Connor  pérez"));
        Assert.Contains("empresa_id", comprobador.Sql);
        Assert.DoesNotContain("O'Connor", comprobador.Sql);
        Assert.Contains(Entorno.EmpresaA, comprobador.Parametros);
        Assert.Equal(["O'Connor", "pérez"], Assert.Single(comprobador.Parametros.OfType<string[]>()));
    }

    private sealed class SinConexion : DbConnectionInterceptor
    {
        public override ValueTask<InterceptionResult> ConnectionOpeningAsync(DbConnection connection,
            ConnectionEventData eventData, InterceptionResult result, CancellationToken cancellationToken = default) =>
            ValueTask.FromResult(InterceptionResult.Suppress());
    }

    private sealed class ComprobarComando : DbCommandInterceptor
    {
        public string Sql { get; private set; } = "";
        public object?[] Parametros { get; private set; } = [];

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command,
            CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
        {
            Sql = command.CommandText;
            Parametros = command.Parameters.Cast<DbParameter>().Select(p => p.Value).ToArray();
            return ValueTask.FromResult(InterceptionResult<DbDataReader>.SuppressWithResult(new DataTable().CreateDataReader()));
        }
    }
}
