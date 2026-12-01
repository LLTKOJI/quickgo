import { describe, expect, it } from 'vitest'
import type { Factura, FacturaDetalle } from '@/features/facturas/api/facturas.api'
import { mockRequest } from './handlers'

const token = (rol: string, tipoEmpresa = 'Transportista', email = `${rol.toLowerCase()}@quickgo.demo`) =>
  `mock.${rol}.${tipoEmpresa}.${encodeURIComponent(email)}`

const FACTURA_PARCIAL = 'f1a2b3c4-0000-4000-8000-000000000001'
const FACTURA_COMPLETA = 'f2b3c4d5-0000-4000-8000-000000000002'
const FACTURA_PAGADA = 'f3c4d5e6-0000-4000-8000-000000000003'
const ENVIO_COMPLETADO = '0385f0b6-0000-4000-8000-000000000006'

interface PagoRegistrado {
  id: string
  facturaId: string
  metodo: string
  monto: number
  fechaPago: string
  saldoRestante: number
  estadoFactura: 'Pendiente' | 'Pagada'
}

describe('mock facturas y pagos', () => {
  const admin = token('Admin')
  const despachador = token('Despachador')
  const conductor = token('Conductor')
  const adminContratante = token('Admin', 'Contratante')

  it('lista facturas con saldo y devuelve el detalle con sus pagos', async () => {
    const facturas = await mockRequest<Factura[]>('/facturas', { method: 'GET', token: admin })

    expect(facturas.length).toBeGreaterThanOrEqual(3)
    expect(facturas.find((factura) => factura.id === FACTURA_PARCIAL)).toMatchObject({
      estado: 'Pendiente',
      monto: 18500,
      monedaCodigo: 'HNL',
      totalPagado: 5000,
      saldoPendiente: 13500,
    })

    const pendientes = await mockRequest<Factura[]>('/facturas?estado=Pendiente', { method: 'GET', token: admin })
    expect(pendientes.every((factura) => factura.estado === 'Pendiente')).toBe(true)

    const detalle = await mockRequest<FacturaDetalle>(`/facturas/${FACTURA_PARCIAL}`, { method: 'GET', token: admin })
    expect(detalle.pagos).toEqual([
      {
        id: 'a1b2c3d4-0000-4000-8000-000000000001',
        metodo: 'Efectivo',
        monto: 5000,
        fechaPago: expect.any(String),
      },
    ])
  })

  it('genera la factura de un envío completado y rechaza envíos duplicados', async () => {
    const creada = await mockRequest<FacturaDetalle>('/facturas', {
      method: 'POST',
      token: admin,
      body: { envioId: ENVIO_COMPLETADO, monedaCodigo: null },
    })

    expect(creada).toMatchObject({
      envioId: ENVIO_COMPLETADO,
      monto: 21000,
      monedaCodigo: 'HNL',
      estado: 'Pendiente',
      totalPagado: 0,
      saldoPendiente: 21000,
      pagos: [],
    })

    await expect(mockRequest('/facturas', {
      method: 'POST',
      token: admin,
      body: { envioId: ENVIO_COMPLETADO, monedaCodigo: null },
    })).rejects.toMatchObject({ status: 409, title: 'Factura duplicada' })

    await expect(mockRequest('/facturas', {
      method: 'POST',
      token: despachador,
      body: { envioId: ENVIO_COMPLETADO, monedaCodigo: null },
    })).rejects.toMatchObject({ status: 403 })
  })

  it('registra pagos parciales y totales, y actualiza el estado de la factura', async () => {
    const parcial = await mockRequest<PagoRegistrado>(`/facturas/${FACTURA_PARCIAL}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Transferencia', monto: 3500 },
    })
    expect(parcial).toMatchObject({
      facturaId: FACTURA_PARCIAL,
      metodo: 'Transferencia',
      monto: 3500,
      saldoRestante: 10000,
      estadoFactura: 'Pendiente',
    })

    const detalleParcial = await mockRequest<FacturaDetalle>(`/facturas/${FACTURA_PARCIAL}`, {
      method: 'GET',
      token: admin,
    })
    expect(detalleParcial).toMatchObject({ totalPagado: 8500, saldoPendiente: 10000, estado: 'Pendiente' })
    expect(detalleParcial.pagos).toHaveLength(2)

    const completa = await mockRequest<PagoRegistrado>(`/facturas/${FACTURA_COMPLETA}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Efectivo', monto: 9800 },
    })
    expect(completa).toMatchObject({
      facturaId: FACTURA_COMPLETA,
      monto: 9800,
      saldoRestante: 0,
      estadoFactura: 'Pagada',
    })

    const detalleCompleta = await mockRequest<FacturaDetalle>(`/facturas/${FACTURA_COMPLETA}`, {
      method: 'GET',
      token: admin,
    })
    expect(detalleCompleta).toMatchObject({ totalPagado: 9800, saldoPendiente: 0, estado: 'Pagada' })
  })

  it('valida método, monto y saldo, y aplica 404, 403 y 401', async () => {
    await expect(mockRequest(`/facturas/${FACTURA_PARCIAL}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Cheque', monto: 100 },
    })).rejects.toMatchObject({ status: 400 })

    await expect(mockRequest(`/facturas/${FACTURA_PARCIAL}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Efectivo', monto: 0 },
    })).rejects.toMatchObject({ status: 400 })

    await expect(mockRequest(`/facturas/${FACTURA_PARCIAL}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Efectivo', monto: 999999 },
    })).rejects.toMatchObject({ status: 400, title: 'Monto excede el saldo' })

    await expect(mockRequest(`/facturas/${FACTURA_PAGADA}/pagos`, {
      method: 'POST',
      token: admin,
      body: { metodo: 'Efectivo', monto: 100 },
    })).rejects.toMatchObject({ status: 409, title: 'Factura pagada' })

    await expect(mockRequest(`/facturas/${FACTURA_PARCIAL}`, {
      method: 'GET',
      token: conductor,
    })).rejects.toMatchObject({ status: 403 })
    await expect(mockRequest('/facturas', {
      method: 'GET',
      token: adminContratante,
    })).rejects.toMatchObject({ status: 403 })
    await expect(mockRequest('/facturas', { method: 'GET' }))
      .rejects.toMatchObject({ status: 401 })
    await expect(mockRequest('/facturas/00000000-0000-4000-8000-000000000000', {
      method: 'GET',
      token: admin,
    })).rejects.toMatchObject({ status: 404 })
  })
})
