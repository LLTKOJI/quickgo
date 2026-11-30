import { api } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type { Contacto, ContactoRequest } from '../types'

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return 'Tu empresa no tiene permiso para administrar contactos.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function listarContactos(): Promise<Contacto[]> {
  return api<Contacto[]>('/contactos')
}

export function crearContacto(request: ContactoRequest): Promise<Contacto> {
  return api<Contacto>('/contactos', { method: 'POST', body: request })
}

export function actualizarContacto(id: string, request: ContactoRequest): Promise<Contacto> {
  return api<Contacto>(`/contactos/${id}`, { method: 'PUT', body: request })
}

export function desactivarContacto(id: string): Promise<Contacto> {
  return api<Contacto>(`/contactos/${id}/desactivar`, { method: 'PATCH' })
}
