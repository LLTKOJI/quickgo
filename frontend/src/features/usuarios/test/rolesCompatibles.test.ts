import { describe, expect, it } from 'vitest'
import type { Rol } from '../types'
import { rolesCompatibles, rolesParaCrearUsuario } from '../components/rolesCompatibles'

const roles: Rol[] = [
  { id: 'rol-admin', nombre: 'Admin', descripcion: null },
  { id: 'rol-despacho', nombre: 'Despachador', descripcion: null },
  { id: 'rol-conductor', nombre: 'Conductor', descripcion: null },
  { id: 'rol-contratante', nombre: 'Contratante', descripcion: null },
]

describe('roles de usuarios', () => {
  it('oculta Conductor al crear un usuario de una transportista', () => {
    const nombres = rolesParaCrearUsuario(roles, 'Transportista').map((rol) => rol.nombre)

    expect(nombres).toEqual(['Admin', 'Despachador'])
  })

  it('mantiene Conductor al editar un usuario existente', () => {
    const nombres = rolesCompatibles(roles, 'Transportista').map((rol) => rol.nombre)

    expect(nombres).toContain('Conductor')
  })
})
