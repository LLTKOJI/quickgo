export type {
  ActualizarConductorRequest, Conductor, ConductorFiltro, CrearConductorRequest, EstadoConductor, TipoConductor,
} from '../api/conductores.api'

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
