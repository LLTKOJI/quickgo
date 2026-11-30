import { useQuery } from '@tanstack/react-query'
import { obtenerMiEmpresa } from './mi-empresa.api'

export const miEmpresaKey = ['empresas', 'mia'] as const

export function useMiEmpresa() {
  return useQuery({
    queryKey: miEmpresaKey,
    queryFn: obtenerMiEmpresa,
    staleTime: 5 * 60_000,
  })
}
