export type EstadoConductor = 'Activo' | 'Inactivo'
export type TipoConductor = 'Interno' | 'Externo'

/** ConductorResponse */
export interface Conductor {
  id: string
  nombreCompleto: string
  telefono: string | null
  email: string | null
  tipoConductor: TipoConductor
  licencia: string
  venceLicencia: string
  estado: EstadoConductor
  tieneAcceso: boolean
}

/** ConductorFiltroQuery */
export interface ConductorFiltro {
  estado?: EstadoConductor
  tipoConductor?: TipoConductor
}

/** CrearConductorRequest */
export interface CrearConductorRequest {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string | null
  email: string | null
  password: string | null
  tipoConductor: TipoConductor
  licencia: string
  venceLicencia: string
}

/** LicenciaPorVencerResponse */
export interface LicenciaPorVencer {
  conductorId: string
  nombreCompleto: string
  licencia: string
  venceLicencia: string
  diasRestantes: number
  vencida: boolean
}

/** AsignacionResponseDTO */
export interface AsignacionConductor {
  id: string
  vehiculoId: string
  placa: string
  conductorId: string
  nombreConductor: string
  fechaInicio: string
  fechaFin: string | null
  vigente: boolean
}
