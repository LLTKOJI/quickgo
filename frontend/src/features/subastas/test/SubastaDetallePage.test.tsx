import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { SubastaDetallePage } from '../components/SubastaDetallePage'
import type { Subasta } from '../types'

afterEach(() => {
  clearSession()
  vi.unstubAllGlobals()
})

it('conserva el detalle cuando fallan direcciones y ofertas, y no presenta el fallo como cero ofertas', async () => {
  const subasta: Subasta = {
    id: 'subasta-1',
    tipoVehiculoId: 'tipo-1',
    tipoVehiculo: 'Camión',
    origenDireccionId: 'origen-1',
    destinoDireccionId: 'destino-1',
    descripcion: 'Carga de prueba',
    pesoKg: 100,
    volumenM3: null,
    precioMaximo: 500,
    monedaCodigo: 'HNL',
    fechaCierre: '2026-12-01T14:00:00Z',
    estado: 'Vencida',
    totalPujas: 0,
    envioId: null,
  }
  const detalleUrl = `/api/subastas/${subasta.id}`
  const pujasUrl = `${detalleUrl}/pujas`
  let intentosPujas = 0
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Contratante Demo',
    rol: 'Contratante',
    tipoEmpresa: 'Contratante',
  })
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url === detalleUrl) return Response.json(subasta)
    if (url === '/api/direcciones') return Response.json({ detail: 'Catálogo no disponible.' }, { status: 503 })
    if (url === pujasUrl) {
      return ++intentosPujas === 1
        ? Response.json({ detail: 'Ofertas temporalmente no disponibles.' }, { status: 503 })
        : Response.json([])
    }
    return Response.json({}, { status: 404 })
  }))
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[`/subastas/${subasta.id}`]}>
        <Routes><Route path="/subastas/:id" element={<SubastaDetallePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  expect(await screen.findByRole('heading', { name: /Carga de prueba/ })).toBeVisible()
  expect(await screen.findByText('No pudimos cargar las direcciones')).toBeVisible()
  const alerta = (await screen.findByText('No pudimos cargar las ofertas')).closest<HTMLElement>('[role="alert"]')!
  expect(alerta).toHaveTextContent('Ofertas temporalmente no disponibles.')
  expect(screen.queryByText('Sin ofertas')).not.toBeInTheDocument()
  expect(screen.queryByText('de 0 recibidas')).not.toBeInTheDocument()
  expect(screen.queryByText('Aún no hay ofertas')).not.toBeInTheDocument()

  fireEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByText('Aún no hay ofertas')).toBeVisible()
  expect(screen.getByText('Sin ofertas')).toBeVisible()
  expect(screen.getByText('No pudimos cargar las direcciones')).toBeVisible()
})
