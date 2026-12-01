import type { Rol } from '../types'

export function rolesCompatibles(roles: Rol[], tipoEmpresa?: string) {
  return roles.filter((rol) => {
    if (rol.nombre === 'Admin') return true
    if (tipoEmpresa === 'Transportista') return rol.nombre === 'Despachador' || rol.nombre === 'Conductor'
    if (tipoEmpresa === 'Contratante') return rol.nombre === 'Contratante'
    return false
  })
}

/** El alta de usuarios no crea perfil de conductor; ese flujo vive en la sección Conductores. */
export function rolesParaCrearUsuario(roles: Rol[], tipoEmpresa?: string) {
  return rolesCompatibles(roles, tipoEmpresa).filter((rol) => rol.nombre !== 'Conductor')
}
