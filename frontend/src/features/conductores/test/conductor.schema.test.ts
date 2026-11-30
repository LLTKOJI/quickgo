import { describe, expect, it } from 'vitest'
import { crearConductorSchema, editarConductorSchema } from '../schema/conductor.schema'

const values = {
  primerNombre: ' Ana ',
  segundoNombre: '',
  primerApellido: ' López ',
  segundoApellido: '',
  telefono: ' ',
  email: ' ana@example.com ',
  password: 'clave1234',
  tipoConductor: 'Interno' as const,
  estado: 'Activo' as const,
  licencia: ' LIC-100 ',
  venceLicencia: '2027-06-15',
}

describe('esquemas de conductores', () => {
  it('normaliza los datos y valida las credenciales de un conductor interno', () => {
    expect(crearConductorSchema.parse(values)).toMatchObject({
      primerNombre: 'Ana',
      primerApellido: 'López',
      licencia: 'LIC-100',
      telefono: '',
      email: 'ana@example.com',
    })
    const result = crearConductorSchema.safeParse({ ...values, email: '', password: 'abcdefgh' })
    expect(result.error?.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: ['email'] }),
      expect.objectContaining({ path: ['password'], message: 'La contraseña debe incluir al menos un número.' }),
    ]))
  })

  it('permite registrar externos y editar internos sin pedir credenciales', () => {
    const sinCredenciales = { ...values, email: '', password: '' }
    expect(crearConductorSchema.safeParse({ ...sinCredenciales, tipoConductor: 'Externo' }).success).toBe(true)
    expect(editarConductorSchema.parse({ ...sinCredenciales, estado: 'Inactivo' }).estado).toBe('Inactivo')
  })

  it.each(['2027-02-30', '0001-01-01'])('rechaza la fecha de vencimiento %s', (venceLicencia) => {
    expect(crearConductorSchema.safeParse({ ...values, venceLicencia }).success).toBe(false)
    expect(editarConductorSchema.safeParse({ ...values, venceLicencia }).success).toBe(false)
  })
})
