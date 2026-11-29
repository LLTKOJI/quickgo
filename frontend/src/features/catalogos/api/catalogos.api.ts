import { api, query } from '@/lib/api'
import { MOCKS_ENABLED } from '@/lib/http'
import type {
  CiudadCatalogo,
  DepartamentoCatalogo,
  MonedaCatalogo,
  PaisCatalogo,
  ResumenGeografia,
  TipoVehiculoCatalogo,
} from '../types'

export function listarTiposVehiculo(): Promise<TipoVehiculoCatalogo[]> {
  return api<TipoVehiculoCatalogo[]>('/catalogos/tipos-vehiculo')
}

export function listarMonedas(): Promise<MonedaCatalogo[]> {
  return api<MonedaCatalogo[]>('/catalogos/monedas')
}

const PAISES_DEMO: PaisCatalogo[] = [{ id: 'pais-honduras', nombre: 'Honduras', codigoIso: 'HN' }]

export function listarPaises(): Promise<PaisCatalogo[]> {
  if (MOCKS_ENABLED) return Promise.resolve(PAISES_DEMO)
  return api<PaisCatalogo[]>('/catalogos/paises')
}

export function listarDepartamentos(paisId: string): Promise<DepartamentoCatalogo[]> {
  return api<DepartamentoCatalogo[]>(`/catalogos/departamentos${query({ paisId })}`)
}

export function listarCiudades(departamentoId: string): Promise<CiudadCatalogo[]> {
  return api<CiudadCatalogo[]>(`/catalogos/ciudades${query({ departamentoId })}`)
}

const GEOGRAFIA_DEMO: ResumenGeografia = {
  totalDepartamentos: 18,
  totalCiudades: 298,
}

export async function obtenerResumenGeografia(paisId: string): Promise<ResumenGeografia> {
  if (MOCKS_ENABLED) {
    return paisId === PAISES_DEMO[0].id ? GEOGRAFIA_DEMO : { totalDepartamentos: 0, totalCiudades: 0 }
  }

  const departamentos = await listarDepartamentos(paisId)
  const ciudadesPorDepartamento = await Promise.all(
    departamentos.map((departamento) => listarCiudades(departamento.id)),
  )

  return {
    totalDepartamentos: departamentos.length,
    totalCiudades: ciudadesPorDepartamento.reduce((total, ciudades) => total + ciudades.length, 0),
  }
}
