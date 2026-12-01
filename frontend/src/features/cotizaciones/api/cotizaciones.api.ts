import type { EstadoEnvio } from '@/features/envios/types'
import { api, query } from '@/lib/api'

export type EstadoCotizacion = 'Vigente' | 'Aceptada' | 'Vencida'

/** Cotización de un envío tal como la devuelve el PATCH de aceptar. */
export interface Cotizacion {
  id: string
  envioId: string
  monto: number
  monedaCodigo: string
  validaHasta: string
  aceptada: boolean
  vencida: boolean
}

/** Fila del listado global GET /api/cotizaciones. */
export interface CotizacionListadoItem extends Cotizacion {
  estado: EstadoCotizacion
  clienteNombre: string
  origenTexto: string
  destinoTexto: string
  estadoEnvio: EstadoEnvio
  fechaProgramada: string
}

export interface CotizacionListadoResponse {
  items: CotizacionListadoItem[]
  total: number
  pagina: number
  tamanoPagina: number
}

export interface CotizacionFiltro {
  estado?: EstadoCotizacion
  pagina?: number
  tamanoPagina?: number
}

export const cotizacionesKeys = {
  all: ['cotizaciones'] as const,
  global: (filtro: CotizacionFiltro) => ['cotizaciones', 'global', filtro] as const,
}

export function listarCotizacionesGlobal(filtro: CotizacionFiltro = {}): Promise<CotizacionListadoResponse> {
  return api<CotizacionListadoResponse>(`/cotizaciones${query({
    estado: filtro.estado,
    pagina: filtro.pagina,
    tamanoPagina: filtro.tamanoPagina,
  })}`)
}

export function aceptarCotizacion(envioId: string, cotizacionId: string): Promise<Cotizacion> {
  return api<Cotizacion>(`/envios/${envioId}/cotizaciones/${cotizacionId}/aceptar`, { method: 'PATCH' })
}
