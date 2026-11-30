import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { conductoresKey } from '@/features/conductores/api/conductores.api'
import type { ActualizarUsuarioRequest, CrearUsuarioRequest } from '../types'
import { actualizarUsuario, crearUsuario, desactivarUsuario, listarRoles, listarUsuarios, usuariosKey } from './usuarios.api'

export const usuariosKeys = {
  all: usuariosKey,
  lista: ['usuarios', 'lista'] as const,
  roles: ['catalogos', 'roles'] as const,
}

export function useUsuarios() {
  return useQuery({ queryKey: usuariosKeys.lista, queryFn: listarUsuarios })
}

export function useRoles() {
  return useQuery({ queryKey: usuariosKeys.roles, queryFn: listarRoles })
}

function useInvalidarUsuarios() {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: usuariosKeys.all }),
    client.invalidateQueries({ queryKey: conductoresKey }),
  ])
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
