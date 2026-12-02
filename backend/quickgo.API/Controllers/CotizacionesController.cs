using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using quickgo.Application.Features.Envios.DTOs;
using quickgo.Application.Services;
using quickgo.Domain.Constants;

namespace quickgo.API.Controllers;

[ApiController]
[Route("api/cotizaciones")]
[Authorize(Roles = Roles.AdminDespachador)]
[Authorize(Policy = quickgo.API.Security.Politicas.EmpresaTransportista)]
public class CotizacionesController : ApiControllerBase
{
    private readonly EnvioService _service;

    public CotizacionesController(EnvioService service)
    {
        _service = service;
    }

    [HttpGet]
    [EndpointSummary("Listar cotizaciones de la empresa")]
    [EndpointDescription("Roles: Admin, Despachador de una empresa transportista. Filtro opcional por estado (Vigente, Aceptada, Vencida) y paginacion simple.")]
    [ProducesResponseType(typeof(CotizacionListadoResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Listar([FromQuery] CotizacionFiltroQuery filtro, CancellationToken ct)
        => Responder(await _service.ListarCotizacionesGlobalAsync(filtro, ct));
}
