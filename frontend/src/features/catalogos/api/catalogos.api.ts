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

export function listarPaises(): Promise<PaisCatalogo[]> {
  return api<PaisCatalogo[]>('/catalogos/paises')
}

export function listarDepartamentos(paisId: string): Promise<DepartamentoCatalogo[]> {
  return api<DepartamentoCatalogo[]>(`/catalogos/departamentos${query({ paisId })}`)
}

export function listarCiudades(departamentoId: string): Promise<CiudadCatalogo[]> {
  return api<CiudadCatalogo[]>(`/catalogos/ciudades${query({ departamentoId })}`)
}

const GEOGRAFIA_DEMO: ResumenGeografia = {
  paises: [{ id: 'pais-honduras', nombre: 'Honduras', codigoIso: 'HN' }],
  totalDepartamentos: 18,
  totalCiudades: 298,
}

export async function obtenerResumenGeografia(): Promise<ResumenGeografia> {
  if (MOCKS_ENABLED) return GEOGRAFIA_DEMO

  const paises = await listarPaises()
  const departamentosPorPais = await Promise.all(paises.map((pais) => listarDepartamentos(pais.id)))
  const departamentos = departamentosPorPais.flat()
  const ciudadesPorDepartamento = await Promise.all(
    departamentos.map((departamento) => listarCiudades(departamento.id)),
  )

  return {
    paises,
    totalDepartamentos: departamentos.length,
    totalCiudades: ciudadesPorDepartamento.reduce((total, ciudades) => total + ciudades.length, 0),
  }
}
