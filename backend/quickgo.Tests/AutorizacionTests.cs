using System.Reflection;
using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using quickgo.API.Controllers;
using quickgo.API.Security;
using quickgo.Domain.Constants;

namespace quickgo.Tests;

/// <summary>
/// Matriz de permisos por rol: se lee de los atributos [Authorize] de cada endpoint
/// y se comprueba para cada uno de los cuatro roles.
/// </summary>
public class AutorizacionTests {
    // (controlador, accion, roles que deben poder entrar)
    public static IEnumerable<object[]> Matriz() {
        yield return Fila(typeof(UsuariosController), nameof(UsuariosController.Crear), Roles.Admin);
        yield return Fila(typeof(UsuariosController), nameof(UsuariosController.Listar), Roles.Admin);
        yield return Fila(typeof(UsuariosController), nameof(UsuariosController.Editar), Roles.Admin);
        yield return Fila(typeof(UsuariosController), nameof(UsuariosController.Desactivar), Roles.Admin);
        yield return Fila(typeof(RolesController), nameof(RolesController.GetRoles), Roles.Admin);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.Crear), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.Editar), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.LicenciasPorVencer), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.Listar), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.Obtener), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(ConductoresController), nameof(ConductoresController.MiPerfil), Roles.Conductor);
        yield return Fila(typeof(FacturasController), nameof(FacturasController.CrearFactura), Roles.Admin);
        yield return Fila(typeof(FacturasController), nameof(FacturasController.GetFacturas), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(FacturasController), nameof(FacturasController.GetFactura), Roles.Admin, Roles.Despachador);
        yield return Fila(typeof(FacturasController), nameof(FacturasController.RegistrarPago), Roles.Admin);
        yield return Fila(typeof(CotizacionesController), nameof(CotizacionesController.Listar), Roles.Admin, Roles.Despachador);
    }

    private static object[] Fila(Type controlador, string accion, params string[] permitidos) =>
        new object[] { controlador, accion, permitidos };

    [Theory]
    [MemberData(nameof(Matriz))]
    public void CadaRol_SoloEntraDondeLeCorresponde(Type controlador, string accion, string[] permitidos) {
        var metodo = controlador.GetMethod(accion)!;

        foreach (var rol in Roles.Todos) {
            Assert.Equal(permitidos.Contains(rol), RolPuedeEntrar(controlador, metodo, rol));
        }
    }

    [Theory]
    [InlineData(typeof(EmpresasController), nameof(EmpresasController.Registro))]
    [InlineData(typeof(AuthController), nameof(AuthController.Login))]
    public void RegistroYLogin_SonPublicos(Type controlador, string accion) {
        Assert.NotNull(controlador.GetMethod(accion)!.GetCustomAttribute<AllowAnonymousAttribute>());
    }

    [Fact]
    public void SinAtributoAuthorize_NingunEndpointDeIdentidadQuedaAbierto_SalvoRegistroYLogin() {
        var controladores = new[] {
            typeof(UsuariosController), typeof(RolesController), typeof(ConductoresController)
        };

        foreach (var c in controladores) {
            Assert.NotNull(c.GetCustomAttribute<AuthorizeAttribute>());
            Assert.Null(c.GetCustomAttribute<AllowAnonymousAttribute>());
        }
    }

    private const string Recurso = "0412a7c1-0000-4000-8000-000000000002";

    [Theory]
    [InlineData(Roles.Admin)]
    [InlineData(Roles.Contratante)]
    public async Task Contratante_NoPuedeGestionarEnviosNiVerCotizaciones(string rol) {
        await VerificarProhibidosAsync(rol, "Contratante", [
            ("POST", "/envios"), ("PUT", $"/envios/{Recurso}"),
            ("PATCH", $"/envios/{Recurso}/cancelar"), ("PATCH", $"/envios/{Recurso}/asignar"),
            ("PATCH", $"/envios/{Recurso}/estado"), ("POST", $"/envios/{Recurso}/seguimiento"),
            ("GET", $"/envios/{Recurso}/cotizaciones"), ("POST", $"/envios/{Recurso}/cotizaciones"),
            ("PATCH", $"/envios/{Recurso}/cotizaciones/{Recurso}/aceptar"), ("GET", "/cotizaciones")
        ]);
    }

    [Fact]
    public async Task Conductor_NoPuedeAdministrarFlotaNiConsultarOtrosPerfiles() {
        await VerificarProhibidosAsync(Roles.Conductor, "Transportista", [
            ("GET", "/conductores"), ("POST", "/conductores"), ("GET", $"/conductores/{Recurso}"),
            ("PUT", $"/conductores/{Recurso}"), ("GET", $"/conductores/{Recurso}/asignaciones"),
            ("GET", "/conductores/licencias-por-vencer"), ("GET", "/vehiculos"), ("POST", "/vehiculos"),
            ("GET", $"/vehiculos/{Recurso}"), ("PUT", $"/vehiculos/{Recurso}"),
            ("PATCH", $"/vehiculos/{Recurso}/baja"), ("GET", $"/vehiculos/{Recurso}/documentos"),
            ("POST", $"/vehiculos/{Recurso}/documentos"), ("GET", $"/vehiculos/{Recurso}/asignaciones"),
            ("POST", "/asignaciones"), ("PATCH", $"/asignaciones/{Recurso}/finalizar"),
            ("GET", "/documentos/por-vencer"), ("GET", $"/envios/{Recurso}/cotizaciones"),
            ("GET", "/cotizaciones"), ("POST", "/envios"), ("PUT", $"/envios/{Recurso}"),
            ("GET", "/subastas/abiertas"), ("GET", $"/subastas/{Recurso}/mejor-oferta"),
            ("GET", "/direcciones"), ("GET", "/facturas")
        ]);
    }

    private static async Task VerificarProhibidosAsync(string rol, string empresa, (string Metodo, string Ruta)[] casos) {
        await using var api = new WebApplicationFactory<AuthController>();
        await using var factory = api.WithWebHostBuilder(builder => {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:PostgresConnection", "Host=127.0.0.1;Port=1;Database=quickgo_test;Username=quickgo_test");
            builder.UseSetting("Jwt:Key", "clave-local-de-prueba-de-integracion");
            builder.ConfigureServices(services => {
                // La autorización debe resolver antes de crear el controlador o conectar con PostgreSQL.
                services.Remove(services.Single(descriptor =>
                    descriptor.ServiceType == typeof(IHostedService) &&
                    descriptor.ImplementationType == typeof(MigracionesHostedService)));
            });
        });
        using var cliente = factory.CreateClient();
        cliente.DefaultRequestHeaders.Add(DevHeaders.Empresa, Guid.NewGuid().ToString());
        cliente.DefaultRequestHeaders.Add(DevHeaders.Usuario, Guid.NewGuid().ToString());
        cliente.DefaultRequestHeaders.Add(DevHeaders.Rol, rol);
        cliente.DefaultRequestHeaders.Add(DevHeaders.TipoEmpresa, empresa);

        foreach (var (metodo, ruta) in casos) {
            using var solicitud = new HttpRequestMessage(new HttpMethod(metodo), $"/api{ruta}");
            using var respuesta = await cliente.SendAsync(solicitud);
            Assert.True(respuesta.StatusCode == HttpStatusCode.Forbidden,
                $"{rol}/{empresa}: {metodo} {ruta} devolvió {(int)respuesta.StatusCode}, se esperaba 403.");
        }
    }

    // Un usuario pasa si cumple TODOS los [Authorize] (clase y metodo); dentro de uno, basta uno de los roles.
    private static bool RolPuedeEntrar(Type controlador, MethodInfo metodo, string rol) {
        var atributos = controlador.GetCustomAttributes<AuthorizeAttribute>()
            .Concat(metodo.GetCustomAttributes<AuthorizeAttribute>());

        return atributos.All(a => string.IsNullOrEmpty(a.Roles)
            || a.Roles.Split(',', StringSplitOptions.TrimEntries).Contains(rol));
    }
}
