export interface SeguimientoItem {
  id: string;
  estado: string;
  descripcion: string;
  fecha: string;
  ubicacion?: string;
}
export type EstadoEnvio = 'Pendiente' | 'Asignado' | 'EnCurso' | 'Completado' | 'Cancelado'
export type TipoServicio = 'Carga' | 'Grua' | 'Maquinaria'

export interface EnvioFiltro {
  estado?: EstadoEnvio
  desde?: string
  hasta?: string
}

export interface Envio {
  id: string
  clienteId: string
  clienteNombre: string
  subastaId: string | null
  origenDireccionId: string
  destinoDireccionId: string
  vehiculoId: string | null
  conductorId: string | null
  tipoServicio: TipoServicio | null
  estado: EstadoEnvio
  pesoKg: number | null
  volumenM3: number | null
  fechaProgramada: string
  tarifa: number
  costoExterno: number
  margen: number
}

export interface DireccionResumen {
  id: string
  texto: string
  lat: number
  lng: number
}

export interface EnvioDetalle extends Envio {
  origen: DireccionResumen
  destino: DireccionResumen
  vehiculoPlaca: string | null
  conductorNombre: string | null
}

export interface CrearEnvioRequest {
  clienteId: string
  origenDireccionId: string
  destinoDireccionId: string
  tipoServicio: TipoServicio
  fechaProgramada: string
  pesoKg: number
  volumenM3: number | null
  tarifa: number
}

export interface ClienteEnvio {
  id: string
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
}

export interface SeguimientoEnvio {
  id: string
  envioId: string
  lat: number | null
  lng: number | null
  estado: string
  momento: string
}
