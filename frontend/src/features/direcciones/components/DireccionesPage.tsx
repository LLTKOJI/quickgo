import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { useClientes } from '@/features/clientes/api/clientes.queries'
import { nombreCliente } from '@/features/clientes/types'
import { ApiError } from '@/lib/http'
import { hasRole } from '@/lib/roles'
import { getSession } from '@/lib/session'
import { useDirecciones, type Direccion } from '../api/direcciones.queries'
import { DireccionForm } from './DireccionForm'

export function DireccionesPage() {
  const [params, setParams] = useSearchParams()
  const [editor, setEditor] = useState<{ direccion?: Direccion; clienteInicial: string } | null>(null)
  const [guardado, setGuardado] = useState('')
  const puedeElegirCliente = hasRole(getSession()?.rol ?? '', ['Admin', 'Despachador'])
  const filtro = z.guid().safeParse(params.get('clienteId'))
  const clienteId = puedeElegirCliente && filtro.success ? filtro.data : ''
  const clientes = useClientes('', puedeElegirCliente)
  const direcciones = useDirecciones(clienteId)
  const nombres = new Map(clientes.data?.map((cliente) => [cliente.id, nombreCliente(cliente)]))

  function abrirEditor(direccion?: Direccion) {
    setGuardado('')
    setEditor({
      direccion,
      clienteInicial: !clientes.data || nombres.has(clienteId) ? clienteId : '',
    })
  }

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Direcciones"
        description="Registra y actualiza las ubicaciones de tu empresa y sus clientes."
        actions={!editor && <Button onClick={() => abrirEditor()} leadingIcon={<Plus aria-hidden className="size-5" />}>Nueva dirección</Button>}
      />
      {guardado && <Alert tone="success">{guardado}</Alert>}
      {puedeElegirCliente && clientes.isError && (
        <div className="flex flex-wrap items-center gap-3">
          <Alert tone="error" title="No pudimos cargar los clientes">
            {clientes.error instanceof ApiError ? clientes.error.message : 'Inténtalo de nuevo.'}
          </Alert>
          <Button variant="secondary" onClick={() => void clientes.refetch()}>Reintentar clientes</Button>
        </div>
      )}
      {editor && (
        <DireccionForm
          key={editor.direccion?.id ?? 'nueva'}
          direccion={editor.direccion}
          clienteInicial={editor.clienteInicial}
          clientes={clientes.data}
          puedeElegirCliente={puedeElegirCliente}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setGuardado(editor.direccion ? 'Dirección actualizada.' : 'Dirección registrada.')
            setEditor(null)
          }}
        />
      )}
      {puedeElegirCliente && (
        <SelectField
          label="Filtrar por cliente"
          placeholder="Todos los clientes"
          value={clienteId}
          disabled={editor !== null || (!clienteId && !clientes.data?.length)}
          className="max-w-sm"
          onChange={(event) => {
            const siguiente = new URLSearchParams(params)
            if (event.target.value) siguiente.set('clienteId', event.target.value)
            else siguiente.delete('clienteId')
            setParams(siguiente)
          }}
        >
          {clienteId && !nombres.has(clienteId) && <option value={clienteId}>Cliente seleccionado</option>}
          {clientes.data?.map((cliente) => (
            <option key={cliente.id} value={cliente.id}>{nombreCliente(cliente)}</option>
          ))}
        </SelectField>
      )}
      <Card>
        {direcciones.isPending ? (
          <div className="p-6" role="status">
            <span className="sr-only">Cargando direcciones…</span>
            <Skeleton className="h-24 w-full" />
          </div>
        ) : direcciones.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar las direcciones">
              {direcciones.error instanceof ApiError ? direcciones.error.message : 'Inténtalo de nuevo.'}
            </Alert>
            <Button variant="secondary" onClick={() => void direcciones.refetch()}>Reintentar</Button>
          </div>
        ) : direcciones.data.length === 0 ? (
          <p className="p-6 text-label text-asfalto-3">
            {clienteId ? 'No hay direcciones registradas para este cliente.' : 'Aún no hay direcciones registradas.'}
          </p>
        ) : (
          <Table aria-label="Direcciones registradas">
            <TableHead>
              <TableHeaderCell>Dirección</TableHeaderCell>
              <TableHeaderCell>Ciudad</TableHeaderCell>
              <TableHeaderCell>Cliente</TableHeaderCell>
              <TableHeaderCell>Coordenadas</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableHead>
            <TableBody>
              {direcciones.data.map((direccion) => {
                const calle = [direccion.callePrincipal, direccion.numeroExterior].filter(Boolean).join(' ')
                return (
                  <TableRow key={direccion.id}>
                    <TableCell>
                      <p className="font-semibold">{calle}</p>
                      {direccion.coloniaSector && <p className="text-asfalto-3">{direccion.coloniaSector}</p>}
                      {direccion.referencia && <p className="max-w-sm text-asfalto-3">{direccion.referencia}</p>}
                    </TableCell>
                    <TableCell>{direccion.ciudadNombre || '—'}</TableCell>
                    <TableCell>{direccion.clienteId ? nombres.get(direccion.clienteId) ?? 'Cliente vinculado' : '—'}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono">{direccion.lat}, {direccion.lng}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        disabled={editor !== null}
                        aria-label={`Editar dirección ${calle}`}
                        onClick={() => abrirEditor(direccion)}
                      >
                        Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
