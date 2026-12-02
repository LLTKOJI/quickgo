import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { VehiculoDetallePage } from '../components/VehiculoDetallePage'
import type { Vehiculo } from '../types'

afterEach(() => {
  clearSession()
  vi.unstubAllGlobals()
})

it('muestra los fallos de catálogos junto a los datos y la asignación del vehículo', async () => {
  const vehiculo: Vehiculo = {
    id: 'vehiculo-1',
    tipoVehiculoId: 'tipo-1',
    tipoVehiculo: 'Camión',
    placa: 'HND-234',
    vin: null,
    propiedad: 'Propio',
    estado: 'Disponible',
    seguroVigente: true,
  }
  const detalleUrl = `/api/vehiculos/${vehiculo.id}`
  const tiposUrl = '/api/catalogos/tipos-vehiculo'
  const conductoresUrl = '/api/conductores?estado=Activo'
  let intentosConductores = 0
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
  const fetchApi = vi.fn(async (url: string) => {
    if (url === detalleUrl) return Response.json(vehiculo)
    if (url === tiposUrl) return Response.json({ detail: 'Tipos temporalmente no disponibles.' }, { status: 503 })
    if (url === conductoresUrl) {
      return ++intentosConductores === 1
        ? Response.json({ detail: 'Conductores temporalmente no disponibles.' }, { status: 503 })
        : Response.json([{ id: 'conductor-1', nombreCompleto: 'Ana López', tipoConductor: 'Interno' }])
    }
    if (url === `${detalleUrl}/asignaciones` || url === `${detalleUrl}/documentos`) return Response.json([])
    return Response.json({}, { status: 404 })
  })
  vi.stubGlobal('fetch', fetchApi)
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[`/vehiculos/${vehiculo.id}`]}>
        <Routes><Route path="/vehiculos/:id" element={<VehiculoDetallePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  expect(await screen.findByRole('heading', { name: vehiculo.placa })).toBeVisible()
  expect(await screen.findByText('No pudimos cargar los tipos de vehículo')).toBeVisible()
  const alerta = (await screen.findByText('No pudimos cargar los conductores activos')).closest<HTMLElement>('[role="alert"]')!
  expect(alerta).toHaveTextContent('Conductores temporalmente no disponibles.')
  expect(screen.getByLabelText('Asignar conductor')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Asignar' })).toBeDisabled()
  expect(screen.queryByText(/No hay otros conductores activos/)).not.toBeInTheDocument()

  fetchApi.mockClear()
  fireEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByRole('option', { name: 'Ana López · interno' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Asignar' })).toBeEnabled()
  expect(screen.getByText('No pudimos cargar los tipos de vehículo')).toBeVisible()
  expect(fetchApi.mock.calls.map(([url]) => url)).toEqual([conductoresUrl])
})
