import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { conductoresKey } from '@/features/conductores/api/conductores.api'
import { ROL_LABEL } from '@/lib/roles'
import { getSession } from '@/lib/session'
import { desactivarUsuario, listarUsuarios, usuariosKey, type Usuario } from '../api/usuarios.api'
import { UsuarioForm } from './UsuarioForm'

export function UsuariosPage() {
  const session = getSession()
  const client = useQueryClient()
  const usuarios = useQuery({ queryKey: usuariosKey, queryFn: listarUsuarios })
  const [editor, setEditor] = useState<Usuario | 'nuevo' | null>(null)
  const [seleccion, setSeleccion] = useState<Usuario | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const desactivar = useMutation({
    mutationFn: desactivarUsuario,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: usuariosKey }),
        client.invalidateQueries({ queryKey: conductoresKey }),
      ])
      setSeleccion(null)
      setMensaje('Usuario desactivado.')
    },
  })

  function abrirEditor(usuario: Usuario | 'nuevo') {
    setMensaje(null)
    setEditor(usuario)
  }

  return (
    <>
      <PageHeader
        eyebrow="Flota y equipo"
        title="Usuarios"
        description="Administra los usuarios y los roles de tu empresa."
        actions={<Button disabled={!!editor} onClick={() => abrirEditor('nuevo')}><Plus aria-hidden className="size-5" /> Agregar usuario</Button>}
      />
      {mensaje && <Alert tone="success">{mensaje}</Alert>}
      {editor && (
        <UsuarioForm
          usuario={editor === 'nuevo' ? undefined : editor}
          tipoEmpresa={session?.tipoEmpresa}
          onCancel={() => setEditor(null)}
          onSaved={(message) => { setEditor(null); setMensaje(message) }}
        />
      )}

      <Card>
        {usuarios.isPending ? (
          <div role="status" className="p-6"><span className="sr-only">Cargando usuarios…</span><Skeleton className="h-16 w-full" /></div>
        ) : usuarios.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar los usuarios">{usuarios.error.message}</Alert>
            <Button variant="secondary" onClick={() => void usuarios.refetch()}>Reintentar</Button>
          </div>
        ) : usuarios.data.length === 0 ? (
          <p className="p-8 text-center text-asfalto-3">Aún no hay usuarios registrados.</p>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Usuario</TableHeaderCell>
              <TableHeaderCell>Rol</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableHead>
            <TableBody>
              {usuarios.data.map((usuario) => (
                <TableRow key={usuario.id}>
                  <TableCell>
                    <p className="font-medium text-asfalto">{usuario.nombreCompleto}</p>
                    <p className="text-label text-asfalto-3">{usuario.email}</p>
                  </TableCell>
                  <TableCell>{ROL_LABEL[usuario.rol] ?? usuario.rol}</TableCell>
                  <TableCell><StatusChip tone={usuario.activo ? 'entregado' : 'neutro'} label={usuario.activo ? 'Activo' : 'Inactivo'} /></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" disabled={!!editor} aria-label={`Editar a ${usuario.nombreCompleto}`} onClick={() => abrirEditor(usuario)}>Editar</Button>
                      {usuario.activo && (
                        <Button
                          variant="danger"
                          disabled={!!editor}
                          aria-label={`Desactivar a ${usuario.nombreCompleto}`}
                          onClick={() => { desactivar.reset(); setMensaje(null); setSeleccion(usuario) }}
                        >
                          Desactivar
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={seleccion !== null}
        title="Desactivar usuario"
        confirmLabel="Desactivar"
        tone="danger"
        loading={desactivar.isPending}
        error={desactivar.error?.message}
        onCancel={() => setSeleccion(null)}
        onConfirm={() => { if (seleccion) desactivar.mutate(seleccion.id) }}
      >
        {seleccion?.nombreCompleto} perderá el acceso a QuickGo.
      </ConfirmDialog>
    </>
  )
}
