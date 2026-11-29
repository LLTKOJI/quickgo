import { api, query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import {
  normalizarPlaca,
  type CrearVehiculoFormValues,
  type DocumentoFormValues,
  type EditarVehiculoFormValues,
} from '../schema/vehiculo.schema'
import type {
  ActualizarVehiculoRequest,
  Asignacion,
  CrearAsignacionRequest,
  CrearDocumentoRequest,
  CrearVehiculoRequest,
  DocumentoPorVencer,
  DocumentoVehiculo,
  Vehiculo,
  VehiculoFiltro,
} from '../types'

// Capa de datos del módulo: un método por endpoint de VehiculoController,
// AsignacionesController y DocumentosController. Los componentes nunca llaman a fetch.

/**
 * Mensaje exacto que devolvió .NET. VehiculoController responde a veces con texto plano
 * (Conflict("La placa ya está registrada…")) y NotFound() sin detalle: http.ts ya lee el texto;
 * aquí traducimos los 404/403 genéricos.
 */
export function extraerMensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404 && /^not found$/i.test(error.message)) return 'No encontramos el vehículo o el registro.'
    if (error.status === 403) return 'Tu rol no tiene permiso para esta acción.'
    return error.message
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

// ---------- Vehículos ----------

/** GET /vehiculos — Admin, Despachador, Conductor. Sin incluirBaja, oculta los de baja. */
export function listarVehiculos(filtro: VehiculoFiltro = {}): Promise<Vehiculo[]> {
  return api<Vehiculo[]>(`/vehiculos${query({ ...filtro, incluirBaja: filtro.incluirBaja ? 'true' : undefined })}`)
}

/** GET /vehiculos/{id} */
export function obtenerVehiculo(id: string): Promise<Vehiculo> {
  return api<Vehiculo>(`/vehiculos/${id}`)
}

/** POST /vehiculos — Admin, Despachador. 409 si la placa ya existe en la empresa. */
export function crearVehiculo(request: CrearVehiculoRequest): Promise<Vehiculo> {
  return api<Vehiculo>('/vehiculos', { method: 'POST', body: request })
}

/** PUT /vehiculos/{id} — Admin, Despachador. No acepta estado Baja. */
export function actualizarVehiculo(id: string, request: ActualizarVehiculoRequest): Promise<Vehiculo> {
  return api<Vehiculo>(`/vehiculos/${id}`, { method: 'PUT', body: request })
}

/** PATCH /vehiculos/{id}/baja — solo Admin. 409 si tiene envíos asignados o en curso (204). */
export function darDeBajaVehiculo(id: string): Promise<void> {
  return api<void>(`/vehiculos/${id}/baja`, { method: 'PATCH' })
}

// ---------- Documentos ----------

/** GET /vehiculos/{id}/documentos — Admin, Despachador. */
export function listarDocumentos(vehiculoId: string): Promise<DocumentoVehiculo[]> {
  return api<DocumentoVehiculo[]>(`/vehiculos/${vehiculoId}/documentos`)
}

/** POST /vehiculos/{id}/documentos — solo Admin. */
export function crearDocumento(vehiculoId: string, request: CrearDocumentoRequest): Promise<DocumentoVehiculo> {
  return api<DocumentoVehiculo>(`/vehiculos/${vehiculoId}/documentos`, { method: 'POST', body: request })
}

/** GET /documentos/por-vencer?dias= — Admin, Despachador. */
export function listarDocumentosPorVencer(dias = 30): Promise<DocumentoPorVencer[]> {
  return api<DocumentoPorVencer[]>(`/documentos/por-vencer${query({ dias })}`)
}

// ---------- Asignaciones vehículo–conductor ----------

/** GET /vehiculos/{id}/asignaciones — el conductor solo ve las suyas. */
export function listarAsignaciones(vehiculoId: string): Promise<Asignacion[]> {
  return api<Asignacion[]>(`/vehiculos/${vehiculoId}/asignaciones`)
}

/** POST /asignaciones — Admin, Despachador. Si el vehículo ya tenía conductor, el backend cierra esa asignación. */
export function crearAsignacion(request: CrearAsignacionRequest): Promise<Asignacion> {
  return api<Asignacion>('/asignaciones', { method: 'POST', body: request })
}

/** PATCH /asignaciones/{id}/finalizar (204). */
export function finalizarAsignacion(id: string): Promise<void> {
  return api<void>(`/asignaciones/${id}/finalizar`, { method: 'PATCH' })
}

// ---------- Formularios (texto) → DTOs ----------

const orNull = (value: string) => (value.trim() ? value.trim() : null)

export function toCrearVehiculoRequest(values: CrearVehiculoFormValues): CrearVehiculoRequest {
  return {
    tipoVehiculoId: values.tipoVehiculoId,
    placa: normalizarPlaca(values.placa),
    vin: orNull(values.vin),
    propiedad: values.propiedad,
  }
}

/** Solo manda placa/VIN si cambiaron: el backend interpreta null como "no cambiar". */
export function toActualizarVehiculoRequest(
  values: EditarVehiculoFormValues,
  actual: Pick<Vehiculo, 'placa' | 'vin'>,
): ActualizarVehiculoRequest {
  const placa = normalizarPlaca(values.placa)
  const vin = values.vin.trim()
  return {
    estado: values.estado,
    placa: placa === actual.placa ? null : placa,
    vin: vin === (actual.vin ?? '') ? null : vin,
  }
}

export function toCrearDocumentoRequest(values: DocumentoFormValues): CrearDocumentoRequest {
  return { tipo: values.tipo, numero: values.numero.trim(), fechaVencimiento: values.fechaVencimiento }
}
