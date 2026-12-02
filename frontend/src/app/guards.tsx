import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { usePermisos, type Permiso } from '@/lib/permisos'

export function RequireSession({ children }: { children: ReactNode }) {
  return usePermisos().can('panel.ver') ? children : <Navigate to="/login" replace />
}

export function GuestOnly({ children }: { children: ReactNode }) {
  return usePermisos().can('panel.ver') ? <Navigate to="/panel" replace /> : children
}


export function RequirePermission({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
  const { session, can } = usePermisos()
  if (!session) return <Navigate to="/login" replace />
  return can(permiso) ? children : <Navigate to="/panel" replace />
}
