import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusChip } from '@/components/ui/StatusChip'
import { cambiarEstadoEnvio, obtenerEnvio, registrarSeguimiento } from '@/features/envios/api/envios.api'
import { enviosKeys, useEnvios } from '@/features/envios/api/envios.queries'
import { estadoVisualEnvio } from '@/features/envios/estado'
import type { EnvioDetalle } from '@/features/envios/types'
import { MapaEnvio } from '@/features/seguimiento/SeguimientoPage'
import { shortCode } from '@/lib/format'
import { envioActivoConductor } from '../api/kpis'

function obtenerUbicacion(): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('La ubicación no está disponible. Usa HTTPS o localhost.'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      (error) => reject(new Error(error.code === 1
        ? 'No diste permiso para acceder a tu ubicación.'
        : 'No se pudo obtener tu ubicación. Inténtalo de nuevo.')),
      { timeout: 10_000, maximumAge: 0 },
    )
  })
}

export function MiViajePage() {
  const envios = useEnvios()
  const activo = envioActivoConductor(envios.data ?? [])
  const id = activo?.id ?? ''
  const detalle = useQuery({
    queryKey: enviosKeys.detalle(id),
    queryFn: () => obtenerEnvio(id),
    enabled: Boolean(id),
  })
  const queryClient = useQueryClient()
  const reporte = useMutation({
    mutationFn: async (envioId: string) => {
      const { latitude, longitude } = await obtenerUbicacion()
      return registrarSeguimiento(envioId, latitude, longitude)
    },
    onSuccess: (_, envioId) => queryClient.invalidateQueries({ queryKey: enviosKeys.seguimiento(envioId) }),
  })
  const cambio = useMutation({
    mutationFn: ({ envioId, estado }: { envioId: string; estado: 'EnCurso' | 'Completado' }) =>
      cambiarEstadoEnvio(envioId, estado),
    onSuccess: async (actualizado) => {
      // El PATCH devuelve el resumen, no las coordenadas del detalle.
      queryClient.setQueryData<EnvioDetalle>(enviosKeys.detalle(actualizado.id), (anterior) =>
        anterior ? { ...anterior, estado: actualizado.estado } : undefined)
      await queryClient.invalidateQueries({ queryKey: enviosKeys.all })
    },
  })

  const envio = detalle.data
  const estadoVisual = envio && estadoVisualEnvio(envio)
  const siguiente = envio?.estado === 'Asignado' ? 'EnCurso' : envio?.estado === 'EnCurso' ? 'Completado' : null
  const error = envios.error ?? (id ? detalle.error : null)

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4">
      <header>
        <h1 className="font-display text-3xl font-bold">Mi viaje</h1>
        <p className="text-label text-asfalto-3">Consulta tu envío activo, actualiza su estado y reporta tu ubicación.</p>
      </header>

      {cambio.isSuccess && (
        <p role="status">{cambio.data.estado === 'Completado' ? 'Entrega completada.' : 'Viaje iniciado.'}</p>
      )}
      {cambio.isError && <p role="alert" className="text-alerta">{cambio.error.message}</p>}
      {error ? (
        <div className="space-y-2">
          <p role="alert" className="text-alerta">{error.message}</p>
          <Button variant="secondary" onClick={() => void (envios.error ? envios.refetch() : detalle.refetch())}>
            Reintentar
          </Button>
        </div>
      ) : envios.isPending || (id && detalle.isPending) ? (
        <p role="status">Cargando tu viaje…</p>
      ) : !envio || !estadoVisual ? (
        <p>No tienes envíos activos.</p>
      ) : (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Envío {shortCode(envio.id)}</h2>
            <StatusChip tone={estadoVisual.tone} label={estadoVisual.label} />
          </div>
          <dl className="space-y-2 text-body">
            <div><dt className="font-semibold">Origen</dt><dd>{envio.origen.texto}</dd></div>
            <div><dt className="font-semibold">Destino</dt><dd>{envio.destino.texto}</dd></div>
            <div><dt className="font-semibold">Unidad</dt><dd>{envio.vehiculoPlaca ?? 'Sin asignar'}</dd></div>
          </dl>
          <MapaEnvio origen={[envio.origen.lat, envio.origen.lng]} destino={[envio.destino.lat, envio.destino.lng]} />
          <p className="text-label text-asfalto-3">La línea indica origen y destino; no es una ruta por carretera.</p>
          {envio.estado === 'EnCurso' && (
            <>
              <Button fullWidth variant="secondary" loading={reporte.isPending} disabled={cambio.isPending}
                onClick={() => reporte.mutate(envio.id)}>
                Reportar ubicación
              </Button>
              {reporte.variables === envio.id && reporte.isSuccess && <p role="status">Ubicación reportada.</p>}
              {reporte.variables === envio.id && reporte.isError && <p role="alert">{reporte.error.message}</p>}
            </>
          )}
          {siguiente && (
            <Button fullWidth loading={cambio.isPending} disabled={reporte.isPending}
              onClick={() => cambio.mutate({ envioId: envio.id, estado: siguiente })}>
              {siguiente === 'EnCurso' ? 'Iniciar viaje' : 'Completar entrega'}
            </Button>
          )}
        </Card>
      )}
    </section>
  )
}
