import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { navigationFor } from '@/layouts/navigation'
import { saveSession } from '@/lib/session'
import { envioActivoConductor } from '../api/kpis'
import { MiViajePage } from '../components/MiViajePage'
import type { Envio, EstadoEnvio } from '@/features/envios/types'

vi.mock('@/features/seguimiento/SeguimientoPage', () => ({
  MapaEnvio: ({ origen, destino }: { origen: number[]; destino: number[] }) =>
    <div aria-label="Mapa del envío">{origen.join(',')} → {destino.join(',')}</div>,
}))

const VIAJE = {
  id: '0412a7c1-0000-4000-8000-000000000001',
  fechaProgramada: '2026-11-29T12:00:00Z',
  origen: { texto: 'San Pedro Sula', lat: 15.5, lng: -88.03 },
  destino: { texto: 'Tegucigalpa', lat: 14.1, lng: -87.21 },
  vehiculoPlaca: 'HND-4821',
}

function renderViaje() {
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Conductor Demo',
    rol: 'Conductor',
    tipoEmpresa: 'Transportista',
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MiViajePage /></QueryClientProvider>)
}

describe('Mi viaje', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra la ruta e inicia y completa el envío por PATCH', async () => {
    let estado: EstadoEnvio = 'Asignado'
    const peticiones: unknown[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (url === '/api/envios') return Response.json([{ ...VIAJE, estado }])
      if (url === `/api/envios/${VIAJE.id}`) return Response.json({ ...VIAJE, estado })
      if (url === `/api/envios/${VIAJE.id}/estado` && init.method === 'PATCH') {
        const body = JSON.parse(String(init.body)) as { estado: EstadoEnvio }
        peticiones.push(body)
        estado = body.estado
        return Response.json({ id: VIAJE.id, estado })
      }
      return Response.json({}, { status: 404 })
    }))
    renderViaje()

    const iniciar = await screen.findByRole('button', { name: 'Iniciar viaje' })
    expect(screen.queryByRole('button', { name: 'Reportar ubicación' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Mapa del envío')).toHaveTextContent('15.5,-88.03 → 14.1,-87.21')
    fireEvent.click(iniciar)
    expect(await screen.findByText('Viaje iniciado.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Completar entrega' }))
    expect(await screen.findByText('Entrega completada.')).toBeInTheDocument()
    expect(screen.getByText('No tienes envíos activos.')).toBeInTheDocument()
    expect(peticiones).toEqual([{ estado: 'EnCurso' }, { estado: 'Completado' }])
  })

  it('envía un solo punto al pedir la ubicación y esperar el permiso', async () => {
    const geolocalizar = vi.fn((exito: PositionCallback) =>
      exito({ coords: { latitude: 14.1, longitude: -87.21 } } as GeolocationPosition))
    vi.stubGlobal('navigator', { onLine: true, geolocation: { getCurrentPosition: geolocalizar } })
    const envio = { ...VIAJE, estado: 'EnCurso' }
    const fetchApi = vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'POST') return Response.json({ id: 'punto' }, { status: 201 })
      return Response.json(url === '/api/envios' ? [envio] : envio)
    })
    vi.stubGlobal('fetch', fetchApi)
    renderViaje()

    const reportar = await screen.findByRole('button', { name: 'Reportar ubicación' })
    expect(geolocalizar).not.toHaveBeenCalled()
    fireEvent.click(reportar)
    expect(await screen.findByText('Ubicación reportada.')).toBeVisible()
    expect(geolocalizar).toHaveBeenCalledTimes(1)
    const posts = fetchApi.mock.calls.filter(([, init]) => init.method === 'POST')
    expect(posts).toHaveLength(1)
    expect(posts[0][0]).toBe(`/api/envios/${VIAJE.id}/seguimiento`)
    expect(JSON.parse(String(posts[0][1].body))).toEqual({ lat: 14.1, lng: -87.21, estado: 'EnCurso' })
  })

  it('no envía coordenadas si el conductor deniega el permiso', async () => {
    vi.stubGlobal('navigator', { onLine: true, geolocation: {
      getCurrentPosition: (_: PositionCallback, error: PositionErrorCallback) => error({ code: 1 } as GeolocationPositionError),
    } })
    const envio = { ...VIAJE, estado: 'EnCurso' }
    const fetchApi = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
      async (url) => Response.json(url === '/api/envios' ? [envio] : envio),
    )
    vi.stubGlobal('fetch', fetchApi)
    renderViaje()

    fireEvent.click(await screen.findByRole('button', { name: 'Reportar ubicación' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No diste permiso')
    expect(fetchApi.mock.calls.some(([, init]) => init.method === 'POST')).toBe(false)
  })

  it('informa el rechazo del servidor sin dar el viaje por iniciado', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'PATCH') {
        return Response.json({ detail: 'No se puede iniciar este viaje.' }, { status: 409 })
      }
      const envio = { ...VIAJE, estado: 'Asignado' }
      return Response.json(url === '/api/envios' ? [envio] : envio)
    }))
    renderViaje()
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar viaje' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede iniciar este viaje.')
    expect(screen.queryByRole('button', { name: 'Completar entrega' })).not.toBeInTheDocument()
  })

  it('prioriza un envío en curso aunque no esté entre los seis primeros del panel', () => {
    const asignado = { ...VIAJE, estado: 'Asignado' } as unknown as Envio
    const enCurso: Envio = { ...asignado, id: 'viaje-en-curso', estado: 'EnCurso', fechaProgramada: '2026-11-30T12:00:00Z' }
    expect(envioActivoConductor([...Array<Envio>(6).fill(asignado), enCurso])).toBe(enCurso)
  })

  it('muestra el enlace de navegación solo a conductores de transportista', () => {
    const tieneAcceso = (rol: string, tipo: 'Transportista' | 'Contratante') =>
      navigationFor(rol, tipo).some(({ items }) => items.some(({ path }) => path === '/mi-viaje'))
    expect(tieneAcceso('Conductor', 'Transportista')).toBe(true)
    expect(tieneAcceso('Admin', 'Transportista')).toBe(false)
    expect(tieneAcceso('Despachador', 'Transportista')).toBe(false)
    expect(tieneAcceso('Conductor', 'Contratante')).toBe(false)
  })
})
