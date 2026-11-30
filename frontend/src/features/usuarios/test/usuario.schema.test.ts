import { describe, expect, it } from 'vitest'
import { usuarioSchema } from '../schema/usuario.schema'

const values = {
  primerNombre: ' Ana ',
  segundoNombre: '',
  primerApellido: ' López ',
  segundoApellido: '',
  telefono: ' ',
  email: 'ana@example.com',
  password: 'clave1234',
  rolId: '00000000-0000-0000-0000-000000000001',
}

describe('usuarioSchema (espejo de CrearUsuarioRequest y ActualizarUsuarioRequest)', () => {
  it('valida credenciales al crear y permite omitir campos opcionales', () => {
    expect(usuarioSchema(false).parse(values)).toMatchObject({
      primerNombre: 'Ana',
      segundoNombre: '',
      primerApellido: 'López',
      telefono: '',
      email: 'ana@example.com',
      rolId: '00000000-0000-0000-0000-000000000001',
    })
  })

  it('no exige ni valida email y contraseña al editar', () => {
    expect(usuarioSchema(true).safeParse({ ...values, email: '', password: '' }).success).toBe(true)
  })

  it('rechaza una contraseña sin letra y número', () => {
    const result = usuarioSchema(false).safeParse({ ...values, password: 'abcdefgh' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toContain('La contraseña debe incluir al menos un número.')
    }
  })

  it('requiere rol y email válidos para crear', () => {
    expect(usuarioSchema(false).safeParse({ ...values, rolId: 'rol-admin' }).success).toBe(false)
    expect(usuarioSchema(false).safeParse({ ...values, rolId: '' }).success).toBe(false)
    expect(usuarioSchema(false).safeParse({ ...values, email: 'no-es-email' }).success).toBe(false)
  })
})
