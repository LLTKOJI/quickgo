import { useMemo, useState } from 'react'
import { MapPin, Pencil, Plus, Search } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { TextField } from '@/components/ui/TextField'
import { getSession } from '@/lib/session'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { extraerMensajeError } from '../api/direcciones.api'
import { useDirecciones } from '../api/direcciones.queries'
import { DireccionFormDialog } from './DireccionFormDialog'
import type { Direccion } from '../types'

const SIN_DIRECCIONES: Direccion[] = []

export function DireccionesPage() {
  const session = getSession()
  const direcciones = useDirecciones()
  const [busqueda, setBusqueda] = useState('')
  const [direccionEditando, setDireccionEditando] = useState<Direccion | null>(null)
  const [formAbierto, setFormAbierto] = useState(false)
  const lista = direcciones.data ?? SIN_DIRECCIONES
  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase()
    return lista.filter((direccion) =>
      `${direccion.callePrincipal} ${direccion.coloniaSector ?? ''} ${direccion.ciudadNombre}`
        .toLocaleLowerCase()
        .includes(texto),
    )
  }, [busqueda, lista])

  if (session?.tipoEmpresa !== 'Contratante') {
    const item = NAV_ITEMS.find((navItem) => navItem.path === '/direcciones')
    return item ? <PlaceholderPage item={item} /> : null
  }

  const abrirCrear = () => {
    setDireccionEditando(null)
    setFormAbierto(true)
  }

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Direcciones"
        description={
          direcciones.isSuccess
            ? `${lista.length} ${lista.length === 1 ? 'punto' : 'puntos'} de carga o entrega registrados`
            : 'Administra los puntos de carga y entrega de tu empresa.'
        }
        actions={<Button onClick={abrirCrear}><Plus aria-hidden className="size-5" /> Agregar dirección</Button>}
      />

      {direcciones.isError && (
        <Alert tone="error" title="No pudimos cargar las direcciones">
          {extraerMensajeError(direcciones.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void direcciones.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-label text-asfalto-3">Estas direcciones estarán disponibles al publicar una carga.</p>
        <TextField
          label="Buscar dirección"
          placeholder="Calle, colonia o ciudad"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          className="sm:w-80"
        />
      </div>

      <Card>
        {!direcciones.isError && !direcciones.isPending && visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              {lista.length === 0 ? <MapPin aria-hidden className="size-6" /> : <Search aria-hidden className="size-6" />}
            </span>
            <p className="text-body font-semibold text-asfalto">
              {lista.length === 0 ? 'Aún no hay direcciones registradas' : 'Ninguna dirección coincide con la búsqueda'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              {lista.length === 0
                ? 'Agrega los puntos de carga y entrega para usarlos al publicar tus cargas.'
                : 'Prueba con otra calle, colonia o ciudad.'}
            </p>
            {lista.length === 0 && <Button onClick={abrirCrear}><Plus aria-hidden className="size-5" /> Agregar dirección</Button>}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Ubicación</TableHeaderCell>
              <TableHeaderCell>Ciudad</TableHeaderCell>
              <TableHeaderCell>Coordenadas</TableHeaderCell>
              <TableHeaderCell><span className="sr-only">Acciones</span></TableHeaderCell>
            </TableHead>
            <TableBody>
              {direcciones.isPending
                ? Array.from({ length: 5 }, (_, row) => (
                    <TableRow key={row}>
                      {Array.from({ length: 4 }, (__, column) => (
                        <TableCell key={column}><Skeleton className="h-4 w-full max-w-36" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibles.map((direccion) => (
                    <TableRow key={direccion.id}>
                      <TableCell>
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium text-asfalto">
                            {direccion.callePrincipal}{direccion.numeroExterior ? `, ${direccion.numeroExterior}` : ''}
                          </span>
                          <span className="truncate text-label text-asfalto-3">
                            {[direccion.coloniaSector, direccion.referencia].filter(Boolean).join(' · ') || 'Sin referencia adicional'}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{direccion.ciudadNombre}</TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-label">
                        {direccion.lat.toFixed(5)}, {direccion.lng.toFixed(5)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            aria-label={`Editar ${direccion.callePrincipal}`}
                            onClick={() => {
                              setDireccionEditando(direccion)
                              setFormAbierto(true)
                            }}
                            className="flex size-10 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel hover:text-asfalto"
                          >
                            <Pencil aria-hidden className="size-4" />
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
        <DireccionFormDialog
          key={direccionEditando?.id ?? 'nuevo'}
          direccion={direccionEditando}
          onClose={() => setFormAbierto(false)}
        />
      )}
    </>
  )
}
