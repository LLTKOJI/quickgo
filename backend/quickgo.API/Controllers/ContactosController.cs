using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using quickgo.API.Security;
using quickgo.Application.Features.Contactos.DTOs;
using quickgo.Application.Interfaces;
using quickgo.Domain.entities;

namespace quickgo.API.Controllers;

[ApiController]
[Route("api/contactos")]
[Authorize(Policy = Politicas.EmpresaContratante)]
public class ContactosController : ControllerBase {
    private readonly IContactoRepository _repository;
    private readonly IValidator<ContactoRequestDto> _validator;
    private readonly ITenantContext _tenant;

    public ContactosController(
        IContactoRepository repository,
        IValidator<ContactoRequestDto> validator,
        ITenantContext tenant) {
        _repository = repository;
        _validator = validator;
        _tenant = tenant;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ContactoResponseDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar([FromQuery] bool? activo) {
        var empresaId = ObtenerEmpresaId();
        if (empresaId == null) return TokenSinEmpresa();

        var contactos = await _repository.ListarAsync(empresaId.Value, activo);
        return Ok(contactos.Select(ToResponse));
    }

    [HttpPost]
    [ProducesResponseType(typeof(ContactoResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Crear([FromBody] ContactoRequestDto request) {
        var validacion = await _validator.ValidateAsync(request);
        if (!validacion.IsValid) {
            return ValidationProblem(new ValidationProblemDetails(validacion.ToDictionary()));
        }

        var empresaId = ObtenerEmpresaId();
        if (empresaId == null) return TokenSinEmpresa();

        var contacto = new Contacto {
            Id = Guid.NewGuid(),
            EmpresaId = empresaId.Value
        };
        CopiarDatos(request, contacto);
        var creado = await _repository.AddAsync(contacto);

        return Created($"/api/contactos/{creado.Id}", ToResponse(creado));
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(ContactoResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Actualizar(Guid id, [FromBody] ContactoRequestDto request) {
        var validacion = await _validator.ValidateAsync(request);
        if (!validacion.IsValid) {
            return ValidationProblem(new ValidationProblemDetails(validacion.ToDictionary()));
        }

        var empresaId = ObtenerEmpresaId();
        if (empresaId == null) return TokenSinEmpresa();

        var contacto = await _repository.GetByIdAsync(empresaId.Value, id);
        if (contacto == null) {
            return Problem(statusCode: 404, title: "Contacto no encontrado", detail: "El contacto no existe.");
        }

        CopiarDatos(request, contacto);
        await _repository.UpdateAsync(contacto);
        return Ok(ToResponse(contacto));
    }

    [HttpPatch("{id:guid}/desactivar")]
    [ProducesResponseType(typeof(ContactoResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Desactivar(Guid id) {
        var empresaId = ObtenerEmpresaId();
        if (empresaId == null) return TokenSinEmpresa();

        var contacto = await _repository.GetByIdAsync(empresaId.Value, id);
        if (contacto == null) {
            return Problem(statusCode: 404, title: "Contacto no encontrado", detail: "El contacto no existe.");
        }

        contacto.Activo = false;
        await _repository.UpdateAsync(contacto);
        return Ok(ToResponse(contacto));
    }

    private Guid? ObtenerEmpresaId() => _tenant.EmpresaId;

    private IActionResult TokenSinEmpresa() =>
        Problem(statusCode: 401, title: "Token inválido", detail: "El token no tiene una empresa.");

    private static void CopiarDatos(ContactoRequestDto request, Contacto contacto) {
        contacto.NombreCompleto = request.NombreCompleto.Trim();
        contacto.Cargo = string.IsNullOrWhiteSpace(request.Cargo) ? null : request.Cargo.Trim();
        contacto.Telefono = request.Telefono.Trim();
        contacto.Email = request.Email.Trim().ToLowerInvariant();
    }

    private static ContactoResponseDto ToResponse(Contacto contacto) => new() {
        Id = contacto.Id,
        NombreCompleto = contacto.NombreCompleto,
        Cargo = contacto.Cargo,
        Telefono = contacto.Telefono,
        Email = contacto.Email,
        Activo = contacto.Activo
    };
}
