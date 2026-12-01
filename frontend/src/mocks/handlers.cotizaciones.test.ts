import { describe, expect, it } from 'vitest'
import type { Cotizacion, CotizacionListadoResponse } from '@/features/cotizaciones/api/cotizaciones.api'
import { mockRequest } from './handlers'

const token = (rol: string, tipoEmpresa = 'Transportista', email = `${rol.toLowerCase()}@quickgo.demo`) =>
  `mock.${rol}.${tipoEmpresa}.${encodeURIComponent(email)}`

describe('mock cotizaciones globales', () => {
  const admin = token('Admin')
  const despachador = token('Despachador')
  const conductor = token('Conductor')
  const adminContratante = token('Admin', 'Contratante')

  it('lista las cotizaciones de la empresa con datos del envío y filtro por estado', async () => {
    const todas = await mockRequest<CotizacionListadoResponse>('/cotizaciones?tamanoPagina=100', {
      method: 'GET',
      token: admin,
    })

    expect(todas.pagina).toBe(1)
    expect(todas.tamanoPagina).toBe(100)
    expect(todas.total).toBeGreaterThanOrEqual(7)
    expect(todas.items[0]).toEqual(expect.objectContaining({
      clienteNombre: expect.any(String),
      origenTexto: expect.any(String),
      destinoTexto: expect.any(String),
      estadoEnvio: expect.any(String),
      fechaProgramada: expect.any(String),
    }))

    const vencidas = await mockRequest<CotizacionListadoResponse>('/cotizaciones?estado=Vencida', {
      method: 'GET',
      token: admin,
    })
    expect(vencidas.items.length).toBeGreaterThan(0)
    expect(vencidas.items.every((cotizacion) => cotizacion.estado === 'Vencida' && cotizacion.vencida)).toBe(true)

    const segundaPagina = await mockRequest<CotizacionListadoResponse>('/cotizaciones?pagina=2&tamanoPagina=2', {
      method: 'GET',
      token: admin,
    })
    expect(segundaPagina.total).toBe(todas.total)
    expect(segundaPagina.items).toHaveLength(2)
  })

  it('solo permite Admin y Despachador de una empresa transportista', async () => {
    await expect(mockRequest('/cotizaciones', { method: 'GET', token: despachador }))
      .resolves.toMatchObject({ pagina: 1 })

    await expect(mockRequest('/cotizaciones', { method: 'GET', token: conductor }))
      .rejects.toMatchObject({ status: 403 })
    await expect(mockRequest('/cotizaciones', { method: 'GET', token: adminContratante }))
      .rejects.toMatchObject({ status: 403 })
    await expect(mockRequest('/cotizaciones', { method: 'GET' }))
      .rejects.toMatchObject({ status: 401 })
  })

  it('acepta una cotización vigente y actualiza la tarifa del envío', async () => {
    const lista = await mockRequest<CotizacionListadoResponse>('/cotizaciones?tamanoPagina=100', {
      method: 'GET',
      token: admin,
    })
    const objetivo = lista.items.find((cotizacion) => !cotizacion.aceptada && !cotizacion.vencida)
    expect(objetivo).toBeDefined()

    const aceptada = await mockRequest<Cotizacion>(
      `/envios/${objetivo!.envioId}/cotizaciones/${objetivo!.id}/aceptar`,
      { method: 'PATCH', token: admin },
    )
    expect(aceptada).toMatchObject({
      id: objetivo!.id,
      envioId: objetivo!.envioId,
      monto: objetivo!.monto,
      aceptada: true,
      vencida: false,
    })

    const envio = await mockRequest<{ tarifa: number; margen: number }>(`/envios/${objetivo!.envioId}`, {
      method: 'GET',
      token: admin,
    })
    expect(envio.tarifa).toBe(objetivo!.monto)
    expect(envio.margen).toBe(objetivo!.monto)

    const despues = await mockRequest<CotizacionListadoResponse>('/cotizaciones?tamanoPagina=100', {
      method: 'GET',
      token: admin,
    })
    expect(despues.items.find((cotizacion) => cotizacion.id === objetivo!.id))
      .toMatchObject({ aceptada: true, estado: 'Aceptada' })
  })
})
