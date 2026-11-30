import { api, query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import type {
  AsignacionConductor,
  Conductor,
  ConductorFiltro,
  CrearConductorRequest,
  LicenciaPorVencer,
} from '../types'
import type { CrearConductorFormValues } from '../schema/conductor.schema'

/** Mensaje del backend para los errores de conductores. */
export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404 && /^not found$/i.test(error.message)) return 'No encontramos este conductor.'
    if (error.status === 403) return 'Tu rol no tiene permiso para esta acción.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

/** GET /conductores — Admin, Despachador y Conductor (solo su perfil). */
export function listarConductores(filtro: ConductorFiltro = {}): Promise<Conductor[]> {
  return api<Conductor[]>(`/conductores${query({
    estado: filtro.estado,
    tipoConductor: filtro.tipoConductor,
  })}`)
}

/** GET /conductores/{id} */
export function obtenerConductor(id: string): Promise<Conductor> {
  return api<Conductor>(`/conductores/${id}`)
}

/** POST /conductores — Admin y Despachador. */
export function crearConductor(request: CrearConductorRequest): Promise<Conductor> {
  return api<Conductor>('/conductores', { method: 'POST', body: request })
}

/** GET /conductores/{id}/asignaciones */
export function listarAsignacionesConductor(id: string): Promise<AsignacionConductor[]> {
  return api<AsignacionConductor[]>(`/conductores/${id}/asignaciones`)
}

/** GET /conductores/licencias-por-vencer?dias= — Admin y Despachador. */
export function listarLicenciasPorVencer(dias = 30): Promise<LicenciaPorVencer[]> {
  return api<LicenciaPorVencer[]>(`/conductores/licencias-por-vencer${query({ dias })}`)
}

const nullable = (value: string) => (value.trim() ? value.trim() : null)

export function toCrearConductorRequest(values: CrearConductorFormValues): CrearConductorRequest {
  return {
    primerNombre: values.primerNombre.trim(),
    segundoNombre: nullable(values.segundoNombre),
    primerApellido: values.primerApellido.trim(),
    segundoApellido: nullable(values.segundoApellido),
    telefono: nullable(values.telefono),
    email: values.tipoConductor === 'Interno' ? values.email.trim() : null,
    password: values.tipoConductor === 'Interno' ? values.password : null,
    tipoConductor: values.tipoConductor,
    licencia: values.licencia.trim(),
    venceLicencia: values.venceLicencia,
  }
}
