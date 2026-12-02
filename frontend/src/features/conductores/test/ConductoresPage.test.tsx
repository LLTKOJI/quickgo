import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { ConductorDetallePage, ConductorNuevoPage, ConductoresPage } from '..'
import type { Conductor } from '../api/conductores.api'

const conductor: Conductor = {
  id: '0412a7c1-0000-4000-8000-000000000001',
  nombreCompleto: 'Ana López',
  primerNombre: 'Ana',
  segundoNombre: null,
  primerApellido: 'López',
  segundoApellido: null,
  telefono: null,
  licencia: 'LIC-100',
  venceLicencia: '2020-06-15',
  estado: 'Activo',
  tipoConductor: 'Externo',
  email: null,
  tieneAcceso: false,
}

const asignacion = {
  vehiculoId: '0412a7c1-0000-4000-8000-000000000002',
  conductorId: conductor.id,
  nombreConductor: conductor.nombreCompleto,
  fechaInicio: '2026-06-15T15:30:00Z',
}

const listaUrl = '/api/conductores'
const detalleUrl = `${listaUrl}/${conductor.id}`
const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))

function abrirConductores(rol = 'Admin') {
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: conductor.nombreCompleto,
    rol,
    tipoEmpresa: 'Transportista',
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/conductores']}>
        <Routes>
          <Route path="/conductores" element={<ConductoresPage />} />
          <Route path="/conductores/nuevo" element={<ConductorNuevoPage />} />
          <Route path="/conductores/:id" element={<ConductorDetallePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('flujos de conductores', () => {
  afterEach(() => {
    clearSession()
    vi.unstubAllGlobals()
  })

  it('permite al conductor consultar su historial con asignaciones vigentes y finalizadas', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url === listaUrl) return json([conductor])
      if (url === detalleUrl) return json(conductor)
      if (url === `${detalleUrl}/asignaciones`) return json([
        { ...asignacion, id: 'a1', placa: 'HND-100', fechaFin: null, vigente: true },
        { ...asignacion, id: 'a2', placa: 'HND-200', fechaFin: '2026-06-16T15:30:00Z', vigente: false },
      ])
      return json({}, 404)
    }))
    const user = abrirConductores('Conductor')

    expect(screen.queryByRole('link', { name: 'Registrar conductor' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('link', { name: conductor.nombreCompleto }))
    expect(await screen.findByRole('heading', { name: conductor.nombreCompleto })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'HND-100' })).toHaveAttribute('href', `/vehiculos/${asignacion.vehiculoId}`)
    expect(screen.getByText('Vigente')).toBeInTheDocument()
    expect(screen.getByText('Finalizada')).toBeInTheDocument()
    expect(screen.getByText(/vencida/)).toBeInTheDocument()
  })

  it('permite reintentar el historial sin ocultar el perfil del conductor', async () => {
    let intentosHistorial = 0
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url === listaUrl) return json([conductor])
      if (url === detalleUrl) return json(conductor)
      if (url === `${detalleUrl}/asignaciones`) {
        return ++intentosHistorial === 1 ? json({ detail: 'Historial temporalmente no disponible.' }, 503) : json([])
      }
      return json({}, 404)
    }))
    const user = abrirConductores('Conductor')

    await user.click(await screen.findByRole('link', { name: conductor.nombreCompleto }))
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Historial temporalmente no disponible.')
    expect(screen.getByRole('heading', { name: conductor.nombreCompleto })).toBeVisible()
    expect(screen.queryByText('Este conductor aún no tiene asignaciones.')).not.toBeInTheDocument()

    await user.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Este conductor aún no tiene asignaciones.')).toBeVisible()
  })

  it('registra un externo desde el alta dedicada y abre su detalle', async () => {
    const nuevo = { ...conductor, venceLicencia: '2027-06-15' }
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === listaUrl) return init?.method === 'POST' ? json(nuevo, 201) : json([])
      if (url === detalleUrl) return json(nuevo)
      if (url === `${detalleUrl}/asignaciones`) return json([])
      return json({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = abrirConductores()

    await user.click(screen.getByRole('link', { name: 'Registrar conductor' }))
    await user.selectOptions(screen.getByLabelText('Tipo de conductor'), 'Externo')
    expect(screen.queryByLabelText('Contraseña inicial')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Primer nombre'), ' Ana ')
    await user.type(screen.getByLabelText('Primer apellido'), 'López')
    await user.type(screen.getByLabelText('Número de licencia'), ' LIC-100 ')
    await user.type(screen.getByLabelText('Vencimiento de la licencia'), '2027-06-15')
    await user.click(screen.getByRole('button', { name: 'Guardar conductor' }))

    expect(await screen.findByText('Conductor registrado.')).toBeInTheDocument()
    expect(await screen.findByText('Este conductor aún no tiene asignaciones.')).toBeInTheDocument()
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(post?.[0]).toBe(listaUrl)
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({
      primerNombre: 'Ana',
      segundoNombre: null,
      primerApellido: 'López',
      segundoApellido: null,
      telefono: null,
      licencia: 'LIC-100',
      venceLicencia: '2027-06-15',
      tipoConductor: 'Externo',
      email: null,
      password: null,
    })
  })

  it('conserva la edición y persiste el cambio de estado sin enviar credenciales', async () => {
    let actual = { ...conductor, tipoConductor: 'Interno', email: 'ana@example.com', tieneAcceso: true }
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === listaUrl) return json([actual])
      if (url === detalleUrl && init?.method === 'PUT') {
        actual = { ...actual, ...JSON.parse(String(init.body)) }
        return json(actual)
      }
      return json({}, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = abrirConductores()

    await user.click(await screen.findByRole('button', { name: 'Editar a Ana López' }))
    expect(screen.getByLabelText('Primer nombre')).toHaveValue('Ana')
    await user.selectOptions(screen.getByLabelText('Estado del conductor'), 'Inactivo')
    await user.click(screen.getByRole('button', { name: 'Guardar conductor' }))

    expect(await screen.findByText('Conductor actualizado.')).toBeInTheDocument()
    expect(screen.getByText('Inactivo', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Con acceso')).toBeInTheDocument()
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')
    expect(put?.[0]).toBe(detalleUrl)
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({
      primerNombre: 'Ana',
      segundoNombre: null,
      primerApellido: 'López',
      segundoApellido: null,
      telefono: null,
      licencia: 'LIC-100',
      venceLicencia: '2020-06-15',
      estado: 'Inactivo',
    })
  })
})
