
export type EstadoSubasta = 'Abierta' | 'Adjudicada' | 'Cancelada' | 'Vencida'
export type EstadoPuja = 'Activa' | 'Retirada' | 'Ganadora' | 'Perdedora'


export interface Subasta {
  id: string
  tipoVehiculoId: string
  tipoVehiculo: string
  origenDireccionId: string
  destinoDireccionId: string
  descripcion: string | null
  pesoKg: number
  volumenM3: number | null
  precioMaximo: number
  monedaCodigo: string
  fechaCierre: string
  estado: EstadoSubasta
  totalPujas: number
  envioId: string | null
}

export interface SubastaAbierta {
  id: string
  tipoVehiculoId: string
  tipoVehiculo: string
  origenCiudad: string
  destinoCiudad: string
  descripcion: string | null
  pesoKg: number
  volumenM3: number | null
  precioMaximo: number
  monedaCodigo: string
  fechaCierre: string

  mejorOferta: number | null

  yaPuje: boolean
  estadoMiPuja?: EstadoPuja | null
}


export interface CrearSubastaRequest {
  tipoVehiculoId: string
  origenDireccionId: string
  destinoDireccionId: string
  descripcion: string | null
  pesoKg: number
  volumenM3: number | null
  precioMaximo: number
  monedaCodigo: string
  fechaCierre: string
}


export interface CrearPujaRequest {
  conductorId: string
  monto: number
  mensaje: string | null
}


export interface PujaResponse {
  id: string
  subastaId: string
  conductorId: string
  monto: number
  mensaje: string | null
  estado: EstadoPuja
}


export interface PujaDetalle {
  id: string
  subastaId: string
  empresaId: string
  empresaNombre: string
  conductorId: string
  conductorNombre: string
  monto: number
  mensaje: string | null
  estado: EstadoPuja
}


export interface MejorOferta {
  subastaId: string
  monto: number | null
  monedaCodigo: string

  esMia: boolean
}


export interface AdjudicarRequest {
  pujaId: string
}



export interface TipoVehiculoOpcion {
  id: string
  nombre: string
  capacidadKg: number
  largoM: number
  anchoM: number
  altoM: number
  volumenMaxM3: number
}


export interface MonedaOpcion {
  codigo: string
  nombre: string
  simbolo: string | null
}


export interface DireccionOpcion {
  id: string
  clienteId: string | null
  ciudadId: string
  ciudadNombre: string
  callePrincipal: string
  numeroExterior: string | null
  coloniaSector: string | null
  referencia: string | null
  lat: number
  lng: number
}


export interface ConductorOpcion {
  id: string
  nombreCompleto: string
  telefono: string | null
  email: string | null
  tipoConductor: 'Interno' | 'Externo'
  licencia: string
  venceLicencia: string
  estado: 'Activo' | 'Inactivo'
  tieneAcceso: boolean
}
