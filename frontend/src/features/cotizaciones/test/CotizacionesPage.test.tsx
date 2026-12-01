import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { shortCode } from '@/lib/format'
import { CotizacionesPage } from '../components/CotizacionesPage'

const ENVIO_ID = '0412a7c1-0000-4000-8000-000000000010'
const COTIZACION_ID = '0412a7c1-0000-4000-8000-000000000011'
const VALIDA_HASTA = '2026-12-10T15:30:00.000Z'
const FECHA_PROGRAMADA = '2026-12-05T14:00:00.000Z'

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={['/cotizaciones']}>
        <Routes><Route path="/cotizaciones" element={<CotizacionesPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function sesionAdmin() {
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
}

function cotizacion(aceptada = false) {
  return {
    id: COTIZACION_ID,
    envioId: ENVIO_ID,
    monto: 12500,
    monedaCodigo: 'HNL',
    validaHasta: VALIDA_HASTA,
    aceptada,
    vencida: false,
    estado: aceptada ? 'Aceptada' : 'Vigente',
    clienteNombre: 'Cliente Demo',
    origenTexto: 'Tegucigalpa',
    destinoTexto: 'San Pedro Sula',
    estadoEnvio: 'Pendiente',
    fechaProgramada: FECHA_PROGRAMADA,
  }
}

function respuesta(items: ReturnType<typeof cotizacion>[], total = items.length) {
  return { items, total, pagina: 1, tamanoPagina: 10 }
}

afterEach(() => {
  vi.unstubAllGlobals()
  clearSession()
})

it('lista las cotizaciones globales y acepta con PATCH', async () => {
  sesionAdmin()
  let aceptada = false
  const fetchApi = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'PATCH') {
      aceptada = true
      return Response.json(cotizacion(true))
    }
    if (String(url).startsWith('/api/cotizaciones?')) {
      return Response.json(respuesta([cotizacion(aceptada)]))
    }
    return Response.json({})
  })
  vi.stubGlobal('fetch', fetchApi)
  montar()

  const enlace = await screen.findByRole('link', { name: shortCode(ENVIO_ID) })
  expect(enlace).toHaveAttribute('href', `/envios/${ENVIO_ID}`)
  expect(screen.getByText('Cliente Demo')).toBeVisible()
  expect(screen.getByText('Tegucigalpa → San Pedro Sula')).toBeVisible()
  expect(screen.getByText('L 12,500.00')).toBeVisible()
  expect(screen.getAllByText('Vigente').length).toBeGreaterThan(0)
  expect(document.querySelector(`time[datetime="${VALIDA_HASTA}"]`)).toBeInTheDocument()

  const lecturas = fetchApi.mock.calls.filter(([url, init]) =>
    String(url).includes('/cotizaciones') && init?.method !== 'PATCH')
  expect(lecturas).toHaveLength(1)
  expect(String(lecturas[0][0])).toContain('/api/cotizaciones?pagina=1&tamanoPagina=10')
  expect(fetchApi.mock.calls.some(([url]) => String(url).includes(`/envios/${ENVIO_ID}/cotizaciones`))).toBe(false)

  fireEvent.click(screen.getByRole('button', { name: 'Aceptar' }))

  expect(await screen.findByText('Cotización aceptada. La tarifa del envío se actualizó.')).toBeVisible()
  expect(await screen.findByText('Aceptada', { selector: 'span' })).toBeVisible()
  const peticion = fetchApi.mock.calls.find(([, init]) => init?.method === 'PATCH')
  expect(peticion?.[0]).toBe(`/api/envios/${ENVIO_ID}/cotizaciones/${COTIZACION_ID}/aceptar`)
})

it('filtra por estado de la cotización', async () => {
  sesionAdmin()
  const fetchApi = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => Response.json(respuesta([])))
  vi.stubGlobal('fetch', fetchApi)
  montar()

  await screen.findByText('No hay cotizaciones para el filtro seleccionado.')
  fireEvent.change(screen.getByLabelText('Estado de la cotización'), { target: { value: 'Vencida' } })

  await waitFor(() =>
    expect(fetchApi.mock.calls.some(([url]) => String(url).includes('estado=Vencida'))).toBe(true))
})

it('muestra el estado vacío cuando no hay cotizaciones', async () => {
  sesionAdmin()
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(respuesta([]))))
  montar()

  expect(await screen.findByText('No hay cotizaciones para el filtro seleccionado.')).toBeVisible()
})

it('muestra el error de carga y permite reintentar', async () => {
  sesionAdmin()
  let fallar = true
  const fetchApi = vi.fn(async () => {
    if (fallar) return Response.json({ title: 'Error', detail: 'Servicio no disponible' }, { status: 500 })
    return Response.json(respuesta([]))
  })
  vi.stubGlobal('fetch', fetchApi)
  montar()

  expect(await screen.findByRole('alert')).toHaveTextContent('Servicio no disponible')
  fallar = false
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

  expect(await screen.findByText('No hay cotizaciones para el filtro seleccionado.')).toBeVisible()
})
