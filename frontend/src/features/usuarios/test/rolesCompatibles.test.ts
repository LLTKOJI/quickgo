import { describe, expect, it } from 'vitest'
import type { Rol } from '../types'
import { rolesParaGestionarUsuario } from '../components/rolesCompatibles'

const roles: Rol[] = [
  { id: 'rol-admin', nombre: 'Admin', descripcion: null },
  { id: 'rol-despacho', nombre: 'Despachador', descripcion: null },
  { id: 'rol-conductor', nombre: 'Conductor', descripcion: null },
  { id: 'rol-contratante', nombre: 'Contratante', descripcion: null },
]

describe('roles de usuarios', () => {
  it('solo ofrece Admin y Despachador al crear o editar un usuario de una transportista', () => {
    const nombres = rolesParaGestionarUsuario(roles, 'Transportista').map((rol) => rol.nombre)

    expect(nombres).toEqual(['Admin', 'Despachador'])
  })

  it('nunca ofrece roles de transportista para una empresa contratante', () => {
    const nombres = rolesParaGestionarUsuario(roles, 'Contratante').map((rol) => rol.nombre)

    expect(nombres).toEqual(['Admin', 'Contratante'])
  })
})
