using quickgo.Domain.Enums;

namespace quickgo.Application.Features.Envios.DTOs;

/// <summary>Estado calculado de una cotizacion para el listado global.</summary>
public enum EstadoCotizacion
{
    Vigente,
    Aceptada,
    Vencida
}

public class CotizacionFiltroQuery
{
    public EstadoCotizacion? Estado { get; set; }
    public int Pagina { get; set; } = 1;
    public int TamanoPagina { get; set; } = 20;
}

public class CotizacionListadoItemResponse
{
    public Guid Id { get; set; }
    public Guid EnvioId { get; set; }
    public decimal Monto { get; set; }
    public string MonedaCodigo { get; set; } = string.Empty;
    public DateTimeOffset ValidaHasta { get; set; }
    public bool Aceptada { get; set; }
    public bool Vencida { get; set; }
    public EstadoCotizacion Estado { get; set; }

    public string ClienteNombre { get; set; } = string.Empty;
    public string OrigenTexto { get; set; } = string.Empty;
    public string DestinoTexto { get; set; } = string.Empty;
    public EstadoEnvio EstadoEnvio { get; set; }
    public DateTimeOffset FechaProgramada { get; set; }
}

public class CotizacionListadoResponse
{
    public List<CotizacionListadoItemResponse> Items { get; set; } = new();
    public int Total { get; set; }
    public int Pagina { get; set; }
    public int TamanoPagina { get; set; }
}
