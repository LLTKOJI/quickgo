import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DireccionRequest } from '../types'
import {
  actualizarDireccion,
  crearDireccion,
  listarCiudades,
  listarDepartamentos,
  listarDirecciones,
  listarPaises,
} from './direcciones.api'

export const direccionesKeys = {
  all: ['direcciones'] as const,
  lista: ['direcciones'] as const,
  paises: ['catalogos', 'paises'] as const,
  departamentos: (paisId: string) => ['catalogos', 'departamentos', paisId] as const,
  ciudades: (departamentoId: string) => ['catalogos', 'ciudades', departamentoId] as const,
}

export function useDirecciones() {
  return useQuery({ queryKey: direccionesKeys.lista, queryFn: listarDirecciones })
}

export function usePaises() {
  return useQuery({ queryKey: direccionesKeys.paises, queryFn: listarPaises, staleTime: 10 * 60_000 })
}

export function useDepartamentos(paisId: string) {
  return useQuery({
    queryKey: direccionesKeys.departamentos(paisId),
    queryFn: () => listarDepartamentos(paisId),
    enabled: Boolean(paisId),
    staleTime: 10 * 60_000,
  })
}

export function useCiudades(departamentoId: string) {
  return useQuery({
    queryKey: direccionesKeys.ciudades(departamentoId),
    queryFn: () => listarCiudades(departamentoId),
    enabled: Boolean(departamentoId),
    staleTime: 10 * 60_000,
  })
}

function useInvalidarDirecciones() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: direccionesKeys.all })
}

export function useCrearDireccion() {
  const invalidar = useInvalidarDirecciones()
  return useMutation({ mutationFn: crearDireccion, onSuccess: invalidar })
}

export function useActualizarDireccion() {
  const invalidar = useInvalidarDirecciones()
  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: DireccionRequest }) => actualizarDireccion(id, request),
    onSuccess: invalidar,
  })
}
