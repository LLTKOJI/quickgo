import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import L, { type LatLngTuple } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useSearchParams } from 'react-router'
import { enviosKeys, useEnvios } from '@/features/envios/api/envios.queries'
import { obtenerEnvio } from '@/features/envios/api/envios.api'
import { api } from '@/lib/api'
import { ApiError } from '@/lib/http'

const INTERVALO_MS = 120_000

interface Punto {
  lat: number | null
  lng: number | null
  estado: string
  momento: string
}

async function ultimoPunto(id: string) {
  try {
    return await api<Punto>(`/envios/${id}/seguimiento/ultimo`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function MapaEnvio({ origen, destino, punto = null }: {
  origen: LatLngTuple
  destino: LatLngTuple
  punto?: LatLngTuple | null
}) {
  const contenedor = useRef<HTMLDivElement>(null)
  const capaPosicion = useRef<L.LayerGroup | null>(null)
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
    capaPosicion.current = L.layerGroup().addTo(mapa)
    return () => {
      capaPosicion.current = null
      mapa.remove()
    }
  }, [latA, lngA, latB, lngB])

  useEffect(() => {
    const capa = capaPosicion.current
    if (!capa) return
    capa.clearLayers()
    if (lat == null || lng == null) return
    L.circleMarker([lat, lng], { radius: 9, color: '#1d4ed8', fillOpacity: 0.9 })
      .addTo(capa).bindTooltip('Última ubicación')
  }, [lat, lng, latA, lngA, latB, lngB])

  return <div ref={contenedor} role="region" className="relative z-0 h-64 rounded-control sm:h-96" aria-label="Mapa del envío" />
}

export function SeguimientoPage() {
  const [parametros] = useSearchParams()
  const [seleccion, setSeleccion] = useState(() => parametros.get('envio') ?? '')
  const filtro = { estado: 'EnCurso' as const }
  const envios = useEnvios(filtro, true, INTERVALO_MS)
  const activos = envios.data ?? []
  const id = activos.some((envio) => envio.id === seleccion) ? seleccion : activos[0]?.id ?? ''
  const detalle = useQuery({ queryKey: enviosKeys.detalle(id), queryFn: () => obtenerEnvio(id), enabled: !!id })
  const ubicacion = useQuery({
    queryKey: ['envios', 'ultima-ubicacion', id],
    queryFn: () => ultimoPunto(id),
    enabled: !!id,
    refetchInterval: INTERVALO_MS,
  })
  const envio = detalle.data
  const ultimo = ubicacion.data
  const error = envios.error ?? detalle.error ?? ubicacion.error

  return (
    <section className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold">Seguimiento de envíos</h1>
        <p>La ubicación se consulta cada dos minutos. En desarrollo puede ser simulada.</p>
      </header>
      {error && <p role="alert">{error.message}</p>}
      {envios.isPending ? <p>Cargando envíos…</p> : !activos.length && !envios.error && <p>No hay envíos en curso.</p>}
      {!!activos.length && (
        <label className="block">
          Envío en curso
          <select className="ml-3 rounded-control border border-linea bg-blanco p-2" value={id} onChange={(event) => setSeleccion(event.target.value)}>
            {activos.map((item) => <option key={item.id} value={item.id}>{item.id.slice(0, 8)} · {item.clienteNombre}</option>)}
          </select>
        </label>
      )}
      {envio && (
        <div className="space-y-3 rounded-control border border-linea bg-blanco p-4">
          <p><strong>A · Origen:</strong> {envio.origen.texto}</p>
          <p><strong>B · Destino:</strong> {envio.destino.texto}</p>
          <p><strong>Unidad:</strong> {envio.vehiculoPlaca ?? 'Sin asignar'}</p>
          <p>
            {ubicacion.isPending ? 'Consultando ubicación…' : ultimo
              ? `Último reporte: ${new Date(ultimo.momento).toLocaleString('es-HN')} · ${ultimo.estado}`
              : 'Aún no hay puntos registrados.'}
          </p>
          <MapaEnvio origen={[envio.origen.lat, envio.origen.lng]} destino={[envio.destino.lat, envio.destino.lng]}
            punto={ultimo?.lat != null && ultimo.lng != null ? [ultimo.lat, ultimo.lng] : null} />
          <p className="text-sm">La línea entre origen y destino no representa una ruta por carretera.</p>
        </div>
      )}
    </section>
  )
}
