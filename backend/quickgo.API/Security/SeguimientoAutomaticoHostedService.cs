using Microsoft.EntityFrameworkCore;
using quickgo.Domain.entities;
using quickgo.Domain.Enums;
using quickgo.Infrastructure.Data;

namespace quickgo.API.Security;

/// <summary>
/// Modo demostracion (solo Development): avanza automaticamente la ultima posicion
/// de cada envio EnCurso hacia su direccion de destino, sin intervencion del conductor.
/// Se puede desactivar con SeguimientoDemo:Activo = false.
/// </summary>
public class SeguimientoAutomaticoHostedService : IHostedService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IWebHostEnvironment _environment;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SeguimientoAutomaticoHostedService> _logger;
    private CancellationTokenSource? _cts;
    private Task? _loop;

    public SeguimientoAutomaticoHostedService(
        IServiceScopeFactory scopeFactory,
        IWebHostEnvironment environment,
        IConfiguration configuration,
        ILogger<SeguimientoAutomaticoHostedService> logger)
    {
        _scopeFactory = scopeFactory;
        _environment = environment;
        _configuration = configuration;
        _logger = logger;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment() || !_configuration.GetValue("SeguimientoDemo:Activo", true))
        {
            return Task.CompletedTask;
        }

        _cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        _loop = Task.Run(() => EjecutarAsync(_cts.Token), cancellationToken);
        return Task.CompletedTask;
    }

    private async Task EjecutarAsync(CancellationToken cancellationToken)
    {
        var minutos = Math.Max(1, _configuration.GetValue("SeguimientoDemo:IntervaloMinutos", 2));
        using var temporizador = new PeriodicTimer(TimeSpan.FromMinutes(minutos));

        try
        {
            while (await temporizador.WaitForNextTickAsync(cancellationToken))
            {
                try
                {
                    await AvanzarAsync(cancellationToken);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "No se pudo avanzar el seguimiento automatico de envios.");
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Apagado normal de la API.
        }
    }

    private async Task AvanzarAsync(CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<QuickGoDbContext>();

        var envios = await db.Envios.IgnoreQueryFilters()
            .Where(e => e.Estado == EstadoEnvio.EnCurso)
            .ToListAsync(cancellationToken);
        if (envios.Count == 0) return;

        var idsDirecciones = envios.SelectMany(e => new[] { e.OrigenDireccionId, e.DestinoDireccionId }).Distinct().ToList();
        var direcciones = await db.Direcciones.IgnoreQueryFilters()
            .Where(d => idsDirecciones.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id, cancellationToken);

        var cambios = 0;
        foreach (var envio in envios)
        {
            if (!direcciones.TryGetValue(envio.OrigenDireccionId, out var origen) ||
                !direcciones.TryGetValue(envio.DestinoDireccionId, out var destino))
            {
                continue;
            }

            var ultimo = await db.SeguimientosEnvio.IgnoreQueryFilters()
                .Where(s => s.EnvioId == envio.Id)
                .OrderByDescending(s => s.Momento)
                .FirstOrDefaultAsync(cancellationToken);

            var latActual = ultimo?.Lat ?? origen.Lat;
            var lngActual = ultimo?.Lng ?? origen.Lng;
            var difLat = destino.Lat - latActual;
            var difLng = destino.Lng - lngActual;
            if (Math.Abs((double)difLat) + Math.Abs((double)difLng) < 0.0001) continue;

            // Avanza un 10% de lo que falta en cada tick.
            const decimal factor = 0.10m;
            db.SeguimientosEnvio.Add(new SeguimientoEnvio
            {
                Id = Guid.NewGuid(),
                EmpresaId = envio.EmpresaId,
                EnvioId = envio.Id,
                Lat = latActual + difLat * factor,
                Lng = lngActual + difLng * factor,
                Estado = "En ruta (automatico)",
                Momento = DateTimeOffset.UtcNow,
            });
            cambios++;
        }

        if (cambios > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Seguimiento automatico: {Cambios} envio(s) avanzaron.", cambios);
        }
    }

    public async Task StopAsync(CancellationToken cancellationToken)
    {
        _cts?.Cancel();
        if (_loop is not null)
        {
            try { await _loop; }
            catch (OperationCanceledException) { }
        }
        _cts?.Dispose();
    }
}
