import { useState } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { TextField } from '@/components/ui/TextField'
import { query } from '@/lib/api'
import { ApiError } from '@/lib/http'
import { useClientes } from '../api/clientes.queries'
import { nombreCliente, type Cliente } from '../types'
import { ClienteForm } from './ClienteForm'

export function ClientesPage() {
  const [texto, setTexto] = useState('')
  const [buscar, setBuscar] = useState('')
  const [editor, setEditor] = useState<{ cliente?: Cliente } | null>(null)
  const [guardado, setGuardado] = useState('')
  const clientes = useClientes(buscar)

  function abrirEditor(cliente?: Cliente) {
    setGuardado('')
    setEditor({ cliente })
  }

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Clientes"
        description="Consulta y actualiza los datos de contacto de los clientes de tu empresa."
        actions={!editor && <Button onClick={() => abrirEditor()} leadingIcon={<Plus aria-hidden className="size-5" />}>Nuevo cliente</Button>}
      />
      {guardado && <Alert tone="success">{guardado}</Alert>}
      {editor && (
        <ClienteForm
          key={editor.cliente?.id ?? 'nuevo'}
          cliente={editor.cliente}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setGuardado(editor.cliente ? 'Cliente actualizado.' : 'Cliente registrado.')
            setEditor(null)
          }}
        />
      )}
      <form
        role="search"
        aria-label="Buscar clientes"
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setBuscar(texto.trim())
        }}
      >
        <TextField
          label="Buscar cliente"
          type="search"
          placeholder="Nombre, apellido o teléfono"
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          className="w-full sm:max-w-sm"
        />
        <Button type="submit" variant="secondary">Buscar</Button>
        {(texto || buscar) && (
          <Button variant="ghost" onClick={() => { setTexto(''); setBuscar('') }}>Limpiar</Button>
        )}
      </form>
      <Card>
        {clientes.isPending ? (
          <div className="p-6" role="status">
            <span className="sr-only">Cargando clientes…</span>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : clientes.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar los clientes">
              {clientes.error instanceof ApiError ? clientes.error.message : 'Inténtalo de nuevo.'}
            </Alert>
            <Button variant="secondary" onClick={() => void clientes.refetch()}>Reintentar</Button>
          </div>
        ) : clientes.data.length === 0 ? (
          <p className="p-6 text-label text-asfalto-3">
            {buscar ? `No encontramos clientes para «${buscar}».` : 'Aún no hay clientes registrados.'}
          </p>
        ) : (
          <Table aria-label="Clientes registrados">
            <TableHead>
              <TableHeaderCell>Nombre</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Teléfono</TableHeaderCell>
              <TableHeaderCell>Correo</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableHead>
            <TableBody>
              {clientes.data.map((cliente) => (
                <TableRow key={cliente.id}>
                  <TableCell className="font-semibold">{nombreCliente(cliente)}</TableCell>
                  <TableCell>{cliente.tipoCliente}</TableCell>
                  <TableCell className="whitespace-nowrap">{cliente.telefono}</TableCell>
                  <TableCell>{cliente.email ?? '—'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/direcciones${query({ clienteId: cliente.id })}`}
                        aria-label={`Direcciones de ${nombreCliente(cliente)}`}
                        className="font-semibold underline"
                      >
                        Direcciones
                      </Link>
                      <Button
                        variant="ghost"
                        disabled={editor !== null}
                        aria-label={`Editar a ${nombreCliente(cliente)}`}
                        onClick={() => abrirEditor(cliente)}
                      >
                        Editar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
