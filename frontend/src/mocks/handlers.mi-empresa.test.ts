import { describe, expect, it } from 'vitest'
import { mockRequest } from './handlers'
import type { EmpresaPerfil } from '@/features/mi-empresa/types'

describe('mock perfil de empresa', () => {
  it('devuelve los datos registrados para la cuenta cliente autenticada', async () => {
    const email = `perfil-${crypto.randomUUID()}@quickgo.demo`
    const registro = {
      email,
      password: 'Demo1234',
      nombreComercial: 'Agro del Norte',
      razonSocial: 'Agro del Norte S.A.',
      rtn: '08019999123456',
      tipo: 'Contratante' as const,
      plan: 'Profesional' as const,
      primerNombre: 'Ana',
      segundoNombre: null,
      primerApellido: 'López',
      segundoApellido: null,
      telefono: null,
    }

    await mockRequest('/empresas/registro', { method: 'POST', body: registro })
    const token = `mock.Admin.Contratante.${encodeURIComponent(email)}`
    const empresa = await mockRequest<EmpresaPerfil>('/empresas/mia', { method: 'GET', token })

    expect(empresa).toMatchObject({
      nombreComercial: registro.nombreComercial,
      razonSocial: registro.razonSocial,
      rtn: registro.rtn,
      tipo: 'Contratante',
      plan: 'Profesional',
      activa: true,
    })
  })

  it('deniega el perfil a empresas transportistas', async () => {
    const token = `mock.Admin.Transportista.${encodeURIComponent(`perfil-${crypto.randomUUID()}@quickgo.demo`)}`

    await expect(mockRequest('/empresas/mia', { method: 'GET', token }))
      .rejects.toMatchObject({ status: 403 })
  })
})
