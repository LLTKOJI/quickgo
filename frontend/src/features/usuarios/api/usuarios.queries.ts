import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActualizarUsuarioRequest, CrearUsuarioRequest } from '../types'
import { actualizarUsuario, crearUsuario, desactivarUsuario, listarRoles, listarUsuarios } from './usuarios.api'

export const usuariosKeys = {
  all: ['usuarios'] as const,
  lista: ['usuarios', 'lista'] as const,
  roles: ['usuarios', 'roles'] as const,
}

export function useUsuarios() {
  return useQuery({ queryKey: usuariosKeys.lista, queryFn: listarUsuarios })
}

export function useRoles() {
  return useQuery({ queryKey: usuariosKeys.roles, queryFn: listarRoles })
}

function useInvalidarUsuarios() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: usuariosKeys.all })
}

export function useCrearUsuario() {
  const invalidar = useInvalidarUsuarios()
  return useMutation({
    mutationFn: (request: CrearUsuarioRequest) => crearUsuario(request),
    onSuccess: invalidar,
  })
}

export function useActualizarUsuario() {
  const invalidar = useInvalidarUsuarios()
  return useMutation({
    mutationFn: ({ id, request }: { id: string; request: ActualizarUsuarioRequest }) => actualizarUsuario(id, request),
    onSuccess: invalidar,
  })
}

export function useDesactivarUsuario() {
  const invalidar = useInvalidarUsuarios()
  return useMutation({
    mutationFn: desactivarUsuario,
    onSuccess: invalidar,
  })
}
