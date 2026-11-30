import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveSession } from '@/lib/session'
import { MiEmpresaPage } from './MiEmpresaPage'

const response = {
  id: 'empresa-1',
  nombreComercial: 'Agro del Norte',
  razonSocial: 'Agro del Norte S.A.',
  slug: 'agro-del-norte',
  rtn: '08019999123456',
  tipo: 'Contratante',
  plan: 'Profesional',
  activa: true,
}

describe('MiEmpresaPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra la información de empresa en modo solo lectura', async () => {
    saveSession({
      token: 'test-token',
      expiraEn: new Date(Date.now() + 60_000).toISOString(),
      nombreCompleto: 'Ana López',
      rol: 'Admin',
      tipoEmpresa: 'Contratante',
    })
    const fetchMock = vi.fn(() => Promise.resolve(
      new Response(JSON.stringify(response), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    ))
    vi.stubGlobal('fetch', fetchMock)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MiEmpresaPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Agro del Norte S.A.')).toBeInTheDocument()
    expect(screen.getByText('08019999123456')).toBeInTheDocument()
    expect(screen.getByText('Profesional')).toBeInTheDocument()
    expect(screen.getByText('Activa')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/empresas/mia',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer test-token' }) }),
    )
  })
})
