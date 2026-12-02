import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { EnvioDetallePage } from '../components/EnvioDetallePage'

function montar(id: string) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[`/envios/${id}`]}>
        <Routes><Route path="/envios/:id" element={<EnvioDetallePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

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
  montar(id)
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

it('mantiene el enlace al seguimiento de un envío completado', async () => {
  const id = '0412a7c1-0000-4000-8000-000000000004'
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Conductor Demo',
    rol: 'Conductor',
    tipoEmpresa: 'Transportista',
  })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    id, estado: 'Completado', origen: { texto: 'Origen' }, destino: { texto: 'Destino' },
  })))
  montar(id)

  expect(await screen.findByRole('link', { name: 'Ver mapa' })).toHaveAttribute('href', `/seguimiento?envio=${id}`)
  expect(screen.queryByRole('button', { name: 'Completar envío' })).not.toBeInTheDocument()
})

it.each([
  ['Contratante', 'Contratante'],
  ['Admin', 'Contratante'],
  ['Conductor', 'Transportista'],
] as const)('%s de empresa %s no consulta catálogos ni muestra gestión del envío', async (rol, tipoEmpresa) => {
  const id = '0412a7c1-0000-4000-8000-000000000002'
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Usuario Demo',
    rol,
    tipoEmpresa,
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
  montar(id)

  expect(await screen.findByRole('heading', { name: /Envío/ })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Cotizaciones' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Agregar cotización' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Cancelar envío' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Asignar envío' })).not.toBeInTheDocument()
  expect(fetchApi.mock.calls).toEqual([[`/api/envios/${id}`, expect.anything()]])
})

it.each([
  ['Asignado', 'Iniciar recorrido'],
  ['EnCurso', 'Completar envío'],
])('Admin contratante no puede ejecutar acciones de recorrido en un envío %s', async (estado, accion) => {
  const id = '0412a7c1-0000-4000-8000-000000000002'
  saveSession({
    token: 't', expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin contratante', rol: 'Admin', tipoEmpresa: 'Contratante',
  })
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    id, estado, origen: { texto: 'Origen' }, destino: { texto: 'Destino' },
  })))
  montar(id)
  expect(await screen.findByRole('heading', { name: /Envío/ })).toBeVisible()
  expect(screen.queryByRole('button', { name: accion })).not.toBeInTheDocument()
})

it('conserva el envío visible y permite reintentar cada consulta secundaria por separado', async () => {
  const id = '0412a7c1-0000-4000-8000-000000000003'
  const detalleUrl = `/api/envios/${id}`
  const cotizacionesUrl = `${detalleUrl}/cotizaciones`
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Despachador Demo',
    rol: 'Despachador',
    tipoEmpresa: 'Transportista',
  })
  const errores: Record<string, string> = {
    '/api/vehiculos': 'Servicio de vehículos temporalmente caído.',
    '/api/conductores?estado=Activo': 'Servicio de conductores temporalmente caído.',
    '/api/catalogos/monedas': 'Servicio de monedas temporalmente caído.',
    [cotizacionesUrl]: 'Servicio de cotizaciones temporalmente caído.',
  }
  const fetchApi = vi.fn(async (url: string) => {
    if (url === detalleUrl) {
      return Response.json({
        id, estado: 'Pendiente', clienteNombre: 'Cliente Demo',
        origen: { texto: 'Origen' }, destino: { texto: 'Destino' },
      })
    }
    if (url in errores) return Response.json({ detail: errores[url] }, { status: 503 })
    return Response.json([])
  })
  vi.stubGlobal('fetch', fetchApi)
  montar(id)

  expect(await screen.findByText('Cliente Demo', { exact: false })).toBeVisible()
  for (const mensaje of Object.values(errores)) {
    expect(await screen.findByText(mensaje, { exact: false })).toBeVisible()
  }
  expect(screen.getByRole('button', { name: 'Asignar' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Agregar cotización' })).toBeDisabled()
  expect(screen.queryByText('No hay cotizaciones.')).not.toBeInTheDocument()

  const alerta = screen.getByText('No pudimos cargar las cotizaciones').closest<HTMLElement>('[role="alert"]')!
  delete errores[cotizacionesUrl]
  fetchApi.mockClear()
  fireEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

  expect(await screen.findByText('No hay cotizaciones.')).toBeVisible()
  expect(screen.queryByText('No pudimos cargar las cotizaciones')).not.toBeInTheDocument()
  expect(screen.getByText('No pudimos cargar las monedas')).toBeVisible()
  expect(fetchApi.mock.calls).toEqual([[cotizacionesUrl, expect.anything()]])
})
