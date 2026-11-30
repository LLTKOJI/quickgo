import { useMemo, useState } from 'react'
import { Mail, Pencil, Plus, Search, UserRound, Users, UserX } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { TextField } from '@/components/ui/TextField'
import { extraerMensajeError } from '../api/contactos.api'
import { useContactos, useDesactivarContacto } from '../api/contactos.queries'
import { ContactoFormDialog } from './ContactoFormDialog'
import type { Contacto } from '../types'

type FiltroEstado = 'Todos' | 'Activo' | 'Inactivo'
const SIN_CONTACTOS: Contacto[] = []

export function ContactosPage() {
  const contactos = useContactos()
  const desactivar = useDesactivarContacto()
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('Todos')
  const [busqueda, setBusqueda] = useState('')
  const [contactoEditando, setContactoEditando] = useState<Contacto | null>(null)
  const [formAbierto, setFormAbierto] = useState(false)
  const [contactoDesactivar, setContactoDesactivar] = useState<Contacto | null>(null)
  const [errorDesactivar, setErrorDesactivar] = useState<string | null>(null)

  const lista = contactos.data ?? SIN_CONTACTOS
  const visibles = useMemo(() => lista.filter((contacto) => {
    const coincideEstado = filtroEstado === 'Todos' || (contacto.activo ? 'Activo' : 'Inactivo') === filtroEstado
    const texto = `${contacto.nombreCompleto} ${contacto.cargo ?? ''} ${contacto.email} ${contacto.telefono}`.toLocaleLowerCase()
    return coincideEstado && texto.includes(busqueda.trim().toLocaleLowerCase())
  }), [busqueda, filtroEstado, lista])
  const activos = lista.filter((contacto) => contacto.activo).length

  const abrirCrear = () => {
    setContactoEditando(null)
    setFormAbierto(true)
  }

  const abrirEditar = (contacto: Contacto) => {
    setContactoEditando(contacto)
    setFormAbierto(true)
  }

  const confirmarDesactivacion = async () => {
    if (!contactoDesactivar) return
    setErrorDesactivar(null)
    try {
      await desactivar.mutateAsync(contactoDesactivar.id)
      setContactoDesactivar(null)
    } catch (error) {
      setErrorDesactivar(extraerMensajeError(error))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Contactos"
        description={
          contactos.isSuccess
            ? `${lista.length} ${lista.length === 1 ? 'contacto' : 'contactos'} · ${activos} activos en tu empresa`
            : 'Administra las personas de contacto de tu empresa.'
        }
        actions={<Button onClick={abrirCrear}><Plus aria-hidden className="size-5" /> Agregar contacto</Button>}
      />

      {contactos.isError && (
        <Alert tone="error" title="No pudimos cargar los contactos">
          {extraerMensajeError(contactos.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void contactos.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {(['Todos', 'Activo', 'Inactivo'] as const).map((estado) => {
          const cuenta = estado === 'Todos'
            ? lista.length
            : lista.filter((contacto) => contacto.activo === (estado === 'Activo')).length
          return (
            <button
              key={estado}
              type="button"
              aria-pressed={filtroEstado === estado}
              onClick={() => setFiltroEstado(estado)}
              className="flex items-center gap-4 rounded-card border border-linea bg-blanco px-5 py-4 text-left hover:border-asfalto-3"
            >
              <span className="font-display text-h2 text-asfalto">
                {contactos.isPending ? <Skeleton className="h-8 w-8" /> : cuenta}
              </span>
              <span className="text-label font-semibold text-asfalto-2">{estado === 'Todos' ? 'Todos' : `${estado}s`}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-label text-asfalto-3">Busca por nombre, cargo, correo o teléfono.</p>
        <TextField
          label="Buscar contacto"
          placeholder="Nombre, correo o teléfono"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          className="sm:w-80"
        />
      </div>

      <Card>
        {!contactos.isError && !contactos.isPending && visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              {lista.length === 0 ? <Users aria-hidden className="size-6" /> : <Search aria-hidden className="size-6" />}
            </span>
            <p className="text-body font-semibold text-asfalto">
              {lista.length === 0 ? 'Aún no hay contactos registrados' : 'Ningún contacto coincide con los filtros'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              {lista.length === 0
                ? 'Agrega las personas de contacto que coordinan las operaciones de tu empresa.'
                : 'Prueba con otro nombre, cargo, correo, teléfono o estado.'}
            </p>
            {lista.length === 0 && <Button onClick={abrirCrear}><Plus aria-hidden className="size-5" /> Agregar contacto</Button>}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Contacto</TableHeaderCell>
              <TableHeaderCell>Teléfono</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell><span className="sr-only">Acciones</span></TableHeaderCell>
            </TableHead>
            <TableBody>
              {contactos.isPending
                ? Array.from({ length: 5 }, (_, row) => (
                    <TableRow key={row}>
                      {Array.from({ length: 4 }, (__, column) => (
                        <TableCell key={column}><Skeleton className="h-4 w-full max-w-36" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibles.map((contacto) => (
                    <TableRow key={contacto.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-papel text-asfalto-2">
                            <UserRound aria-hidden className="size-5" />
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="font-medium text-asfalto">{contacto.nombreCompleto}</span>
                            <span className="truncate text-label text-asfalto-3">
                              <Mail aria-hidden className="mr-1 inline size-3.5" />{contacto.email}
                            </span>
                            {contacto.cargo && <span className="text-label text-asfalto-3">{contacto.cargo}</span>}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{contacto.telefono}</TableCell>
                      <TableCell>
                        <StatusChip tone={contacto.activo ? 'entregado' : 'neutro'} label={contacto.activo ? 'Activo' : 'Inactivo'} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`Editar ${contacto.nombreCompleto}`}
                            onClick={() => abrirEditar(contacto)}
                            className="flex size-10 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel hover:text-asfalto"
                          >
                            <Pencil aria-hidden className="size-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Desactivar ${contacto.nombreCompleto}`}
                            disabled={!contacto.activo}
                            onClick={() => {
                              setErrorDesactivar(null)
                              setContactoDesactivar(contacto)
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
        <ContactoFormDialog
          key={contactoEditando?.id ?? 'nuevo'}
          contacto={contactoEditando}
          onClose={() => setFormAbierto(false)}
        />
      )}

      <ConfirmDialog
        open={contactoDesactivar !== null}
        title="Desactivar contacto"
        confirmLabel="Desactivar contacto"
        tone="danger"
        loading={desactivar.isPending}
        error={errorDesactivar}
        onConfirm={() => void confirmarDesactivacion()}
        onCancel={() => {
          if (!desactivar.isPending) setContactoDesactivar(null)
        }}
      >
        {contactoDesactivar && (
          <>
            <p>¿Desactivar a <strong>{contactoDesactivar.nombreCompleto}</strong>?</p>
            <p>El contacto dejará de aparecer entre los activos, pero sus datos no se eliminarán.</p>
          </>
        )}
      </ConfirmDialog>
    </>
  )
}
