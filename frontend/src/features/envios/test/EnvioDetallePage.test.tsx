import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { saveSession } from '@/lib/session'
import { EnvioDetallePage } from '../components/EnvioDetallePage'

afterEach(() => vi.unstubAllGlobals())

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
