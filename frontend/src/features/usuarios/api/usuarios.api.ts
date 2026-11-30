import { api } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type { ActualizarUsuarioRequest, CrearUsuarioRequest, Rol, Usuario } from '../types'

export type { ActualizarUsuarioRequest, CrearUsuarioRequest, Rol as RolOpcion, Usuario } from '../types'

export const usuariosKey = ['usuarios'] as const

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'Tu rol no tiene permiso para esta acción.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

/** GET /usuarios — Admin; lista solo usuarios de la empresa actual. */
export function listarUsuarios(): Promise<Usuario[]> {
  return api<Usuario[]>('/usuarios')
}

/** GET /catalogos/roles — Admin. */
export function listarRoles(): Promise<Rol[]> {
  return api<Rol[]>('/catalogos/roles')
}

/** POST /usuarios — Admin. */
export function crearUsuario(request: CrearUsuarioRequest): Promise<Usuario> {
  return api<Usuario>('/usuarios', { method: 'POST', body: request })
}

/** PUT /usuarios/{id} — email y contraseña no son editables. */
export function actualizarUsuario(id: string, request: ActualizarUsuarioRequest): Promise<Usuario> {
  return api<Usuario>(`/usuarios/${id}`, { method: 'PUT', body: request })
}

/** PATCH /usuarios/{id}/desactivar — baja lógica. */
export function desactivarUsuario(id: string): Promise<Usuario> {
  return api<Usuario>(`/usuarios/${id}/desactivar`, { method: 'PATCH' })
}
