// Espejo de los DTOs de quickgo.Application/Features/Vehiculo y Features/Asignacion
// (los enums viajan como texto).

export type EstadoVehiculo = 'Disponible' | 'EnServicio' | 'Mantenimiento' | 'Baja'
export type PropiedadVehiculo = 'Propio' | 'Externo'
export type TipoDocumento = 'Seguro' | 'Revision'

/** VehiculoResponseDTO */
export interface Vehiculo {
  id: string
  tipoVehiculoId: string
  tipoVehiculo: string
  placa: string
  vin: string | null
  propiedad: PropiedadVehiculo
  estado: EstadoVehiculo
  /** Tiene un documento Seguro con vencimiento ≥ hoy. */
  seguroVigente: boolean
}

/** VehiculoFiltroQuery (GET /vehiculos) */
export interface VehiculoFiltro {
  estado?: EstadoVehiculo
  tipoVehiculoId?: string
  incluirBaja?: boolean
}

/** CreateVehiculoRequestDTO (POST /vehiculos) */
export interface CrearVehiculoRequest {
  tipoVehiculoId: string
  placa: string
  vin: string | null
  propiedad: PropiedadVehiculo
}

/** ActualizarVehiculoRequestDTO (PUT /vehiculos/{id}). Estado no puede ser Baja. */
export interface ActualizarVehiculoRequest {
  estado: Exclude<EstadoVehiculo, 'Baja'>
  /** null = no cambiar. */
  vin: string | null
  /** null = no cambiar. */
  placa: string | null
}

/** DocumentoResponseDTO (GET /vehiculos/{id}/documentos) */
export interface DocumentoVehiculo {
  id: string
  vehiculoId: string
  tipo: TipoDocumento
  numero: string
  /** DateOnly: "2027-06-15" */
  fechaVencimiento: string
  vencido: boolean
}

/** CrearDocumentoRequestDTO (POST /vehiculos/{id}/documentos) */
export interface CrearDocumentoRequest {
  tipo: TipoDocumento
  numero: string
  /** DateOnly: "2027-06-15" */
  fechaVencimiento: string
}

/** DocumentoPorVencerResponseDTO (GET /documentos/por-vencer) */
export interface DocumentoPorVencer {
  documentoId: string
  vehiculoId: string
  placa: string
  tipo: TipoDocumento
  numero: string
  fechaVencimiento: string
  diasRestantes: number
  vencido: boolean
}

/** AsignacionResponseDTO (GET /vehiculos/{id}/asignaciones) */
export interface Asignacion {
  id: string
  vehiculoId: string
  placa: string
  conductorId: string
  nombreConductor: string
  fechaInicio: string
  fechaFin: string | null
  vigente: boolean
}

/** CrearAsignacionRequestDTO (POST /asignaciones) */
export interface CrearAsignacionRequest {
  vehiculoId: string
  conductorId: string
}
