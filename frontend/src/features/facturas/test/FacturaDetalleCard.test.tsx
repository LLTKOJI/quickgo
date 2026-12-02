import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearSession, saveSession } from '@/lib/session'
import { METODOS_PAGO, type FacturaDetalle, type MetodoPago } from '../api/facturas.api'
import { FacturaDetalleCard } from '../components/FacturaDetalleCard'

const id = '0412a7c1-0000-4000-8000-000000000001'
const detalleUrl = `/api/facturas/${id}`
const pagosUrl = `${detalleUrl}/pagos`

const factura: FacturaDetalle = {
  id,
  envioId: '0412a7c1-0000-4000-8000-000000000002',
  monto: 1000,
  monedaCodigo: 'HNL',
  estado: 'Pendiente',
  fechaEmision: '2026-05-01T12:00:00Z',
  totalPagado: 250,
  saldoPendiente: 750,
  pagos: [
    {
      id: '0412a7c1-0000-4000-8000-000000000003',
      metodo: 'Efectivo',
      monto: 250,
      fechaPago: '2026-05-02T12:00:00Z',
    },
  ],
}

function copia(valor: FacturaDetalle): FacturaDetalle {
  return { ...valor, pagos: valor.pagos.map((pago) => ({ ...pago })) }
}

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <FacturaDetalleCard id={id} puedeCobrar onClose={() => undefined} />
    </QueryClientProvider>,
  )
}

describe('FacturaDetalleCard', () => {
  beforeEach(() => {
    saveSession({
      token: 't',
      expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
      nombreCompleto: 'Admin Demo',
      rol: 'Admin',
      tipoEmpresa: 'Transportista',
    })
  })

  afterEach(() => {
    clearSession()
    vi.unstubAllGlobals()
  })

  it('ofrece los tres métodos, envía el elegido y lo muestra en el historial', async () => {
    let actual = copia(factura)
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === detalleUrl) return Promise.resolve(Response.json(actual))
      if (url === pagosUrl && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as { metodo: MetodoPago; monto: number }
        const pago = {
          id: '0412a7c1-0000-4000-8000-000000000004',
          metodo: body.metodo,
          monto: body.monto,
          fechaPago: new Date().toISOString(),
        }
        actual = {
          ...actual,
          pagos: [...actual.pagos, pago],
          totalPagado: actual.totalPagado + body.monto,
          saldoPendiente: actual.saldoPendiente - body.monto,
          estado: actual.saldoPendiente - body.monto === 0 ? 'Pagada' : 'Pendiente',
        }
        return Promise.resolve(Response.json({
          ...pago,
          facturaId: id,
          saldoRestante: actual.saldoPendiente,
          estadoFactura: actual.estado,
        }, { status: 201 }))
      }
      return Promise.resolve(Response.json({}, { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    montar()

    const selector = await screen.findByLabelText('Método de pago')
    expect(Array.from(selector.querySelectorAll('option')).map((option) => option.value))
      .toEqual(['', ...METODOS_PAGO])
    const historial = screen.getByRole('table')
    expect(within(historial).getByText('Efectivo')).toBeInTheDocument()
    expect(within(historial).getByText('L 250.00')).toBeInTheDocument()
    expect(historial.querySelector('time[datetime="2026-05-02T12:00:00Z"]')).not.toBeNull()

    fireEvent.change(selector, { target: { value: 'Transferencia' } })
    fireEvent.change(screen.getByLabelText('Monto (HNL)'), { target: { value: '750' } })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('Pago registrado. La factura quedó pagada.')).toBeInTheDocument()
    const envio = fetchMock.mock.calls.find(([url, init]) => url === pagosUrl && init?.method === 'POST')
    expect(JSON.parse(String(envio?.[1]?.body))).toEqual({ metodo: 'Transferencia', monto: 750 })

    const fila = within(screen.getByRole('table')).getByRole('row', { name: /Transferencia/ })
    expect(within(fila).getByText('L 750.00')).toBeInTheDocument()
    expect(fila.querySelector('time')).not.toBeNull()
  })

  it('muestra el estado vacío del historial y mantiene disponible el formulario', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({
      ...copia(factura),
      totalPagado: 0,
      saldoPendiente: 1000,
      pagos: [],
    }))))
    montar()

    expect(await screen.findByText('Aún no hay pagos registrados.')).toBeInTheDocument()
    expect(screen.getByLabelText('Método de pago')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Registrar pago' })).toBeInTheDocument()
  })

  it('muestra el error del detalle y solo presenta el historial cuando se recupera la factura', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ detail: 'Factura temporalmente no disponible.' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json(copia(factura)))
    vi.stubGlobal('fetch', fetchMock)
    montar()

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Factura temporalmente no disponible.')
    expect(screen.queryByText('Aún no hay pagos registrados.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument()

    fireEvent.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('row', { name: /Efectivo/ })).toBeVisible()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([detalleUrl, detalleUrl])
  })

  it('muestra el detalle del error 400 devuelto por la API', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string, init?: RequestInit) => {
      if (url === detalleUrl) return Promise.resolve(Response.json(copia(factura)))
      if (url === pagosUrl && init?.method === 'POST') {
        return Promise.resolve(Response.json({
          title: 'Monto excede el saldo',
          detail: 'El monto no puede ser mayor que el saldo pendiente (750).',
        }, { status: 400 }))
      }
      return Promise.resolve(Response.json({}, { status: 404 }))
    }))
    montar()

    fireEvent.change(await screen.findByLabelText('Método de pago'), { target: { value: 'Tarjeta' } })
    fireEvent.change(screen.getByLabelText('Monto (HNL)'), { target: { value: '100' } })
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }))

    expect(await screen.findByText('No pudimos registrar el pago')).toBeInTheDocument()
    expect(screen.getByText('El monto no puede ser mayor que el saldo pendiente (750).')).toBeInTheDocument()
    expect(screen.getByLabelText('Método de pago')).toBeInTheDocument()
  })
})
