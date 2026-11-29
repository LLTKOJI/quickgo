import { api } from '@/lib/api'
import type { ConductorOpcion, DireccionOpcion, MonedaOpcion, TipoVehiculoOpcion } from '../types'


export function listarTiposVehiculo(): Promise<TipoVehiculoOpcion[]> {
  return api<TipoVehiculoOpcion[]>('/catalogos/tipos-vehiculo')
}


export function listarMonedas(): Promise<MonedaOpcion[]> {
  return api<MonedaOpcion[]>('/catalogos/monedas')
}


export function listarDirecciones(): Promise<DireccionOpcion[]> {
  return api<DireccionOpcion[]>('/direcciones')
}

export function listarConductoresActivos(): Promise<ConductorOpcion[]> {
  return api<ConductorOpcion[]>('/conductores?estado=Activo')
}
