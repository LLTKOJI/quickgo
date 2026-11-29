import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveSession } from '@/lib/session'
import { CatalogosPage } from '../components/CatalogosPage'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const paises = [
  { id: 'pais-a', nombre: 'País A', codigoIso: 'AAA' },
  { id: 'pais-b', nombre: 'País B', codigoIso: 'BBB' },
]

function renderCatalogos() {
  saveSession({
    token: 'token-prueba',
    expiraEn: new Date(Date.now() + 60_000).toISOString(),
    nombreCompleto: 'Admin Demo',
    rol: 'Admin',
    tipoEmpresa: 'Transportista',
  })

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CatalogosPage />
    </QueryClientProvider>,
  )
}

describe('CatalogosPage geografía', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('actualiza los conteos de departamentos y ciudades al cambiar el país', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/catalogos/tipos-vehiculo' || url === '/api/catalogos/monedas') return Promise.resolve(json([]))
      if (url === '/api/catalogos/paises') return Promise.resolve(json(paises))
      if (url === '/api/catalogos/departamentos?paisId=pais-a') {
        return Promise.resolve(json([{ id: 'departamento-a1', paisId: 'pais-a', nombre: 'Departamento A1' }]))
      }
      if (url === '/api/catalogos/departamentos?paisId=pais-b') {
        return Promise.resolve(
          json([
            { id: 'departamento-b1', paisId: 'pais-b', nombre: 'Departamento B1' },
            { id: 'departamento-b2', paisId: 'pais-b', nombre: 'Departamento B2' },
          ]),
        )
      }
      if (url === '/api/catalogos/ciudades?departamentoId=departamento-a1') {
        return Promise.resolve(json([{ id: 'ciudad-a1', departamentoId: 'departamento-a1', nombre: 'Ciudad A1' }]))
      }
      if (url === '/api/catalogos/ciudades?departamentoId=departamento-b1') {
        return Promise.resolve(
          json([
            { id: 'ciudad-b1', departamentoId: 'departamento-b1', nombre: 'Ciudad B1' },
            { id: 'ciudad-b2', departamentoId: 'departamento-b1', nombre: 'Ciudad B2' },
          ]),
        )
      }
      if (url === '/api/catalogos/ciudades?departamentoId=departamento-b2') {
        return Promise.resolve(json([{ id: 'ciudad-b3', departamentoId: 'departamento-b2', nombre: 'Ciudad B3' }]))
      }
      return Promise.resolve(json({}, 404))
    })
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    renderCatalogos()

    const geografia = screen.getByRole('region', { name: 'Geografía' })
    const selector = await within(geografia).findByRole('combobox', { name: 'País' })
    const filaDepartamentos = () => within(geografia).getByText('Departamentos').parentElement!
    const filaCiudades = () => within(geografia).getByText('Ciudades y municipios').parentElement!
    await waitFor(() => {
      expect(within(filaDepartamentos()).getByText('1', { exact: true })).toBeInTheDocument()
      expect(within(filaCiudades()).getByText('1', { exact: true })).toBeInTheDocument()
    })

    await user.selectOptions(selector, 'pais-b')

    await waitFor(() => {
      expect(within(filaDepartamentos()).getByText('2', { exact: true })).toBeInTheDocument()
      expect(within(filaCiudades()).getByText('3', { exact: true })).toBeInTheDocument()
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/catalogos/departamentos?paisId=pais-b',
      expect.objectContaining({ method: 'GET' }),
    )
  })
})
