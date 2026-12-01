using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using quickgo.API.Controllers;
using quickgo.API.Security;
using quickgo.Application.Features.Facturas.DTOs;
using quickgo.Application.Features.Facturas.Validators;
using quickgo.Domain.Constants;
using quickgo.Domain.entities;
using quickgo.Domain.enums;
using quickgo.Infrastructure.Data;
using quickgo.Infrastructure.Repositories;

namespace quickgo.Tests;

public class FacturasTests {
    private readonly Entorno _entorno = new();

    [Theory]
    [InlineData(MetodosPago.Efectivo)]
    [InlineData(MetodosPago.Transferencia)]
    [InlineData(MetodosPago.Tarjeta)]
    public void Validator_AceptaLosTresMetodosDelCatalogo(string metodo) {
        var resultado = new CreatePagoValidator().Validate(new CreatePagoRequestDto {
            Metodo = metodo,
            Monto = 100m
        });

        Assert.True(resultado.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("Cheque")]
    [InlineData("efectivo")]
    public void Validator_RechazaUnMetodoFueraDelCatalogo(string metodo) {
        var resultado = new CreatePagoValidator().Validate(new CreatePagoRequestDto {
            Metodo = metodo,
            Monto = 100m
        });

        Assert.False(resultado.IsValid);
        Assert.Equal("El método debe ser Efectivo, Transferencia o Tarjeta.",
            resultado.Errors.Single().ErrorMessage);
    }

    [Fact]
    public void Validator_RechazaMontoNoPositivo() {
        var validator = new CreatePagoValidator();

        var cero = validator.Validate(new CreatePagoRequestDto {
            Metodo = MetodosPago.Efectivo,
            Monto = 0m
        });
        var negativo = validator.Validate(new CreatePagoRequestDto {
            Metodo = MetodosPago.Efectivo,
            Monto = -1m
        });

        Assert.False(cero.IsValid);
        Assert.False(negativo.IsValid);
        Assert.Equal("El monto debe ser mayor que 0.", cero.Errors.Single().ErrorMessage);
        Assert.Equal("El monto debe ser mayor que 0.", negativo.Errors.Single().ErrorMessage);
    }

    [Fact]
    public async Task RegistrarPago_GuardaElMetodoYDevuelveElSaldoRestante() {
        var (controller, factura) = Preparar();

        var resultado = await controller.RegistrarPago(factura.Id, new CreatePagoRequestDto {
            Metodo = MetodosPago.Transferencia,
            Monto = 250m
        });

        var created = Assert.IsType<CreatedAtActionResult>(resultado);
        var respuesta = Assert.IsType<RegistrarPagoResponseDto>(created.Value);
        Assert.Equal(MetodosPago.Transferencia, respuesta.Metodo);
        Assert.Equal(250m, respuesta.Monto);
        Assert.Equal(750m, respuesta.SaldoRestante);
        Assert.Equal(EstadosFactura.Pendiente, respuesta.EstadoFactura);
        Assert.True(respuesta.FechaPago > DateTime.UtcNow.AddMinutes(-1));

        var db = Leer();
        var pago = await db.Pagos.SingleAsync();
        Assert.Equal(MetodosPago.Transferencia, pago.Metodo);
        Assert.Equal(250m, pago.Monto);
        Assert.Equal(Entorno.EmpresaA, pago.EmpresaId);
        Assert.Equal(EstadosFactura.Pendiente, (await db.Facturas.SingleAsync()).Estado);
    }

    [Fact]
    public async Task RegistrarPago_AlCompletarElSaldo_MarcaLaFacturaPagada() {
        var (controller, factura) = Preparar(monto: 1000m);

        var resultado = await controller.RegistrarPago(factura.Id, new CreatePagoRequestDto {
            Metodo = MetodosPago.Tarjeta,
            Monto = 1000m
        });

        var created = Assert.IsType<CreatedAtActionResult>(resultado);
        var respuesta = Assert.IsType<RegistrarPagoResponseDto>(created.Value);
        Assert.Equal(0m, respuesta.SaldoRestante);
        Assert.Equal(EstadosFactura.Pagada, respuesta.EstadoFactura);

        var db = Leer();
        Assert.Equal(EstadosFactura.Pagada, (await db.Facturas.SingleAsync()).Estado);
        Assert.Equal(MetodosPago.Tarjeta, (await db.Pagos.SingleAsync()).Metodo);
    }

    [Fact]
    public async Task RegistrarPago_ConMetodoInvalido_Responde400YSinGuardar() {
        var (controller, factura) = Preparar();

        var resultado = await controller.RegistrarPago(factura.Id, new CreatePagoRequestDto {
            Metodo = "Cheque",
            Monto = 100m
        });

        var badRequest = Assert.IsAssignableFrom<ObjectResult>(resultado);
        Assert.Equal(StatusCodes.Status400BadRequest, badRequest.StatusCode);
        var problema = Assert.IsType<ValidationProblemDetails>(badRequest.Value);
        Assert.Equal("El método debe ser Efectivo, Transferencia o Tarjeta.",
            problema.Errors["Metodo"].Single());
        Assert.False(await Leer().Pagos.AnyAsync());
    }

    private (FacturasController Controller, Factura Factura) Preparar(decimal monto = 1000m) {
        var db = _entorno.CrearDb(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));
        var factura = new Factura {
            Id = Guid.NewGuid(),
            EmpresaId = Entorno.EmpresaA,
            EnvioId = Guid.NewGuid(),
            Monto = monto,
            MonedaCodigo = "HNL",
            Estado = EstadosFactura.Pendiente,
            FechaEmision = DateTime.UtcNow
        };
        db.Facturas.Add(factura);
        db.SaveChanges();

        var controller = new FacturasController(
            new FacturaRepository(db),
            new CreateFacturaValidator(),
            new CreatePagoValidator(),
            new FacturaFiltroValidator());
        var identidad = new ClaimsIdentity(new[] {
            new Claim(ClaimNames.EmpresaId, Entorno.EmpresaA.ToString())
        }, "Prueba");
        controller.ControllerContext = new ControllerContext {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(identidad) }
        };

        return (controller, factura);
    }

    private QuickGoDbContext Leer() =>
        _entorno.CrearDb(Entorno.Tenant(Entorno.EmpresaA, Roles.Admin));
}
