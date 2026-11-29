import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DireccionOpcion } from '@/features/subastas/types'
import { api, query } from '@/lib/api'

export type Direccion = DireccionOpcion
export type DireccionRequest = Omit<Direccion, 'id' | 'ciudadNombre'>

// Comparte la lista completa con el formulario de subastas.
const direccionesKey = ['direcciones'] as const

export function useDirecciones(clienteId = '') {
  return useQuery({
    queryKey: clienteId ? [...direccionesKey, { clienteId }] : direccionesKey,
    queryFn: ({ signal }) => api<Direccion[]>(`/direcciones${query({ clienteId })}`, { signal }),
  })
}

export function useGuardarDireccion(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: DireccionRequest) =>
      id
        ? api<Direccion>(`/direcciones/${id}`, { method: 'PUT', body })
        : api<Direccion>('/direcciones', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: direccionesKey }),
  })
}
