import { describe, expect, it } from 'vitest'
import { mockRequest } from './handlers'
import type { Contacto, ContactoRequest } from '@/features/contactos/types'

describe('mock contactos', () => {
  it('creates, updates and deactivates contacts per client account', async () => {
    const email = `contactos-${crypto.randomUUID()}@quickgo.demo`
    const token = `mock.Admin.Contratante.${encodeURIComponent(email)}`
    const request: ContactoRequest = {
      nombreCompleto: 'María López',
      cargo: 'Logística',
      telefono: '9999-1234',
      email: 'maria@example.com',
    }

    const created = await mockRequest<Contacto>('/contactos', { method: 'POST', token, body: request })
    expect(created.activo).toBe(true)
    expect(await mockRequest<Contacto[]>('/contactos', { method: 'GET', token })).toEqual([created])

    const updatedRequest = { ...request, cargo: 'Coordinación' }
    const updated = await mockRequest<Contacto>(`/contactos/${created.id}`, {
      method: 'PUT',
      token,
      body: updatedRequest,
    })
    expect(updated.cargo).toBe('Coordinación')

    const deactivated = await mockRequest<Contacto>(`/contactos/${created.id}/desactivar`, {
      method: 'PATCH',
      token,
    })
    expect(deactivated.activo).toBe(false)
    expect((await mockRequest<Contacto[]>('/contactos', { method: 'GET', token }))[0].activo).toBe(false)
  })

  it('does not expose client contacts to transportista accounts', async () => {
    const token = `mock.Admin.Transportista.${encodeURIComponent(`transportista-${crypto.randomUUID()}@quickgo.demo`)}`

    await expect(mockRequest('/contactos', { method: 'GET', token })).rejects.toMatchObject({ status: 403 })
  })
})
