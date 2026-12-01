import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import type { TipoEmpresa } from '@/features/login/types'
import { extraerMensajeError } from '../api/usuarios.api'
import { useRoles } from '../api/usuarios.queries'
import type { Usuario } from '../types'
import { rolesCompatibles, rolesParaCrearUsuario } from './rolesCompatibles'
import { UsuarioFormDialog } from './UsuarioFormDialog'

interface UsuarioFormProps {
  usuario?: Usuario
  tipoEmpresa?: TipoEmpresa
  onCancel: () => void
  onSaved: (message: string) => void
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
  const disponibles = usuario
    ? rolesCompatibles(roles.data, tipoEmpresa)
    : rolesParaCrearUsuario(roles.data, tipoEmpresa)
  return <UsuarioFormDialog usuario={usuario ?? null} roles={disponibles} onClose={onCancel} onSaved={onSaved} />
}
