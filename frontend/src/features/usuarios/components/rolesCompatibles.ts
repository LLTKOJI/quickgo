import type { Rol } from '../types'

/** Las altas y ediciones de usuarios usan las mismas opciones; Conductores tiene su propio flujo. */
export function rolesParaGestionarUsuario(roles: Rol[], tipoEmpresa?: string) {
  return roles.filter((rol) => {
    if (tipoEmpresa === 'Transportista') return rol.nombre === 'Admin' || rol.nombre === 'Despachador'
    if (tipoEmpresa === 'Contratante') return rol.nombre === 'Admin' || rol.nombre === 'Contratante'
    return false
  })
}

