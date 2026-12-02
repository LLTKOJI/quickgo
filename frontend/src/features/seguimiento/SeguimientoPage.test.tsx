import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { saveSession } from '@/lib/session'
import type { PuntoSeguimiento } from '@/features/envios/api/envios.api'
import { SeguimientoPage } from './SeguimientoPage'

const { bindTooltip, circleMarker, fitBounds } = vi.hoisted(() => {
  const bindTooltip = vi.fn()
  return { bindTooltip, circleMarker: vi.fn(() => ({ addTo: () => ({ bindTooltip }) })), fitBounds: vi.fn() }
})

vi.mock('leaflet', () => ({
  default: {
    map: () => ({ fitBounds, getBounds: () => ({ contains: () => false }), remove: vi.fn() }),
    tileLayer: () => ({ addTo: vi.fn() }),
    polyline: () => ({ addTo: vi.fn() }),
    circleMarker,
    layerGroup: () => ({ addTo: () => ({ clearLayers: vi.fn() }) }),
  },
}))

afterEach(() => {
  bindTooltip.mockClear()
  circleMarker.mockClear()
  fitBounds.mockClear()
  vi.unstubAllGlobals()
})

const activo = {
  id: 'envio-activo',
  estado: 'EnCurso',
  clienteNombre: 'Cliente de prueba',
  origen: { texto: 'Origen activo', lat: 14, lng: -87 },
  destino: { texto: 'Destino activo', lat: 15, lng: -88 },
}
const completado = {
  ...activo,
  id: '471aa7dd-8fcb-472c-90c7-44ea12ab3682',
  estado: 'Completado',
  origen: { texto: 'Origen completado', lat: 14.2, lng: -87.2 },
}

function renderSeguimiento(historial: PuntoSeguimiento[], ruta = '/seguimiento', estadoFaltante = 404) {
  const rutaCompletado = `/seguimiento?envio=${completado.id}`
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
  const peticiones = vi.fn(async (url: string) => {
    if (url === `/api/envios/${activo.id}/seguimiento` ||
        url === `/api/envios/${completado.id}/seguimiento`) return Response.json(historial)
    if (url === `/api/envios/${activo.id}`) return Response.json(activo)
    if (url === `/api/envios/${completado.id}`) return Response.json(completado)
    if (url.startsWith('/api/envios?')) return Response.json([activo])
    return Response.json({}, { status: estadoFaltante })
  })
  vi.stubGlobal('fetch', peticiones)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[ruta]}>
        <Link to={rutaCompletado}>Abrir envío completado</Link>
        <SeguimientoPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return peticiones
}

it('muestra primero el reporte más reciente y lo marca en el mapa', async () => {
  renderSeguimiento([
    { id: 'a', estado: 'EnCurso', lat: null, lng: null, momento: '2026-11-30T12:00:00Z' },
    { id: 'b', estado: 'EnCurso', lat: 14.1, lng: -87.2, momento: '2026-11-30T12:01:00Z' },
  ])
  const lista = await screen.findByRole('list')
  const puntos = within(lista).getAllByRole('listitem')
  expect(puntos).toHaveLength(2)
  expect(puntos[0]).toHaveTextContent('14.10000, -87.20000')
  expect(puntos[1]).not.toHaveTextContent('null')
  expect(circleMarker).toHaveBeenLastCalledWith([14.1, -87.2], expect.any(Object))
})

it('distingue un historial vacío de un error', async () => {
  renderSeguimiento([])
  expect(await screen.findByText('Aún no hay puntos registrados.')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('muestra el envío completado del enlace directo con su recorrido y última ubicación', async () => {
  const peticiones = renderSeguimiento([
    { id: 'a', estado: 'EnCurso', lat: 14.1, lng: -87.1, momento: '2026-11-30T12:00:00Z' },
    { id: 'b', estado: 'En ruta (automatico)', lat: 13.5, lng: -86, momento: '2026-11-30T12:01:00Z' },
    { id: 'c', estado: 'Entregado', lat: null, lng: null, momento: '2026-11-30T12:02:00Z' },
  ], `/seguimiento?envio=${completado.id}`)

  expect(await screen.findByText(/Envío completado\./)).toBeVisible()
  expect(screen.getByText(completado.origen.texto)).toBeVisible()
  const lista = await screen.findByRole('list')
  expect(within(lista).getAllByRole('listitem')[0]).toHaveTextContent('Entregado')
  expect(within(lista).getByText(/punto simulado/)).toHaveTextContent('13.50000, -86.00000')
  expect(circleMarker).toHaveBeenLastCalledWith([13.5, -86], expect.any(Object))
  expect(bindTooltip).toHaveBeenLastCalledWith('Última ubicación simulada')
  expect(fitBounds).toHaveBeenLastCalledWith([[14.2, -87.2], [15, -88], [14.1, -87.1], [13.5, -86]], expect.any(Object))
  const selector = screen.getByRole('combobox', { name: 'Envío en curso' })
  expect(selector).toHaveValue(completado.id)
  expect((screen.getByRole('option', { name: 'QG-471AA7 · Completado' }) as HTMLOptionElement).selected).toBe(true)
  expect(peticiones).not.toHaveBeenCalledWith(`/api/envios/${activo.id}`, expect.anything())
})

it('mantiene seleccionado el envío en curso indicado en la URL', async () => {
  const peticiones = renderSeguimiento([], `/seguimiento?envio=${activo.id}`)

  expect(await screen.findByText(activo.origen.texto)).toBeVisible()
  const selector = screen.getByRole('combobox', { name: 'Envío en curso' })
  expect(selector).toHaveValue(activo.id)
  expect((screen.getByRole('option', {
    name: `${activo.id.slice(0, 8)} · ${activo.clienteNombre}`,
  }) as HTMLOptionElement).selected).toBe(true)
  expect(peticiones.mock.calls.map(([url]) => url)).toContain(`/api/envios/${activo.id}`)
})

it('mantiene el mapa y el envío completado si falla el historial', async () => {
  const peticiones = renderSeguimiento([], `/seguimiento?envio=${completado.id}`)
  const responder = peticiones.getMockImplementation()!
  peticiones.mockImplementation((url: string) => url === `/api/envios/${completado.id}/seguimiento`
    ? Promise.resolve(Response.json({}, { status: 403 }))
    : responder(url))
  expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar el historial')
  expect(screen.getByRole('region', { name: 'Mapa del envío' })).toBeVisible()
  expect(screen.getByText(/Envío completado\./)).toBeVisible()
})

it('cambia de envío cuando cambia el parámetro de la URL', async () => {
  renderSeguimiento([])
  expect(await screen.findByText(activo.origen.texto)).toBeVisible()

  await userEvent.click(screen.getByRole('link', { name: 'Abrir envío completado' }))

  expect(await screen.findByText(completado.origen.texto)).toBeVisible()
  expect(screen.queryByText(activo.origen.texto)).not.toBeInTheDocument()
  const selector = await screen.findByRole('combobox', { name: 'Envío en curso' })
  expect(selector).toHaveValue(completado.id)
  await userEvent.selectOptions(selector, activo.id)
  expect(await screen.findByText(activo.origen.texto)).toBeVisible()
})

it.each([404, 403])('avisa cuando el envío solicitado no está disponible (%i)', async (estado) => {
  const peticiones = renderSeguimiento([], '/seguimiento?envio=ausente', estado)

  expect(await screen.findByRole('alert')).toHaveTextContent('El envío solicitado no está disponible.')
  expect(screen.queryByRole('combobox', { name: 'Envío en curso' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Mapa del envío' })).not.toBeInTheDocument()
  expect(peticiones.mock.calls.map(([url]) => url)).toEqual(expect.arrayContaining(['/api/envios/ausente']))
  expect(peticiones.mock.calls.map(([url]) => url)).not.toContain('/api/envios/ausente/seguimiento')
  expect(peticiones.mock.calls.map(([url]) => url)).not.toContain(`/api/envios/${activo.id}`)
})

it('no selecciona un envío activo si el parámetro explícito está vacío', async () => {
  const peticiones = renderSeguimiento([], '/seguimiento?envio=')

  expect(screen.getByRole('alert')).toHaveTextContent('El envío solicitado no está disponible.')
  expect(screen.queryByRole('combobox', { name: 'Envío en curso' })).not.toBeInTheDocument()
  expect(peticiones).toHaveBeenCalledTimes(1)
})
