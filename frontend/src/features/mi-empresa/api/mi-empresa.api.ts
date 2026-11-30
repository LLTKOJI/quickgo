import { api } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type { EmpresaPerfil } from '../types'

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function obtenerMiEmpresa(): Promise<EmpresaPerfil> {
  return api<EmpresaPerfil>('/empresas/mia')
}
