import { describe, expect, it } from 'vitest'
import { mockRequest } from './handlers'
import type { CrearSubastaRequest, Subasta } from '@/features/subastas/types'

describe('mock publicación de cargas', () => {
  it('permite publicar y consultar cargas con el rol Admin de una empresa cliente', async () => {
    const token = `mock.Admin.Contratante.${encodeURIComponent(`publicacion-${crypto.randomUUID()}@quickgo.demo`)}`
    const request: CrearSubastaRequest = {
      tipoVehiculoId: 'tv-furgon',
      origenDireccionId: 'd-sps',
      destinoDireccionId: 'd-tgu',
      descripcion: 'Carga de prueba',
      pesoKg: 12_000,
      volumenM3: 40,
      precioMaximo: 35_000,
      monedaCodigo: 'HNL',
      fechaCierre: new Date(Date.now() + 60 * 60_000).toISOString(),
    }

    const creada = await mockRequest<Subasta>('/subastas', { method: 'POST', token, body: request })

    expect(creada).toMatchObject({
      ...request,
      estado: 'Abierta',
      tipoVehiculo: 'Cabezal con furgón',
      totalPujas: 0,
    })
    expect(await mockRequest<Subasta>(`/subastas/${creada.id}`, { method: 'GET', token })).toMatchObject({
      id: creada.id,
      descripcion: 'Carga de prueba',
    })
    expect((await mockRequest<Subasta[]>('/subastas/mias', { method: 'GET', token })).some(
      (subasta) => subasta.id === creada.id,
    )).toBe(true)
  })

  it('no permite publicar cargas desde una empresa transportista', async () => {
    const token = `mock.Admin.Transportista.${encodeURIComponent(`publicacion-${crypto.randomUUID()}@quickgo.demo`)}`
    const request: CrearSubastaRequest = {
      tipoVehiculoId: 'tv-furgon',
      origenDireccionId: 'd-sps',
      destinoDireccionId: 'd-tgu',
      descripcion: null,
      pesoKg: 12_000,
      volumenM3: null,
      precioMaximo: 35_000,
      monedaCodigo: 'HNL',
      fechaCierre: new Date(Date.now() + 60 * 60_000).toISOString(),
    }

    await expect(mockRequest('/subastas', { method: 'POST', token, body: request }))
      .rejects.toMatchObject({ status: 403 })
  })
})
