import { useQuery } from '@tanstack/react-query'
import { listarMonedas, listarTiposVehiculo, obtenerResumenGeografia } from './catalogos.api'

export const catalogosKeys = {
  tiposVehiculo: ['catalogos', 'tipos-vehiculo'] as const,
  monedas: ['catalogos', 'monedas'] as const,
  geografia: ['catalogos', 'geografia-resumen'] as const,
}

export function useTiposVehiculo() {
  return useQuery({
    queryKey: catalogosKeys.tiposVehiculo,
    queryFn: listarTiposVehiculo,
    staleTime: 10 * 60_000,
  })
}

export function useMonedas() {
  return useQuery({
    queryKey: catalogosKeys.monedas,
    queryFn: listarMonedas,
    staleTime: 10 * 60_000,
  })
}

export function useResumenGeografia() {
  return useQuery({
    queryKey: catalogosKeys.geografia,
    queryFn: obtenerResumenGeografia,
    staleTime: 10 * 60_000,
  })
}
