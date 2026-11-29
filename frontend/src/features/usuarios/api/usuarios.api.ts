import { api } from '@/lib/api'
import type { Rol } from '@/lib/roles'

export interface ActualizarUsuarioRequest {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string | null
  rolId: string
}

export interface CrearUsuarioRequest extends ActualizarUsuarioRequest {
  email: string
  password: string
}

export interface Usuario extends ActualizarUsuarioRequest {
  id: string
  rol: Rol
  nombreCompleto: string
  email: string
  activo: boolean
}

export interface RolOpcion {
  id: string
  nombre: Rol
  descripcion: string | null
}

export const usuariosKey = ['usuarios'] as const

export const listarUsuarios = () => api<Usuario[]>('/usuarios')
export const listarRoles = () => api<RolOpcion[]>('/catalogos/roles')

export function crearUsuario(body: CrearUsuarioRequest) {
  return api<Usuario>('/usuarios', { method: 'POST', body })
}

export function actualizarUsuario(id: string, body: ActualizarUsuarioRequest) {
  return api<Usuario>(`/usuarios/${id}`, { method: 'PUT', body })
}

export function desactivarUsuario(id: string) {
  return api<Usuario>(`/usuarios/${id}/desactivar`, { method: 'PATCH' })
}
