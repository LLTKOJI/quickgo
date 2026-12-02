using Microsoft.EntityFrameworkCore;
using quickgo.Application.Features.Envios.DTOs;
using quickgo.Application.Interfaces;
using quickgo.Domain.entities;
using quickgo.Domain.Enums;
using quickgo.Infrastructure.Data;

namespace quickgo.Infrastructure.Repositories;

public class EnvioRepository : IEnvioRepository
{
    private readonly QuickGoDbContext _context;

    public EnvioRepository(QuickGoDbContext context)
    {
        _context = context;
    }

    public Task<Cliente?> GetClienteAsync(Guid empresaId, Guid clienteId, CancellationToken ct = default) =>
        _context.Clientes.FirstOrDefaultAsync(c => c.Id == clienteId && c.EmpresaId == empresaId, ct);

    public Task<Direccion?> GetDireccionAsync(Guid empresaId, Guid direccionId, CancellationToken ct = default) =>
        _context.Direcciones.Include(d => d.Ciudad)
            .FirstOrDefaultAsync(d => d.Id == direccionId && d.EmpresaId == empresaId, ct);

    public Task<Vehiculo?> GetVehiculoAsync(Guid empresaId, Guid vehiculoId, CancellationToken ct = default) =>
        _context.Vehiculos.FirstOrDefaultAsync(v => v.VehiculoId == vehiculoId && v.EmpresaId == empresaId, ct);

    public Task<Conductor?> GetConductorAsync(Guid empresaId, Guid conductorId, CancellationToken ct = default) =>
        _context.Conductores.Include(c => c.Usuario)
            .FirstOrDefaultAsync(c => c.Id == conductorId && c.EmpresaId == empresaId, ct);

    public async Task<DatosEnvioRelacionados?> GetDatosRelacionadosAsync(Guid empresaId, Guid envioId, CancellationToken ct = default)
    {
        // 1) Se parte del envio autorizado: solo existe si pertenece a la empresa indicada.
        var referencias = await _context.Envios.IgnoreQueryFilters().AsNoTracking()
            .Where(e => e.Id == envioId && e.EmpresaId == empresaId)
            .Select(e => new { e.ClienteId, e.OrigenDireccionId, e.DestinoDireccionId, e.VehiculoId, e.ConductorId })
            .FirstOrDefaultAsync(ct);
        if (referencias is null) return null;

        // 2) Cada dato se busca por el id que referencia ESE envio y por la misma empresa.
        // IgnoreQueryFilters es imprescindible para que el contratante vea datos de la
        // empresa transportista; el filtro explicito por EmpresaId evita cualquier fuga.
        var cliente = await _context.Clientes.IgnoreQueryFilters().AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == referencias.ClienteId && c.EmpresaId == empresaId, ct);
        var origen = await _context.Direcciones.IgnoreQueryFilters().AsNoTracking().Include(d => d.Ciudad)
            .FirstOrDefaultAsync(d => d.Id == referencias.OrigenDireccionId && d.EmpresaId == empresaId, ct);
        var destino = await _context.Direcciones.IgnoreQueryFilters().AsNoTracking().Include(d => d.Ciudad)
            .FirstOrDefaultAsync(d => d.Id == referencias.DestinoDireccionId && d.EmpresaId == empresaId, ct);
        var vehiculo = referencias.VehiculoId.HasValue
            ? await _context.Vehiculos.IgnoreQueryFilters().AsNoTracking()
                .FirstOrDefaultAsync(v => v.VehiculoId == referencias.VehiculoId.Value && v.EmpresaId == empresaId, ct)
            : null;
        var conductor = referencias.ConductorId.HasValue
            ? await _context.Conductores.IgnoreQueryFilters().AsNoTracking().Include(c => c.Usuario)
                .FirstOrDefaultAsync(c => c.Id == referencias.ConductorId.Value && c.EmpresaId == empresaId, ct)
            : null;

        return new DatosEnvioRelacionados(cliente, origen, destino, vehiculo, conductor);
    }

    public Task<bool> VehiculoTieneSeguroVigenteAsync(Guid empresaId, Guid vehiculoId, DateOnly hoy, CancellationToken ct = default) =>
        _context.DocumentosVehiculo.AnyAsync(d =>
            d.EmpresaId == empresaId && d.VehiculoId == vehiculoId &&
            d.Tipo == TipoDocumento.Seguro && d.FechaVencimiento >= hoy, ct);

    public Task<bool> MonedaExisteAsync(string codigo, CancellationToken ct = default) =>
        _context.Monedas.AnyAsync(m => m.Codigo == codigo, ct);

    public async Task<Envio> AddAsync(Envio envio, CancellationToken ct = default)
    {
        _context.Envios.Add(envio);
        await _context.SaveChangesAsync(ct);
        return envio;
    }

    public Task<Envio?> GetByIdAsync(Guid empresaId, Guid envioId, CancellationToken ct = default) =>
        _context.Envios.FirstOrDefaultAsync(e => e.Id == envioId && e.EmpresaId == empresaId, ct);

    public Task<Envio?> GetByIdParaContratanteAsync(Guid empresaContratanteId, Guid envioId, CancellationToken ct = default) =>
        _context.Envios.IgnoreQueryFilters()
            .FirstOrDefaultAsync(e => e.Id == envioId &&
                e.SubastaId.HasValue &&
                _context.Subastas.Any(s => s.Id == e.SubastaId.Value && s.EmpresaId == empresaContratanteId), ct);

    public async Task<List<Envio>> ListarAsync(Guid empresaId, EstadoEnvio? estado, DateOnly? desde, DateOnly? hasta, Guid? conductorId, CancellationToken ct = default)
    {
        var q = _context.Envios.AsNoTracking().Where(e => e.EmpresaId == empresaId);
        if (estado.HasValue) q = q.Where(e => e.Estado == estado.Value);
        if (desde.HasValue)
        {
            var d = new DateTimeOffset(desde.Value.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
            q = q.Where(e => e.FechaProgramada >= d);
        }
        if (hasta.HasValue)
        {
            var h = new DateTimeOffset(hasta.Value.ToDateTime(TimeOnly.MaxValue), TimeSpan.Zero);
            q = q.Where(e => e.FechaProgramada <= h);
        }
        if (conductorId.HasValue) q = q.Where(e => e.ConductorId == conductorId.Value);
        return await q.OrderBy(e => e.FechaProgramada).ToListAsync(ct);
    }

    public async Task<List<Envio>> ListarParaContratanteAsync(Guid empresaContratanteId, EstadoEnvio? estado, DateOnly? desde, DateOnly? hasta, CancellationToken ct = default)
    {
        var q = _context.Envios.IgnoreQueryFilters()
            .Where(e => e.SubastaId.HasValue &&
                _context.Subastas.Any(s => s.Id == e.SubastaId.Value && s.EmpresaId == empresaContratanteId));
        if (estado.HasValue) q = q.Where(e => e.Estado == estado.Value);
        if (desde.HasValue)
        {
            var d = new DateTimeOffset(desde.Value.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
            q = q.Where(e => e.FechaProgramada >= d);
        }
        if (hasta.HasValue)
        {
            var h = new DateTimeOffset(hasta.Value.ToDateTime(TimeOnly.MaxValue), TimeSpan.Zero);
            q = q.Where(e => e.FechaProgramada <= h);
        }
        return await q.OrderBy(e => e.FechaProgramada).ToListAsync(ct);
    }

    public async Task UpdateAsync(Envio envio, CancellationToken ct = default)
    {
        _context.Envios.Update(envio);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<Cotizacion> AddCotizacionAsync(Cotizacion cotizacion, CancellationToken ct = default)
    {
        _context.Cotizaciones.Add(cotizacion);
        await _context.SaveChangesAsync(ct);
        return cotizacion;
    }

    public Task<List<Cotizacion>> ListarCotizacionesAsync(Guid empresaId, Guid envioId, CancellationToken ct = default) =>
        _context.Cotizaciones.AsNoTracking()
            .Where(c => c.EmpresaId == empresaId && c.EnvioId == envioId)
            .OrderBy(c => c.ValidaHasta).ToListAsync(ct);

    public async Task<(List<CotizacionListadoItemResponse> Items, int Total)> ListarCotizacionesGlobalAsync(
        Guid empresaId, EstadoCotizacion? estado, int pagina, int tamanoPagina, CancellationToken ct = default)
    {
        var ahora = DateTimeOffset.UtcNow;
        var consulta = _context.Cotizaciones.AsNoTracking().Where(c => c.EmpresaId == empresaId);
        consulta = estado switch
        {
            EstadoCotizacion.Aceptada => consulta.Where(c => c.Aceptada),
            EstadoCotizacion.Vencida => consulta.Where(c => !c.Aceptada && c.ValidaHasta < ahora),
            EstadoCotizacion.Vigente => consulta.Where(c => !c.Aceptada && c.ValidaHasta >= ahora),
            _ => consulta
        };

        var total = await consulta.CountAsync(ct);
        var paginaActual = pagina < 1 ? 1 : pagina;
        var tamano = Math.Clamp(tamanoPagina, 1, 100);
        var cotizaciones = await consulta
            .OrderBy(c => c.ValidaHasta).ThenBy(c => c.Id)
            .Skip((paginaActual - 1) * tamano)
            .Take(tamano)
            .ToListAsync(ct);

        if (cotizaciones.Count == 0) return (new(), total);

        var envioIds = cotizaciones.Select(c => c.EnvioId).Distinct().ToList();
        var envios = (await _context.Envios.AsNoTracking()
                .Where(e => e.EmpresaId == empresaId && envioIds.Contains(e.Id))
                .ToListAsync(ct))
            .ToDictionary(e => e.Id);

        var clienteIds = envios.Values.Select(e => e.ClienteId).Distinct().ToList();
        var clientes = (await _context.Clientes.AsNoTracking()
                .Where(c => c.EmpresaId == empresaId && clienteIds.Contains(c.Id))
                .ToListAsync(ct))
            .ToDictionary(c => c.Id);

        var direccionIds = envios.Values
            .SelectMany(e => new[] { e.OrigenDireccionId, e.DestinoDireccionId })
            .Distinct().ToList();
        var direcciones = (await _context.Direcciones.AsNoTracking()
                .Where(d => d.EmpresaId == empresaId && direccionIds.Contains(d.Id))
                .ToListAsync(ct))
            .ToDictionary(d => d.Id);

        var ciudadIds = direcciones.Values.Select(d => d.CiudadId).Distinct().ToList();
        var ciudades = (await _context.Ciudades.AsNoTracking()
                .Where(c => ciudadIds.Contains(c.Id))
                .ToListAsync(ct))
            .ToDictionary(c => c.Id);

        var items = cotizaciones.Select(c =>
        {
            envios.TryGetValue(c.EnvioId, out var envio);
            Cliente? cliente = null;
            Direccion? origen = null;
            Direccion? destino = null;
            if (envio is not null)
            {
                clientes.TryGetValue(envio.ClienteId, out cliente);
                direcciones.TryGetValue(envio.OrigenDireccionId, out origen);
                direcciones.TryGetValue(envio.DestinoDireccionId, out destino);
            }
            var ciudadOrigen = origen is not null && ciudades.TryGetValue(origen.CiudadId, out var co) ? co : null;
            var ciudadDestino = destino is not null && ciudades.TryGetValue(destino.CiudadId, out var cd) ? cd : null;

            return new CotizacionListadoItemResponse
            {
                Id = c.Id,
                EnvioId = c.EnvioId,
                Monto = c.Monto,
                MonedaCodigo = c.MonedaCodigo,
                ValidaHasta = c.ValidaHasta,
                Aceptada = c.Aceptada,
                Vencida = !c.Aceptada && c.ValidaHasta < ahora,
                Estado = c.Aceptada
                    ? EstadoCotizacion.Aceptada
                    : c.ValidaHasta < ahora ? EstadoCotizacion.Vencida : EstadoCotizacion.Vigente,
                ClienteNombre = NombreCliente(cliente),
                OrigenTexto = TextoDireccion(origen, ciudadOrigen),
                DestinoTexto = TextoDireccion(destino, ciudadDestino),
                EstadoEnvio = envio?.Estado ?? EstadoEnvio.Pendiente,
                FechaProgramada = envio?.FechaProgramada ?? default
            };
        }).ToList();

        return (items, total);
    }

    private static string NombreCliente(Cliente? c) => c is null
        ? string.Empty
        : string.Join(" ", new[] { c.PrimerNombre, c.SegundoNombre, c.PrimerApellido, c.SegundoApellido }
            .Where(s => !string.IsNullOrWhiteSpace(s)));

    private static string TextoDireccion(Direccion? d, Ciudad? ciudad) => d is null
        ? string.Empty
        : string.Join(", ", new[] { d.CallePrincipal, d.ColoniaSector, ciudad?.Nombre }
            .Where(s => !string.IsNullOrWhiteSpace(s)));

    public Task<Cotizacion?> GetCotizacionAsync(Guid empresaId, Guid envioId, Guid cotizacionId, CancellationToken ct = default) =>
        _context.Cotizaciones.FirstOrDefaultAsync(c => c.EmpresaId == empresaId && c.EnvioId == envioId && c.Id == cotizacionId, ct);

    public async Task AceptarCotizacionAsync(Envio envio, Cotizacion aceptada, List<Cotizacion> cotizaciones, CancellationToken ct = default)
    {
        foreach (var c in cotizaciones) c.Aceptada = c.Id == aceptada.Id;
        envio.Tarifa = aceptada.Monto;
        _context.Cotizaciones.UpdateRange(cotizaciones);
        _context.Envios.Update(envio);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<SeguimientoEnvio> AddSeguimientoAsync(SeguimientoEnvio seguimiento, CancellationToken ct = default)
    {
        _context.SeguimientosEnvio.Add(seguimiento);
        await _context.SaveChangesAsync(ct);
        return seguimiento;
    }

    public Task<List<SeguimientoEnvio>> ListarSeguimientoAsync(Guid empresaId, Guid envioId, CancellationToken ct = default) =>
        _context.SeguimientosEnvio.IgnoreQueryFilters().AsNoTracking()
            .Where(s => s.EmpresaId == empresaId && s.EnvioId == envioId &&
                _context.Envios.IgnoreQueryFilters().Any(e => e.Id == envioId && e.EmpresaId == empresaId))
            .OrderBy(s => s.Momento).ToListAsync(ct);

    public Task<SeguimientoEnvio?> GetUltimoSeguimientoAsync(Guid empresaId, Guid envioId, CancellationToken ct = default) =>
        _context.SeguimientosEnvio.IgnoreQueryFilters().AsNoTracking()
            .Where(s => s.EmpresaId == empresaId && s.EnvioId == envioId &&
                _context.Envios.IgnoreQueryFilters().Any(e => e.Id == envioId && e.EmpresaId == empresaId))
            .OrderByDescending(s => s.Momento).FirstOrDefaultAsync(ct);

    public async Task ActualizarEstadoVehiculoPorEnvioAsync(Envio envio, CancellationToken ct = default)
    {
        if (!envio.VehiculoId.HasValue) return;
        var vehiculo = await _context.Vehiculos.FirstOrDefaultAsync(v => v.EmpresaId == envio.EmpresaId && v.VehiculoId == envio.VehiculoId.Value, ct);
        if (vehiculo is null) return;
        if (envio.Estado == EstadoEnvio.EnCurso) vehiculo.Estado = EstadoVehiculo.EnServicio;
        else if (envio.Estado is EstadoEnvio.Completado or EstadoEnvio.Cancelado) vehiculo.Estado = EstadoVehiculo.Disponible;
        else return;
        await _context.SaveChangesAsync(ct);
    }
}
