import { api, query } from '@/lib/api'
import type { Asignacion } from '@/features/vehiculos/types'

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
