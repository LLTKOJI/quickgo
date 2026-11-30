import { beforeEach, describe, expect, it } from 'vitest'
import { clearSession, getSession, saveSession } from './session'

describe('session', () => {
  beforeEach(() => clearSession())

  it('conserva el tipo Contratante al guardar y recuperar la sesión', () => {
    saveSession({
      token: 'token',
      expiraEn: '2999-01-01T00:00:00Z',
      nombreCompleto: 'Agro Insumos',
      rol: 'Admin',
      tipoEmpresa: 'Contratante',
    })

    expect(getSession()?.tipoEmpresa).toBe('Contratante')
  })

  it('normaliza variantes del tipo empresa al iniciar sesión', () => {
    localStorage.setItem('quickgo.session', JSON.stringify({
      token: 'token',
      expiraEn: '2999-01-01T00:00:00Z',
      nombreCompleto: 'Agro Insumos',
      rol: 'Admin',
      tipoEmpresa: 'contratante',
    }))

    expect(getSession()?.tipoEmpresa).toBe('Contratante')
  })
})
