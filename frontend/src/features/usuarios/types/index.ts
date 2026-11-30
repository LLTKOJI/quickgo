import type { Rol as NombreRol } from '@/lib/roles'

export type EstadoUsuario = 'Activo' | 'Inactivo'

/** UsuarioResponse */
export interface Usuario {
  id: string
  rolId: string
  rol: NombreRol
  nombreCompleto: string
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string | null
  email: string
  activo: boolean
}

/** RolResponse */
export interface Rol {
  id: string
  nombre: NombreRol
  descripcion: string | null
}

/** CrearUsuarioRequest */
export interface CrearUsuarioRequest {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string | null
  email: string
  password: string
  rolId: string
}

/** ActualizarUsuarioRequest */
export type ActualizarUsuarioRequest = Omit<CrearUsuarioRequest, 'email' | 'password'>
