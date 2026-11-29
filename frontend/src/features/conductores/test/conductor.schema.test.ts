import { describe, expect, it } from 'vitest'
import { toCrearConductorRequest } from '../api/conductores.api'
import { crearConductorSchema } from '../schema/conductor.schema'

const values = {
  primerNombre: ' Ana ',
  segundoNombre: '',
  primerApellido: ' López ',
  segundoApellido: '',
  telefono: ' ',
  email: 'ana@example.com',
  password: 'clave1234',
  tipoConductor: 'Interno' as const,
  licencia: ' LIC-100 ',
  venceLicencia: '2027-06-15',
}

describe('crearConductorSchema (espejo de CrearConductorRequest)', () => {
  it('requiere credenciales para internos y normaliza campos opcionales', () => {
    const form = crearConductorSchema.parse(values)

    expect(toCrearConductorRequest(form)).toEqual({
      primerNombre: 'Ana',
      segundoNombre: null,
      primerApellido: 'López',
      segundoApellido: null,
      telefono: null,
      email: 'ana@example.com',
      password: 'clave1234',
      tipoConductor: 'Interno',
      licencia: 'LIC-100',
      venceLicencia: '2027-06-15',
    })
  })

  it('no exige credenciales a conductores externos y no las envía', () => {
    const form = crearConductorSchema.parse({ ...values, tipoConductor: 'Externo', email: '', password: '' })
    expect(toCrearConductorRequest(form)).toMatchObject({
      tipoConductor: 'Externo',
      email: null,
      password: null,
    })
  })

  it('rechaza una contraseña sin letra y número para conductor interno', () => {
    const result = crearConductorSchema.safeParse({ ...values, password: 'abcdefgh' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.map((issue) => issue.message)).toContain('La contraseña debe incluir al menos un número.')
  })

  it('rechaza fechas inexistentes', () => {
    expect(crearConductorSchema.safeParse({ ...values, venceLicencia: '2027-02-30' }).success).toBe(false)
  })
})
