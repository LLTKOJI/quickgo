import { describe, expect, it } from 'vitest'
import { mockRequest } from './handlers'
import type { Direccion, DireccionRequest, Pais } from '@/features/direcciones/types'

describe('mock direcciones', () => {
  it('serves geographic catalogs and creates and updates client addresses', async () => {
    const token = `mock.Admin.Contratante.${encodeURIComponent(`direcciones-${crypto.randomUUID()}@quickgo.demo`)}`
    const paises = await mockRequest<Pais[]>('/catalogos/paises', { method: 'GET', token })
    expect(paises).toEqual([{ id: 'p-hnd', nombre: 'Honduras', codigoIso: 'HND' }])

    const request: DireccionRequest = {
      clienteId: null,
      ciudadId: 'c-d-sps',
      callePrincipal: 'Bodega de prueba',
      numeroExterior: null,
      coloniaSector: 'Colonia Centro',
      referencia: null,
      lat: 15.5,
      lng: -88.0,
    }

    const created = await mockRequest<Direccion>('/direcciones', { method: 'POST', token, body: request })
    expect(created).toMatchObject({
      ...request,
      departamentoId: 'd-cortes',
      ciudadNombre: 'San Pedro Sula',
    })

    const updated = await mockRequest<Direccion>(`/direcciones/${created.id}`, {
      method: 'PUT',
      token,
      body: { ...request, ciudadId: 'c-d-tgu', callePrincipal: 'Bodega actualizada' },
    })
    expect(updated).toMatchObject({
      id: created.id,
      departamentoId: 'd-francisco-morazan',
      ciudadNombre: 'Tegucigalpa',
      callePrincipal: 'Bodega actualizada',
    })

    const anotherToken = `mock.Admin.Contratante.${encodeURIComponent(`otra-cuenta-${crypto.randomUUID()}@quickgo.demo`)}`
    const anotherAccount = await mockRequest<Direccion[]>('/direcciones', { method: 'GET', token: anotherToken })
    expect(anotherAccount.some((direccion) => direccion.id === created.id)).toBe(false)
  })

  it('returns the department for existing demo addresses', async () => {
    const token = `mock.Admin.Contratante.${encodeURIComponent(`direcciones-${crypto.randomUUID()}@quickgo.demo`)}`

    const direcciones = await mockRequest<Direccion[]>('/direcciones', { method: 'GET', token })

    expect(direcciones.find((direccion) => direccion.id === 'd-sps')).toMatchObject({
      ciudadId: 'c-d-sps',
      departamentoId: 'd-cortes',
      ciudadNombre: 'San Pedro Sula',
    })
  })
})
