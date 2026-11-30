import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ContactoRequest } from '../types'
import { actualizarContacto, crearContacto, desactivarContacto, listarContactos } from './contactos.api'

export const contactosKeys = {
  all: ['contactos'] as const,
  lista: ['contactos', 'lista'] as const,
}

export function useContactos() {
  return useQuery({ queryKey: contactosKeys.lista, queryFn: listarContactos })
}

function useInvalidarContactos() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: contactosKeys.all })
}

export function useCrearContacto() {
  const invalidar = useInvalidarContactos()
  return useMutation({
    mutationFn: crearContacto,
    onSuccess: invalidar,
  })
}

export function useActualizarContacto() {
  const invalidar = useInvalidarContactos()
  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: ContactoRequest }) => actualizarContacto(id, request),
    onSuccess: invalidar,
  })
}

export function useDesactivarContacto() {
  const invalidar = useInvalidarContactos()
  return useMutation({
    mutationFn: desactivarContacto,
    onSuccess: invalidar,
  })
}
