import { api, query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import { fechaLocal, parseMonto, type CrearPujaFormValues, type CrearSubastaFormValues } from '../schema/subasta.schema'
import type {
  AdjudicarRequest,
  CrearPujaRequest,
  CrearSubastaRequest,
  EstadoSubasta,
  MejorOferta,
  PujaDetalle,
  PujaResponse,
  Subasta,
  SubastaAbierta,
} from '../types'


export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

const orNull = (value: string | undefined) => (value && value.trim() ? value.trim() : null)


export function toCrearSubastaRequest(values: CrearSubastaFormValues): CrearSubastaRequest {
  return {
    tipoVehiculoId: values.tipoVehiculoId,
    origenDireccionId: values.origenDireccionId,
    destinoDireccionId: values.destinoDireccionId,
    descripcion: orNull(values.descripcion),
    pesoKg: parseMonto(values.pesoKg),
    volumenM3: values.volumenM3.trim() ? parseMonto(values.volumenM3) : null,
    precioMaximo: parseMonto(values.precioMaximo),
    monedaCodigo: values.monedaCodigo.trim().toUpperCase(),
    fechaCierre: fechaLocal(values.fechaCierre).toISOString(),
  }
}

/** Formulario (texto) → CrearPujaRequest. */
export function toCrearPujaRequest(values: CrearPujaFormValues): CrearPujaRequest {
  return { conductorId: values.conductorId, monto: parseMonto(values.monto), mensaje: orNull(values.mensaje) }
}


export function listarSubastasAbiertas(tipoVehiculoId?: string): Promise<SubastaAbierta[]> {
  return api<SubastaAbierta[]>(`/subastas/abiertas${query({ tipoVehiculoId })}`)
}


export function obtenerMejorOferta(subastaId: string): Promise<MejorOferta> {
  return api<MejorOferta>(`/subastas/${subastaId}/mejor-oferta`)
}

/** POST /subastas/{id}/pujas */
export function pujar(subastaId: string, request: CrearPujaRequest): Promise<PujaResponse> {
  return api<PujaResponse>(`/subastas/${subastaId}/pujas`, { method: 'POST', body: request })
}

/** DELETE /subastas/{id}/pujas/mia — retira la puja activa de mi empresa (204). */
export function retirarMiPuja(subastaId: string): Promise<void> {
  return api<void>(`/subastas/${subastaId}/pujas/mia`, { method: 'DELETE' })
}

/** GET /subastas/mias */
export function listarMisSubastas(estado?: EstadoSubasta): Promise<Subasta[]> {
  return api<Subasta[]>(`/subastas/mias${query({ estado })}`)
}

/** GET /subastas/{id} */
export function obtenerSubasta(id: string): Promise<Subasta> {
  return api<Subasta>(`/subastas/${id}`)
}

/** POST /subastas */
export function crearSubasta(request: CrearSubastaRequest): Promise<Subasta> {
  return api<Subasta>('/subastas', { method: 'POST', body: request })
}

/** PATCH /subastas/{id}/cancelar */
export function cancelarSubasta(id: string): Promise<Subasta> {
  return api<Subasta>(`/subastas/${id}/cancelar`, { method: 'PATCH' })
}

/** GET /subastas/{id}/pujas */
export function listarPujas(id: string): Promise<PujaDetalle[]> {
  return api<PujaDetalle[]>(`/subastas/${id}/pujas`)
}

/** PATCH /subastas/{id}/adjudicar — cierra la subasta y crea el envío en la empresa ganadora. */
export function adjudicarSubasta(id: string, request: AdjudicarRequest): Promise<Subasta> {
  return api<Subasta>(`/subastas/${id}/adjudicar`, { method: 'PATCH', body: request })
}
