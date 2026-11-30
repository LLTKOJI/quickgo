import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { vehiculosKeys } from '@/features/vehiculos/api/vehiculos.queries'
import type { ConductorFiltro } from '../types'
import {
  crearConductor,
  listarAsignacionesConductor,
  listarConductores,
  listarLicenciasPorVencer,
  obtenerConductor,
} from './conductores.api'
import type { CrearConductorRequest } from '../types'

export const conductoresKeys = {
  all: ['conductores'] as const,
  lista: (filtro: ConductorFiltro = {}) => ['conductores', 'lista', filtro] as const,
  detalle: (id: string) => ['conductores', 'detalle', id] as const,
  asignaciones: (id: string) => [...vehiculosKeys.all, 'asignaciones-conductor', id] as const,
  licenciasPorVencer: (dias: number) => ['conductores', 'licencias-por-vencer', dias] as const,
}

export function useConductores(filtro: ConductorFiltro = {}) {
  return useQuery({ queryKey: conductoresKeys.lista(filtro), queryFn: () => listarConductores(filtro) })
}

export function useConductor(id: string) {
  return useQuery({ queryKey: conductoresKeys.detalle(id), queryFn: () => obtenerConductor(id) })
}

export function useAsignacionesConductor(id: string) {
  return useQuery({
    queryKey: conductoresKeys.asignaciones(id),
    queryFn: () => listarAsignacionesConductor(id),
  })
}

export function useLicenciasPorVencer(dias = 30, enabled = true) {
  return useQuery({
    queryKey: conductoresKeys.licenciasPorVencer(dias),
    queryFn: () => listarLicenciasPorVencer(dias),
    enabled,
  })
}

export function useCrearConductor() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (request: CrearConductorRequest) => crearConductor(request),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: conductoresKeys.all }),
        client.invalidateQueries({ queryKey: ['conductores', 'activos'] }),
      ])
    },
  })
}
