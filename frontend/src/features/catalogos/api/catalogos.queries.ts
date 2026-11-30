import { useQuery } from '@tanstack/react-query'
import { api, query } from '@/lib/api'
import { obtenerResumenGeografia } from './catalogos.api'

interface Pais {
  id: string
  nombre: string
  codigoIso: string
}

interface Departamento {
  id: string
  paisId: string
  nombre: string
}

interface Ciudad {
  id: string
  departamentoId: string
  nombre: string
  codigoPostal: string | null
}

const CATALOGO = 10 * 60_000

export function usePaises() {
  return useQuery({
    queryKey: ['catalogos', 'paises'],
    queryFn: ({ signal }) => api<Pais[]>('/catalogos/paises', { signal }),
    staleTime: CATALOGO,
  })
}

export function useDepartamentos(paisId: string) {
  return useQuery({
    queryKey: ['catalogos', 'departamentos', paisId],
    queryFn: ({ signal }) => api<Departamento[]>(`/catalogos/departamentos${query({ paisId })}`, { signal }),
    enabled: Boolean(paisId),
    staleTime: CATALOGO,
  })
}

export function useCiudades(departamentoId: string) {
  return useQuery({
    queryKey: ['catalogos', 'ciudades', departamentoId],
    queryFn: ({ signal }) => api<Ciudad[]>(`/catalogos/ciudades${query({ departamentoId })}`, { signal }),
    enabled: Boolean(departamentoId),
    staleTime: CATALOGO,
  })
}

export function useResumenGeografia(paisId: string) {
  return useQuery({
    queryKey: ['catalogos', 'geografia-resumen', paisId],
    queryFn: () => obtenerResumenGeografia(paisId),
    enabled: Boolean(paisId),
    staleTime: CATALOGO,
  })
}
