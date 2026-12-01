import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { EnvioDetallePage } from '../components/EnvioDetallePage'

afterEach(() => {
  vi.unstubAllGlobals()
  clearSession()
})

it('solo cancela el envío al confirmar en el diálogo', async () => {
  const id = '0412a7c1-0000-4000-8000-000000000001'
  let estado = 'Asignado'
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
  const fetchApi = vi.fn(async (url: string, init: RequestInit) => {
    if (init.method === 'PATCH') estado = 'Cancelado'
    if (url === `/api/envios/${id}` || init.method === 'PATCH') {
      return Response.json({ id, estado, origen: { texto: 'Origen' }, destino: { texto: 'Destino' } })
    }
    return Response.json([])
  })
  vi.stubGlobal('fetch', fetchApi)
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[`/envios/${id}`]}>
        <Routes><Route path="/envios/:id" element={<EnvioDetallePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const cancelar = await screen.findByRole('button', { name: 'Cancelar envío' })
  const elemento = screen.getByText('¿Cancelar el envío?').closest('dialog')!
  // El entorno DOM de pruebas no abre diálogos modales nativos.
  elemento.showModal = () => elemento.setAttribute('open', '')
  elemento.close = () => elemento.removeAttribute('open')
  const peticionesPatch = () => fetchApi.mock.calls.filter(([, init]) => init.method === 'PATCH')

  fireEvent.click(cancelar)
  const dialogo = screen.getByRole('dialog', { name: '¿Cancelar el envío?' })
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Volver' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(peticionesPatch()).toHaveLength(0)

  fireEvent.click(cancelar)
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar envío' }))
  expect(await screen.findByText('Cancelado')).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(peticionesPatch()).toHaveLength(1)
  expect(peticionesPatch()[0][0]).toBe(`/api/envios/${id}/cancelar`)
})

it('un Contratante no consulta ni muestra las cotizaciones del envío', async () => {
  const id = '0412a7c1-0000-4000-8000-000000000002'
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Contratante Demo',
    rol: 'Contratante',
    tipoEmpresa: 'Contratante',
  })
  const fetchApi = vi.fn(async (url: string) => {
    if (url === `/api/envios/${id}`) {
      return Response.json({
        id,
        estado: 'Pendiente',
        clienteNombre: 'Cliente',
        origen: { texto: 'Origen' },
        destino: { texto: 'Destino' },
      })
    }
    return Response.json([])
  })
  vi.stubGlobal('fetch', fetchApi)
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[`/envios/${id}`]}>
        <Routes><Route path="/envios/:id" element={<EnvioDetallePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  expect(await screen.findByRole('heading', { name: /Envío/ })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Cotizaciones' })).not.toBeInTheDocument()
  expect(fetchApi.mock.calls.some(([url]) => String(url).includes('/cotizaciones'))).toBe(false)
})
