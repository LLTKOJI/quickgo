import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import type { EnvioFiltro, EstadoEnvio, CrearEnvioRequest } from '../types'
import {
  cambiarEstadoEnvio,
  crearEnvio,
  listarClientesEnvio,
  listarDireccionesEnvio,
  listarEnvios,
  listarSeguimientoEnvio,
  obtenerEnvio,
} from './envios.api'

export const enviosKeys = {
  all: ['envios'] as const,
  lista: (filtro: EnvioFiltro = {}) => ['envios', 'lista', filtro] as const,
  detalle: (id: string) => ['envios', 'detalle', id] as const,
  seguimiento: (id: string) => ['envios', 'seguimiento', id] as const,
  clientes: ['envios', 'clientes'] as const,
  direcciones: (clienteId: string) => ['envios', 'direcciones', clienteId] as const,
}

export function useEnvios(filtro: EnvioFiltro = {}, enabled = true) {
  return useQuery({ queryKey: enviosKeys.lista(filtro), queryFn: () => listarEnvios(filtro), enabled })
}

export function useEnvio(id: string) {
  return useQuery({
    queryKey: enviosKeys.detalle(id),
    queryFn: () => obtenerEnvio(id),
    enabled: Boolean(id),
  })
}

/** La lista del backend no trae ruta ni unidad: se piden los detalles de las filas visibles. */
export function useEnviosDetalle(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({ queryKey: enviosKeys.detalle(id), queryFn: () => obtenerEnvio(id) })),
  })
}

export function useSeguimientoEnvio(id: string, enabled = true) {
  return useQuery({
    queryKey: enviosKeys.seguimiento(id),
    queryFn: () => listarSeguimientoEnvio(id),
    enabled: Boolean(id) && enabled,
  })
}

export function useClientesEnvio() {
  return useQuery({ queryKey: enviosKeys.clientes, queryFn: listarClientesEnvio })
}

export function useDireccionesEnvio(clienteId: string) {
  return useQuery({
    queryKey: enviosKeys.direcciones(clienteId),
    queryFn: () => listarDireccionesEnvio(clienteId),
    enabled: Boolean(clienteId),
  })
}

export function useCrearEnvio() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (request: CrearEnvioRequest) => crearEnvio(request),
    onSuccess: () => client.invalidateQueries({ queryKey: enviosKeys.all }),
  })
}

export function useCambiarEstadoEnvio(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (estado: EstadoEnvio) => cambiarEstadoEnvio(id, estado),
    onSuccess: () => client.invalidateQueries({ queryKey: enviosKeys.all }),
  })
}
