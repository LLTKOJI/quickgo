import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActualizarVehiculoRequest, CrearDocumentoRequest, CrearVehiculoRequest, VehiculoFiltro } from '../types'
import {
  actualizarVehiculo,
  crearAsignacion,
  crearDocumento,
  crearVehiculo,
  darDeBajaVehiculo,
  finalizarAsignacion,
  listarAsignaciones,
  listarDocumentos,
  listarDocumentosPorVencer,
  listarVehiculos,
  obtenerVehiculo,
} from './vehiculos.api'

// Tipos de vehículo y conductores activos ya tienen consulta en el módulo de subastas
// (mismas claves de caché); se reutilizan desde ahí hasta que existan sus propios módulos.
export { useConductoresActivos, useTiposVehiculo } from '@/features/subastas/api/subastas.queries'

export const vehiculosKeys = {
  all: ['vehiculos'] as const,
  lista: (filtro: VehiculoFiltro = {}) => ['vehiculos', 'lista', filtro] as const,
  detalle: (id: string) => ['vehiculos', 'detalle', id] as const,
  documentos: (id: string) => ['vehiculos', 'documentos', id] as const,
  asignaciones: (id: string) => ['vehiculos', 'asignaciones', id] as const,
  documentosPorVencer: (dias: number) => ['documentos', 'por-vencer', dias] as const,
}

// ---------- Consultas ----------

/** Lista de la empresa. El panel la usa sin filtros (useVehiculos(gestiona)). */
export function useVehiculos(enabled = true, filtro: VehiculoFiltro = {}) {
  return useQuery({ queryKey: vehiculosKeys.lista(filtro), queryFn: () => listarVehiculos(filtro), enabled })
}

export function useVehiculo(id: string) {
  return useQuery({ queryKey: vehiculosKeys.detalle(id), queryFn: () => obtenerVehiculo(id) })
}

export function useDocumentos(vehiculoId: string, enabled = true) {
  return useQuery({
    queryKey: vehiculosKeys.documentos(vehiculoId),
    queryFn: () => listarDocumentos(vehiculoId),
    enabled,
  })
}

export function useAsignaciones(vehiculoId: string) {
  return useQuery({ queryKey: vehiculosKeys.asignaciones(vehiculoId), queryFn: () => listarAsignaciones(vehiculoId) })
}

export function useDocumentosPorVencer(dias = 30, enabled = true) {
  return useQuery({
    queryKey: vehiculosKeys.documentosPorVencer(dias),
    queryFn: () => listarDocumentosPorVencer(dias),
    enabled,
  })
}

// ---------- Mutaciones ----------
// Tras escribir invalidamos vehículos y documentos por vencer: lista, detalle y panel quedan al día.

function useInvalidarVehiculos() {
  const client = useQueryClient()
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: vehiculosKeys.all }),
      client.invalidateQueries({ queryKey: ['documentos'] }),
    ])
}

export function useCrearVehiculo() {
  const invalidar = useInvalidarVehiculos()
  return useMutation({ mutationFn: (request: CrearVehiculoRequest) => crearVehiculo(request), onSuccess: invalidar })
}

export function useActualizarVehiculo(id: string) {
  const invalidar = useInvalidarVehiculos()
  return useMutation({
    mutationFn: (request: ActualizarVehiculoRequest) => actualizarVehiculo(id, request),
    onSuccess: invalidar,
  })
}

export function useDarDeBaja(id: string) {
  const invalidar = useInvalidarVehiculos()
  return useMutation({ mutationFn: () => darDeBajaVehiculo(id), onSuccess: invalidar })
}

export function useCrearDocumento(vehiculoId: string) {
  const invalidar = useInvalidarVehiculos()
  return useMutation({
    mutationFn: (request: CrearDocumentoRequest) => crearDocumento(vehiculoId, request),
    onSuccess: invalidar,
  })
}

export function useAsignarConductor(vehiculoId: string) {
  const invalidar = useInvalidarVehiculos()
  return useMutation({
    mutationFn: (conductorId: string) => crearAsignacion({ vehiculoId, conductorId }),
    onSuccess: invalidar,
  })
}

export function useFinalizarAsignacion() {
  const invalidar = useInvalidarVehiculos()
  return useMutation({ mutationFn: (asignacionId: string) => finalizarAsignacion(asignacionId), onSuccess: invalidar })
}
