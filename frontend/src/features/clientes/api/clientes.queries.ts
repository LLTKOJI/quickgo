import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, query } from '@/lib/api'
import type { Cliente, ClienteRequest } from '../types'

const clientesKey = ['clientes'] as const

export function useClientes(buscar = '', enabled = true) {
  return useQuery({
    queryKey: [...clientesKey, buscar],
    queryFn: ({ signal }) => api<Cliente[]>(`/clientes${query({ buscar })}`, { signal }),
    enabled,
  })
}

export function useGuardarCliente(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ClienteRequest) =>
      id ? api<Cliente>(`/clientes/${id}`, { method: 'PUT', body }) : api<Cliente>('/clientes', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientesKey }),
  })
}
