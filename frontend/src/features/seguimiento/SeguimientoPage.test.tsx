import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { saveSession } from '@/lib/session'
import type { PuntoSeguimiento } from '@/features/envios/api/envios.api'
import { SeguimientoPage } from './SeguimientoPage'

const { circleMarker } = vi.hoisted(() => ({
  circleMarker: vi.fn(() => ({ addTo: () => ({ bindTooltip: vi.fn() }) })),
}))

vi.mock('leaflet', () => ({
  default: {
    map: () => ({ fitBounds: vi.fn(), remove: vi.fn() }),
    tileLayer: () => ({ addTo: vi.fn() }),
    polyline: () => ({ addTo: vi.fn() }),
    circleMarker,
    layerGroup: () => ({ addTo: () => ({ clearLayers: vi.fn() }) }),
  },
}))

afterEach(() => {
  circleMarker.mockClear()
  vi.unstubAllGlobals()
})

function renderSeguimiento(historial: PuntoSeguimiento[]) {
  const envio = {
    id: 'envio-1',
    estado: 'EnCurso',
    clienteNombre: 'Cliente de prueba',
    origen: { texto: 'Origen', lat: 14, lng: -87 },
    destino: { texto: 'Destino', lat: 15, lng: -88 },
  }
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === `/api/envios/${envio.id}/seguimiento`) return Response.json(historial)
    if (url === `/api/envios/${envio.id}`) return Response.json(envio)
    if (url.startsWith('/api/envios?')) return Response.json([envio])
    return Response.json({}, { status: 404 })
  }))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><SeguimientoPage /></MemoryRouter></QueryClientProvider>)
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
