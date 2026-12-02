import { api, query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type { LicenciaPorVencer, AsignacionConductor } from '../types'

export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404 && /^not found$/i.test(error.message)) return 'No encontramos este conductor.'
    if (error.status === 403) return 'Tu rol no tiene permiso para esta acción.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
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

/** GET /conductores — Admin y Despachador transportistas. */
export function listarConductores(filtro: ConductorFiltro = {}): Promise<Conductor[]> {
  return api<Conductor[]>(`/conductores${query({ estado: filtro.estado, tipoConductor: filtro.tipoConductor })}`)
}

/** GET /conductores/{id} */
export function obtenerConductor(id: string): Promise<Conductor> {
  return api<Conductor>(`/conductores/${encodeURIComponent(id)}`)
}

export function obtenerMiPerfil(): Promise<Conductor> {
  return api<Conductor>('/conductores/mi-perfil')
}

/** POST /conductores — Admin y Despachador. */
export function crearConductor(request: CrearConductorRequest): Promise<Conductor> {
  return api<Conductor>('/conductores', { method: 'POST', body: request })
}

/** PUT /conductores/{id} — Admin y Despachador. */
export function actualizarConductor(id: string, body: ActualizarConductorRequest): Promise<Conductor> {
  return api<Conductor>(`/conductores/${encodeURIComponent(id)}`, { method: 'PUT', body })
}

/** GET /conductores/{id}/asignaciones */
export function listarAsignacionesConductor(id: string): Promise<AsignacionConductor[]> {
  return api<AsignacionConductor[]>(`/conductores/${encodeURIComponent(id)}/asignaciones`)
}

/** GET /conductores/licencias-por-vencer?dias= — Admin y Despachador. */
export function listarLicenciasPorVencer(dias = 30): Promise<LicenciaPorVencer[]> {
  return api<LicenciaPorVencer[]>(`/conductores/licencias-por-vencer${query({ dias })}`)
}

export const conductoresKey = ['conductores'] as const
export const conductorDetalleKey = (id: string) => [...conductoresKey, 'detalle', id] as const
