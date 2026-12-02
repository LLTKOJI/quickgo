import { api, query } from '@/lib/api'
import type { Envio, EnvioDetalle, EnvioFiltro, EstadoEnvio } from '../types'

export function listarEnvios(filtro: EnvioFiltro = {}): Promise<Envio[]> {
  return api<Envio[]>(`/envios${query({ ...filtro })}`)
}

export function obtenerEnvio(id: string): Promise<EnvioDetalle> {
  return api<EnvioDetalle>(`/envios/${encodeURIComponent(id)}`)
}

export function cambiarEstadoEnvio(id: string, estado: EstadoEnvio): Promise<Envio> {
  return api<Envio>(`/envios/${id}/estado`, { method: 'PATCH', body: { estado } })
}

export interface PuntoSeguimiento {
  id: string
  lat: number | null
  lng: number | null
  estado: string
  momento: string
}

export function listarSeguimiento(id: string): Promise<PuntoSeguimiento[]> {
  return api<PuntoSeguimiento[]>(`/envios/${encodeURIComponent(id)}/seguimiento`)
}

export function registrarSeguimiento(id: string, lat: number, lng: number): Promise<PuntoSeguimiento> {
  return api<PuntoSeguimiento>(`/envios/${id}/seguimiento`, {
    method: 'POST',
    body: { lat, lng, estado: 'EnCurso' },
  })
}
