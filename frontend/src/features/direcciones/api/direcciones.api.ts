import { api, query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type { Ciudad, Departamento, Direccion, DireccionRequest, Pais } from '../types'

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'Tu rol no tiene permiso para administrar direcciones.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function listarDirecciones(): Promise<Direccion[]> {
  return api<Direccion[]>('/direcciones')
}

export function crearDireccion(request: DireccionRequest): Promise<Direccion> {
  return api<Direccion>('/direcciones', { method: 'POST', body: request })
}

export function actualizarDireccion(id: string, request: DireccionRequest): Promise<Direccion> {
  return api<Direccion>(`/direcciones/${id}`, { method: 'PUT', body: request })
}

export function listarPaises(): Promise<Pais[]> {
  return api<Pais[]>('/catalogos/paises')
}

export function listarDepartamentos(paisId: string): Promise<Departamento[]> {
  return api<Departamento[]>(`/catalogos/departamentos${query({ paisId })}`)
}

export function listarCiudades(departamentoId: string): Promise<Ciudad[]> {
  return api<Ciudad[]>(`/catalogos/ciudades${query({ departamentoId })}`)
}
