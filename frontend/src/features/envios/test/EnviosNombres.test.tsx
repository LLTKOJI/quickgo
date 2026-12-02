import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { EnvioForm } from '../components/EnvioForm'
import EnviosLista from '../components/EnviosLista'

function renderizar(vista: ReactNode) {
  saveSession({
    token: 't',
    expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={cliente}><MemoryRouter>{vista}</MemoryRouter></QueryClientProvider>)
}

afterEach(() => {
  vi.unstubAllGlobals()
  clearSession()
})

it('el listado encuentra clientes con todos los términos en cualquier orden y sin tildes', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([
    { id: '12345678', clienteNombre: 'José Andrés Muñoz Pérez', estado: 'Completado', fechaProgramada: '2026-12-01T12:00:00Z' },
    { id: '98765432', clienteNombre: 'José Andrés Muñoz', estado: 'Completado', fechaProgramada: '2026-12-01T12:00:00Z' },
  ])))
  renderizar(<EnviosLista />)

  expect(await screen.findByText('José Andrés Muñoz')).toBeVisible()
  const buscador = screen.getByRole('searchbox', { name: 'Buscar envíos' })
  fireEvent.change(buscador, { target: { value: '  PEREZ  jose\u0301  munoz ANDRES  ' } })
  expect(screen.getByText('José Andrés Muñoz Pérez')).toBeVisible()
  expect(screen.queryByText('José Andrés Muñoz')).not.toBeInTheDocument()

  fireEvent.change(buscador, { target: { value: 'Muñoz López' } })
  expect(screen.getByText('No hay envíos que coincidan con la búsqueda.')).toBeVisible()
})

it('el selector de clientes muestra ambos nombres y apellidos y omite el guion histórico', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(url === '/api/clientes' ? [
    { id: 'persona', primerNombre: 'José', segundoNombre: 'Andrés', primerApellido: 'Muñoz', segundoApellido: 'Pérez', tipoCliente: 'Particular' },
    { id: 'empresa', primerNombre: 'Transportes Peña y Asociados', primerApellido: '-', telefono: '-', tipoCliente: 'Empresa' },
  ] : [])))
  renderizar(<EnvioForm />)

  const persona = await screen.findByRole('option', { name: 'José Andrés Muñoz Pérez' })
  expect(persona).toHaveValue('persona')
  expect(screen.getByRole('option', { name: 'Transportes Peña y Asociados' })).toHaveValue('empresa')
})
