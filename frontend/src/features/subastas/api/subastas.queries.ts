import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AdjudicarRequest, CrearPujaRequest, CrearSubastaRequest, EstadoSubasta } from '../types'
import { listarConductoresActivos, listarDirecciones, listarMonedas, listarTiposVehiculo } from './catalogos.api'
import {
  adjudicarSubasta,
  cancelarSubasta,
  crearSubasta,
  listarMisSubastas,
  listarPujas,
  listarSubastasAbiertas,
  obtenerMejorOferta,
  obtenerSubasta,
  pujar,
  retirarMiPuja,
} from './subastas.api'

export const subastasKeys = {
  all: ['subastas'] as const,
  abiertas: ['subastas', 'abiertas'] as const,
  mias: (estado?: EstadoSubasta) => ['subastas', 'mias', estado ?? 'todas'] as const,
  detalle: (id: string) => ['subastas', 'detalle', id] as const,
  pujas: (id: string) => ['subastas', 'pujas', id] as const,
  mejorOferta: (id: string) => ['subastas', 'mejor-oferta', id] as const,
}

export const catalogosKeys = {
  tiposVehiculo: ['catalogos', 'tipos-vehiculo'] as const,
  monedas: ['catalogos', 'monedas'] as const,
  direcciones: ['direcciones'] as const,
  conductoresActivos: ['conductores', 'activos'] as const,
}

// La subasta cambia sola (pujas nuevas, cierre automático): refrescamos cada 30 s.
const EN_VIVO = 30_000
const CATALOGO = 10 * 60_000

// ---------- Consultas ----------

export function useSubastasAbiertas(enabled = true) {
  return useQuery({
    queryKey: subastasKeys.abiertas,
    queryFn: () => listarSubastasAbiertas(),
    enabled,
    refetchInterval: EN_VIVO,
  })
}

export function useMisSubastas(estado?: EstadoSubasta, enabled = true) {
  return useQuery({ queryKey: subastasKeys.mias(estado), queryFn: () => listarMisSubastas(estado), enabled })
}

export function useSubasta(id: string) {
  return useQuery({ queryKey: subastasKeys.detalle(id), queryFn: () => obtenerSubasta(id), refetchInterval: EN_VIVO })
}

export function usePujas(id: string) {
  return useQuery({ queryKey: subastasKeys.pujas(id), queryFn: () => listarPujas(id), refetchInterval: EN_VIVO })
}

export function useMejorOferta(id: string) {
  return useQuery({
    queryKey: subastasKeys.mejorOferta(id),
    queryFn: () => obtenerMejorOferta(id),
    refetchInterval: EN_VIVO,
  })
}

export function useTiposVehiculo() {
  return useQuery({ queryKey: catalogosKeys.tiposVehiculo, queryFn: listarTiposVehiculo, staleTime: CATALOGO })
}

export function useMonedas() {
  return useQuery({ queryKey: catalogosKeys.monedas, queryFn: listarMonedas, staleTime: CATALOGO })
}

export function useDirecciones() {
  return useQuery({ queryKey: catalogosKeys.direcciones, queryFn: listarDirecciones })
}

export function useConductoresActivos() {
  return useQuery({ queryKey: catalogosKeys.conductoresActivos, queryFn: listarConductoresActivos })
}

// ---------- Mutaciones ----------
// Tras escribir, invalidamos todo lo de subastas: así listas, detalle y panel quedan al día.

export function useCrearSubasta() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (request: CrearSubastaRequest) => crearSubasta(request),
    onSuccess: () => client.invalidateQueries({ queryKey: subastasKeys.all }),
  })
}

export function useCancelarSubasta(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => cancelarSubasta(id),
    onSuccess: () => client.invalidateQueries({ queryKey: subastasKeys.all }),
  })
}

export function useAdjudicarSubasta(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (request: AdjudicarRequest) => adjudicarSubasta(id, request),
    onSuccess: () => client.invalidateQueries({ queryKey: subastasKeys.all }),
  })
}

export function usePujar(subastaId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (request: CrearPujaRequest) => pujar(subastaId, request),
    onSuccess: () => client.invalidateQueries({ queryKey: subastasKeys.all }),
  })
}

export function useRetirarPuja(subastaId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => retirarMiPuja(subastaId),
    onSuccess: () => client.invalidateQueries({ queryKey: subastasKeys.all }),
  })
}
