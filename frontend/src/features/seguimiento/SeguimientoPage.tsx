import { useEffect, useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import L, { type LatLngTuple } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useSearchParams } from 'react-router'
import { enviosKeys, useEnvios } from '@/features/envios/api/envios.queries'
import { listarSeguimiento, obtenerEnvio } from '@/features/envios/api/envios.api'
import { etiquetaEstadoEnvio } from '@/features/envios/estado'
import { shortCode } from '@/lib/format'
import { ApiError } from '@/lib/http'

const INTERVALO_MS = 120_000
const ESTADO_SIMULADO = 'En ruta (automatico)'

function estadoReporte(estado: string) {
  return estado === ESTADO_SIMULADO ? 'En ruta (punto simulado)' : etiquetaEstadoEnvio(estado)
}

const SIN_TRAYECTO: LatLngTuple[] = []

export function MapaEnvio({ origen, destino, punto = null, puntoSimulado = false, trayecto = SIN_TRAYECTO }: {
  origen: LatLngTuple
  destino: LatLngTuple
  punto?: LatLngTuple | null
  puntoSimulado?: boolean
  trayecto?: LatLngTuple[]
}) {
  const contenedor = useRef<HTMLDivElement>(null)
  const capas = useRef<{ mapa: L.Map; posicion: L.LayerGroup } | null>(null)
  const [latA, lngA] = origen
  const [latB, lngB] = destino
  const lat = punto?.[0]
  const lng = punto?.[1]

  useEffect(() => {
    if (!contenedor.current) return
    const mapa = L.map(contenedor.current)
    const a: LatLngTuple = [latA, lngA]
    const b: LatLngTuple = [latB, lngB]
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa)
    L.polyline([a, b], { color: '#475569', dashArray: '6 8' }).addTo(mapa)
    L.circleMarker(a, { radius: 9, color: '#15803d' }).addTo(mapa).bindTooltip('A · Origen')
    L.circleMarker(b, { radius: 9, color: '#b91c1c' }).addTo(mapa).bindTooltip('B · Destino')
    mapa.fitBounds([a, b], { padding: [35, 35], maxZoom: 14 })
    capas.current = { mapa, posicion: L.layerGroup().addTo(mapa) }
    return () => {
      capas.current = null
      mapa.remove()
    }
  }, [latA, lngA, latB, lngB])

  useEffect(() => {
    if (!capas.current) return
    const { mapa, posicion } = capas.current
    posicion.clearLayers()
    if (trayecto.length > 1) L.polyline(trayecto, { color: '#1d4ed8' }).addTo(posicion)
    if (lat == null || lng == null) return
    const ubicacion: LatLngTuple = [lat, lng]
    L.circleMarker(ubicacion, { radius: 9, color: '#1d4ed8', fillOpacity: 0.9 })
      .addTo(posicion).bindTooltip(puntoSimulado ? 'Última ubicación simulada' : 'Última ubicación')
    const fueraDelMapa = trayecto.some((pos) => !mapa.getBounds().contains(pos))
    if (fueraDelMapa || !mapa.getBounds().contains(ubicacion)) {
      mapa.fitBounds([[latA, lngA], [latB, lngB], ...(trayecto.length ? trayecto : [ubicacion])], { padding: [35, 35], maxZoom: 14 })
    }
  }, [lat, lng, latA, lngA, latB, lngB, puntoSimulado, trayecto])

  return <div ref={contenedor} role="region" className="relative z-0 h-64 rounded-control sm:h-96" aria-label="Mapa del envío" />
}

export function SeguimientoPage() {
  const [parametros, setParametros] = useSearchParams()
  const solicitado = parametros.get('envio')?.trim() ?? null
  const filtro = { estado: 'EnCurso' as const }
  const envios = useEnvios(filtro, true, INTERVALO_MS)
  const activos = envios.data ?? []
  const id = solicitado ?? activos[0]?.id ?? ''
  const idConsultable = !!id && id !== '.' && id !== '..'
  const detalle = useQuery({
    queryKey: enviosKeys.detalle(id),
    queryFn: () => obtenerEnvio(id),
    enabled: idConsultable,
    refetchInterval: ({ state }) => state.data?.estado === 'EnCurso' ? INTERVALO_MS : false,
  })
  const envio = detalle.data
  const seguimiento = useQuery({
    queryKey: enviosKeys.seguimiento(id),
    queryFn: () => listarSeguimiento(id),
    enabled: !!envio,
    refetchInterval: envio?.estado === 'EnCurso' ? INTERVALO_MS : false,
  })
  const historial = seguimiento.data ?? []
  // La API ordena los puntos del más antiguo al más reciente.
  const ultimo = historial.at(-1)
  const ubicacion = historial.findLast((punto) => punto.lat != null && punto.lng != null)
  const trayecto = useMemo(() => seguimiento.data?.flatMap(({ lat, lng }): LatLngTuple[] =>
    lat != null && lng != null ? [[lat, lng]] : []) ?? SIN_TRAYECTO, [seguimiento.data])
  const errorEnvio = detalle.error
  const noDisponible = (solicitado !== null && !idConsultable) ||
    (errorEnvio instanceof ApiError && [403, 404].includes(errorEnvio.status))
  const error = noDisponible ? 'El envío solicitado no está disponible.' :
    errorEnvio?.message ?? (solicitado === null ? envios.error?.message : undefined)
  const envioFueraDeActivos = envio && !activos.some((item) => item.id === envio.id) ? envio : null
  const opciones = envioFueraDeActivos ? [...activos, envioFueraDeActivos] : activos
  const seleccionActiva = opciones.some((item) => item.id === id)
  const mostrarSelector = !!opciones.length && !noDisponible && (solicitado === null || seleccionActiva)

  return (
    <section className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold">Seguimiento de envíos</h1>
        <p>Consulta el historial de ubicaciones. En un envío en curso se actualiza cada dos minutos.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      {solicitado === null && envios.isPending && <p role="status">Cargando envíos…</p>}
      {solicitado === null && envios.isSuccess && !activos.length && <p>No hay envíos en curso.</p>}
      {idConsultable && detalle.isPending && <p role="status">Cargando el envío…</p>}
      {mostrarSelector && (
        <label className="block">
          Envío en curso
          <select className="ml-3 rounded-control border border-linea bg-blanco p-2" value={id} onChange={(event) => {
            const siguientes = new URLSearchParams(parametros)
            siguientes.set('envio', event.target.value)
            setParametros(siguientes)
          }}>
            {opciones.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id === envioFueraDeActivos?.id
                  ? `${shortCode(item.id)} · ${item.estado}`
                  : `${item.id.slice(0, 8)} · ${item.clienteNombre}`}
              </option>
            ))}
          </select>
        </label>
      )}
      {envio && !noDisponible && (
        <div className="space-y-3 rounded-control border border-linea bg-blanco p-4">
          {envio.estado === 'Completado' && <p role="status">Envío completado. El mapa muestra el recorrido y la última ubicación registrada, si están disponibles.</p>}
          <p><strong>A · Origen:</strong> {envio.origen.texto}</p>
          <p><strong>B · Destino:</strong> {envio.destino.texto}</p>
          <p><strong>Unidad:</strong> {envio.vehiculoPlaca ?? 'Sin asignar'}</p>
          {ultimo && <p>Último reporte: {new Date(ultimo.momento).toLocaleString('es-HN')} · {estadoReporte(ultimo.estado)}</p>}
          <MapaEnvio origen={[envio.origen.lat, envio.origen.lng]} destino={[envio.destino.lat, envio.destino.lng]}
            punto={ubicacion?.lat != null && ubicacion.lng != null ? [ubicacion.lat, ubicacion.lng] : null}
            puntoSimulado={ubicacion?.estado === ESTADO_SIMULADO} trayecto={trayecto} />
          <p className="text-sm">Las líneas unen ubicaciones; no representan una ruta por carretera.</p>
          <section aria-labelledby="historial-seguimiento">
            <h2 id="historial-seguimiento" className="font-semibold">Historial de ubicaciones</h2>
            {seguimiento.isPending && <p role="status">Consultando historial…</p>}
            {seguimiento.isError && <p role="alert">No pudimos cargar el historial: {seguimiento.error.message}</p>}
            {seguimiento.isSuccess && !historial.length && <p>Aún no hay puntos registrados.</p>}
            {!!historial.length && (
              <ol className="ml-5 list-decimal space-y-1">
                {[...historial].reverse().map((punto) => (
                  <li key={punto.id}>
                    <time dateTime={punto.momento}>{new Date(punto.momento).toLocaleString('es-HN')}</time>
                    {' · '}{estadoReporte(punto.estado)}
                    {punto.lat != null && punto.lng != null && ` · ${punto.lat.toFixed(5)}, ${punto.lng.toFixed(5)}`}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
