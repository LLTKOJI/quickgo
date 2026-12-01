import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, UserRound, Users, UserX } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { TextField } from '@/components/ui/TextField'
import { getSession } from '@/lib/session'
import { extraerMensajeError } from '../api/usuarios.api'
import { useDesactivarUsuario, useRoles, useUsuarios } from '../api/usuarios.queries'
import { ROL_LABEL } from '@/lib/roles'
import { rolesCompatibles, rolesParaCrearUsuario } from './rolesCompatibles'
import { UsuarioFormDialog } from './UsuarioFormDialog'
import type { Usuario } from '../types'

type FiltroEstado = 'Todos' | 'Activo' | 'Inactivo'

/** /usuarios — Admin; administra solo las cuentas de su empresa. */
export function UsuariosPage() {
  const session = getSession()
  const [mensaje, setMensaje] = useState<string | null>(null)
  const usuarios = useUsuarios()
  const rolesQuery = useRoles()
  const desactivar = useDesactivarUsuario()
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('Todos')
  const [busqueda, setBusqueda] = useState('')
  const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null)
  const [formAbierto, setFormAbierto] = useState(false)
  const [usuarioDesactivar, setUsuarioDesactivar] = useState<Usuario | null>(null)
  const [errorDesactivar, setErrorDesactivar] = useState<string | null>(null)

  const roles = useMemo(
    () => usuarioEditando
      ? rolesCompatibles(rolesQuery.data ?? [], session?.tipoEmpresa)
      : rolesParaCrearUsuario(rolesQuery.data ?? [], session?.tipoEmpresa),
    [rolesQuery.data, session?.tipoEmpresa, usuarioEditando],
  )
  const lista = usuarios.data ?? []
  const visibles = lista.filter((usuario) => {
    const coincideEstado = filtroEstado === 'Todos' || (usuario.activo ? 'Activo' : 'Inactivo') === filtroEstado
    const texto = `${usuario.nombreCompleto} ${usuario.email} ${usuario.telefono ?? ''} ${usuario.rol}`.toLocaleLowerCase()
    return coincideEstado && texto.includes(busqueda.trim().toLocaleLowerCase())
  })
  const activos = lista.filter((usuario) => usuario.activo).length
  const abrirCrear = () => {
    setUsuarioEditando(null)
    setMensaje(null)
    setFormAbierto(true)
  }

  const abrirEditar = (usuario: Usuario) => {
    setUsuarioEditando(usuario)
    setMensaje(null)
    setFormAbierto(true)
  }

  const confirmarDesactivacion = async () => {
    if (!usuarioDesactivar) return
    setErrorDesactivar(null)
    try {
      await desactivar.mutateAsync(usuarioDesactivar.id)
      setMensaje('Usuario desactivado.')
      setUsuarioDesactivar(null)
    } catch (error) {
      setErrorDesactivar(extraerMensajeError(error))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Flota y equipo"
        title="Usuarios"
        description={
          usuarios.isSuccess
            ? `${lista.length} ${lista.length === 1 ? 'usuario' : 'usuarios'} · ${activos} activos en tu empresa`
            : 'Administra el acceso y los roles de las personas de tu empresa.'
        }
        actions={
          <Button onClick={abrirCrear} disabled={rolesQuery.isError || roles.length === 0}>
            <Plus aria-hidden className="size-5" /> Agregar usuario
          </Button>
        }
      />

      {mensaje && <Alert tone="success">{mensaje}</Alert>}
      {rolesQuery.isError && (
        <Alert tone="error" title="No pudimos cargar los roles">
          {extraerMensajeError(rolesQuery.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void rolesQuery.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}
      {usuarios.isError && (
        <Alert tone="error" title="No pudimos cargar los usuarios">
          {extraerMensajeError(usuarios.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void usuarios.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {(['Todos', 'Activo', 'Inactivo'] as const).map((estado) => {
          const cuenta = estado === 'Todos' ? lista.length : lista.filter((usuario) => usuario.activo === (estado === 'Activo')).length
          return (
            <button
              key={estado}
              type="button"
              aria-pressed={filtroEstado === estado}
              onClick={() => setFiltroEstado(estado)}
              className="flex items-center gap-4 rounded-card border border-linea bg-blanco px-5 py-4 text-left hover:border-asfalto-3"
            >
              <span className="font-display text-h2 text-asfalto">
                {usuarios.isPending ? <Skeleton className="h-8 w-8" /> : cuenta}
              </span>
              <span className="text-label font-semibold text-asfalto-2">{estado === 'Todos' ? 'Todos' : estado + 's'}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-label text-asfalto-3">Busca por nombre, email, teléfono o rol.</p>
        <TextField
          label="Buscar usuario"
          placeholder="Nombre, email o rol"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          className="sm:w-80"
        />
      </div>

      <Card>
        {!usuarios.isError && !usuarios.isPending && visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              {lista.length === 0 ? <Users aria-hidden className="size-6" /> : <Search aria-hidden className="size-6" />}
            </span>
            <p className="text-body font-semibold text-asfalto">
              {lista.length === 0 ? 'Aún no hay usuarios registrados' : 'Ningún usuario coincide con los filtros'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              {lista.length === 0 ? 'Agrega usuarios para dar acceso a otras personas de tu empresa.' : 'Prueba con otro nombre, email, rol o estado.'}
            </p>
            {lista.length === 0 && (
              <Button onClick={abrirCrear} disabled={rolesQuery.isError || roles.length === 0}>
                <Plus aria-hidden className="size-5" /> Agregar usuario
              </Button>
            )}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Usuario</TableHeaderCell>
              <TableHeaderCell>Rol</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>
                <span className="sr-only">Acciones</span>
              </TableHeaderCell>
            </TableHead>
            <TableBody>
              {usuarios.isPending
                ? Array.from({ length: 5 }, (_, row) => (
                    <TableRow key={row}>
                      {Array.from({ length: 4 }, (__, column) => (
                        <TableCell key={column}><Skeleton className="h-4 w-full max-w-36" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibles.map((usuario) => (
                    <TableRow key={usuario.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-papel text-asfalto-2">
                            <UserRound aria-hidden className="size-5" />
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="font-medium text-asfalto">{usuario.nombreCompleto}</span>
                            <span className="truncate text-label text-asfalto-3">{usuario.email}</span>
                            {usuario.telefono && <span className="text-label text-asfalto-3">{usuario.telefono}</span>}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{ROL_LABEL[usuario.rol] ?? usuario.rol}</TableCell>
                      <TableCell>
                        <StatusChip tone={usuario.activo ? 'entregado' : 'neutro'} label={usuario.activo ? 'Activo' : 'Inactivo'} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Editar ${usuario.nombreCompleto}`}
                            disabled={rolesQuery.isError || roles.length === 0}
                            onClick={() => abrirEditar(usuario)}
                            className="flex size-10 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel hover:text-asfalto"
                          >
                            <Pencil aria-hidden className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Desactivar ${usuario.nombreCompleto}`}
                            disabled={!usuario.activo}
                            onClick={() => {
                              setMensaje(null)
                              setErrorDesactivar(null)
                              setUsuarioDesactivar(usuario)
                            }}
                            className="flex size-10 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel hover:text-alerta disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <UserX aria-hidden className="size-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {formAbierto && (
        <UsuarioFormDialog
          key={usuarioEditando?.id ?? 'nuevo'}
          usuario={usuarioEditando}
          roles={roles}
          onClose={() => setFormAbierto(false)}
          onSaved={(message) => { setFormAbierto(false); setMensaje(message) }}
        />
      )}

      <ConfirmDialog
        open={usuarioDesactivar !== null}
        title="Desactivar usuario"
        confirmLabel="Desactivar usuario"
        tone="danger"
        loading={desactivar.isPending}
        error={errorDesactivar}
        onConfirm={() => void confirmarDesactivacion()}
        onCancel={() => {
          if (!desactivar.isPending) setUsuarioDesactivar(null)
        }}
      >
        {usuarioDesactivar && (
          <>
            <p>¿Desactivar el acceso de <strong>{usuarioDesactivar.nombreCompleto}</strong>?</p>
            <p>El usuario dejará de poder iniciar sesión. Esta acción no elimina sus datos.</p>
          </>
        )}
      </ConfirmDialog>

    </>
  )
}
