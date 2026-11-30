import { api, query } from '@/lib/api'
import type { Asignacion } from '@/features/vehiculos/types'
import { ApiError } from '@/lib/http'
import type { LicenciaPorVencer } from '../types'

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404 && /^not found$/i.test(error.message)) return 'No encontramos este conductor.'
    if (error.status === 403) return 'Tu rol no tiene permiso para esta acción.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function listarLicenciasPorVencer(dias = 30) {
  return api<LicenciaPorVencer[]>(`/conductores/licencias-por-vencer${query({ dias })}`)
}

export type EstadoConductor = 'Activo' | 'Inactivo'
export type TipoConductor = 'Interno' | 'Externo'

interface DatosConductor {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string | null
  licencia: string
  venceLicencia: string
}

export interface CrearConductorRequest extends DatosConductor {
  tipoConductor: TipoConductor
  email: string | null
  password: string | null
}

export interface ActualizarConductorRequest extends DatosConductor {
  estado: EstadoConductor
}

export interface Conductor extends ActualizarConductorRequest {
  id: string
  nombreCompleto: string
  tipoConductor: TipoConductor
  email: string | null
  tieneAcceso: boolean
}

export interface ConductorFiltro {
  estado?: EstadoConductor
  tipoConductor?: TipoConductor
}

export const conductoresKey = ['conductores'] as const
export const conductorDetalleKey = (id: string) => [...conductoresKey, 'detalle', id] as const

export function listarConductores(filtro: ConductorFiltro) {
  return api<Conductor[]>(`/conductores${query({ ...filtro })}`)
}

export function obtenerConductor(id: string) {
  return api<Conductor>(`/conductores/${encodeURIComponent(id)}`)
}

export function listarAsignacionesConductor(id: string) {
  return api<Asignacion[]>(`/conductores/${encodeURIComponent(id)}/asignaciones`)
}

export function crearConductor(body: CrearConductorRequest) {
  return api<Conductor>('/conductores', { method: 'POST', body })
}

export function actualizarConductor(id: string, body: ActualizarConductorRequest) {
  return api<Conductor>(`/conductores/${id}`, { method: 'PUT', body })
}
