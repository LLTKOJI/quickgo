import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import type { TipoEmpresa } from '@/features/login/types'
import { hasRole, type Rol } from '@/lib/roles'
import { getSession } from '@/lib/session'

export function RequireSession({ children }: { children: ReactNode }) {
  return getSession() ? children : <Navigate to="/login" replace />
}

export function GuestOnly({ children }: { children: ReactNode }) {
  return getSession() ? <Navigate to="/panel" replace /> : children
}


export function RequireRole({
  roles,
  tipoEmpresa,
  children,
}: {
  roles: readonly Rol[]
  tipoEmpresa?: TipoEmpresa
  children: ReactNode
}) {
  const session = getSession()
  if (!session) return <Navigate to="/login" replace />
  const permitido = hasRole(session.rol, roles) && (!tipoEmpresa || session.tipoEmpresa === tipoEmpresa)
  return permitido ? children : <Navigate to="/panel" replace />
}
