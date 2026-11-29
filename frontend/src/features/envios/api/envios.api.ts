import { api, query } from '@/lib/api'
import type { DireccionOpcion } from '@/features/subastas/types'
import type {
  ClienteEnvio,
  CrearEnvioRequest,
  Envio,
  EnvioDetalle,
  EnvioFiltro,
  EstadoEnvio,
  SeguimientoEnvio,
} from '../types'

export function listarEnvios(filtro: EnvioFiltro = {}): Promise<Envio[]> {
  return api<Envio[]>(`/envios${query({ ...filtro })}`)
}

export function obtenerEnvio(id: string): Promise<EnvioDetalle> {
  return api<EnvioDetalle>(`/envios/${id}`)
}

export function crearEnvio(request: CrearEnvioRequest): Promise<Envio> {
  return api<Envio>('/envios', { method: 'POST', body: request })
}

export function cambiarEstadoEnvio(id: string, estado: EstadoEnvio): Promise<Envio> {
  return api<Envio>(`/envios/${id}/estado`, { method: 'PATCH', body: { estado } })
}

export function listarSeguimientoEnvio(id: string): Promise<SeguimientoEnvio[]> {
  return api<SeguimientoEnvio[]>(`/envios/${id}/seguimiento`)
}

export function listarClientesEnvio(): Promise<ClienteEnvio[]> {
  return api<ClienteEnvio[]>('/clientes')
}

export function listarDireccionesEnvio(clienteId: string): Promise<DireccionOpcion[]> {
  return api<DireccionOpcion[]>(`/direcciones${query({ clienteId })}`)
}
