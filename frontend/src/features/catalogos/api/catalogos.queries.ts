import { useQuery } from '@tanstack/react-query'
import { listarMonedas, listarPaises, listarTiposVehiculo, obtenerResumenGeografia } from './catalogos.api'

export const catalogosKeys = {
  tiposVehiculo: ['catalogos', 'tipos-vehiculo'] as const,
  monedas: ['catalogos', 'monedas'] as const,
  paises: ['catalogos', 'paises'] as const,
  geografia: (paisId: string) => ['catalogos', 'geografia-resumen', paisId] as const,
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

export function usePaises() {
  return useQuery({
    queryKey: catalogosKeys.paises,
    queryFn: listarPaises,
    staleTime: 10 * 60_000,
  })
}

export function useResumenGeografia(paisId: string) {
  return useQuery({
    queryKey: catalogosKeys.geografia(paisId),
    queryFn: () => obtenerResumenGeografia(paisId),
    enabled: Boolean(paisId),
    staleTime: 10 * 60_000,
  })
}
