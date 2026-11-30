import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import type { TipoEmpresa } from '@/features/login/types'
import { extraerMensajeError } from '../api/usuarios.api'
import { useRoles } from '../api/usuarios.queries'
import type { Rol, Usuario } from '../types'
import { UsuarioFormDialog } from './UsuarioFormDialog'

interface UsuarioFormProps {
  usuario?: Usuario
  tipoEmpresa?: TipoEmpresa
  onCancel: () => void
  onSaved: (message: string) => void
}

export function rolesCompatibles(roles: Rol[], tipoEmpresa?: string) {
  return roles.filter((rol) => {
    if (rol.nombre === 'Admin') return true
    if (tipoEmpresa === 'Transportista') return rol.nombre === 'Despachador' || rol.nombre === 'Conductor'
    if (tipoEmpresa === 'Contratante') return rol.nombre === 'Contratante'
    return false
  })
}

export function UsuarioForm({ usuario, tipoEmpresa, onCancel, onSaved }: UsuarioFormProps) {
  const roles = useRoles()
  if (roles.isPending) return <p role="status">Cargando roles…</p>
  if (roles.isError) return (
    <Alert tone="error" title="No pudimos cargar los roles">
      {extraerMensajeError(roles.error)}
      <Button onClick={() => void roles.refetch()}>Reintentar</Button>
      <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
    </Alert>
  )
  return <UsuarioFormDialog usuario={usuario ?? null} roles={rolesCompatibles(roles.data, tipoEmpresa)} onClose={onCancel} onSaved={onSaved} />
}
