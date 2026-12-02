import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { coincideBusqueda, terminosBusqueda } from '@/lib/busqueda'
import { usePermisos } from '@/lib/permisos'
import { formatRelativeDateTime, shortCode } from '@/lib/format'
import { useEnvios } from '../api/envios.queries'
import { estadoVisualEnvio } from '../estado'

export default function EnviosLista() {
  const gestiona = usePermisos().can('envios.gestionar')
  const [busqueda, setBusqueda] = useState('')
  const envios = useEnvios()
  const lista = envios.data ?? []
  const terminos = terminosBusqueda(busqueda)
  const filas = lista.map((envio) => ({ envio, estado: estadoVisualEnvio(envio) })).filter(({ envio, estado }) =>
    coincideBusqueda(terminos, envio.id, shortCode(envio.id), envio.clienteNombre, envio.origenTexto,
      envio.destinoTexto, envio.vehiculoPlaca, envio.conductorNombre, envio.estado, estado.label),
  )

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-6">
      <PageHeader
        title="Envíos"
        description="Consulta los envíos y su estado actual."
        actions={gestiona && <ButtonLink to="/envios/nuevo"><Plus aria-hidden size={20} /> Nuevo envío</ButtonLink>}
      />
      {envios.isSuccess && (
        <dl className="grid gap-4 md:grid-cols-3">
          {[
            { label: 'Envíos en ruta', estados: ['EnCurso'] },
            { label: 'Pendientes / asignados', estados: ['Pendiente', 'Asignado'] },
            { label: 'Completados', estados: ['Completado'] },
          ].map(({ label, estados }) => (
            <div key={label} className="rounded-xl border border-linea bg-blanco p-5 shadow-sm dark:bg-asfalto-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-asfalto-3">{label}</dt>
              <dd className="mt-1 font-display text-3xl font-bold">{lista.filter((envio) => estados.includes(envio.estado)).length}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="relative">
        <Search aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-asfalto-3" />
        <input
          aria-label="Buscar envíos"
          type="search"
          placeholder="Buscar por código, cliente, ruta, unidad, conductor o estado..."
          className="h-12 w-full rounded-control border border-linea bg-blanco pl-10 pr-4 text-body outline-none placeholder:text-asfalto-3 focus:ring-2 focus:ring-ambar dark:bg-asfalto-2 dark:placeholder:text-linea"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>
      {envios.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Alert tone="error">{envios.error.message}</Alert>
          <Button variant="secondary" onClick={() => void envios.refetch()}>Reintentar</Button>
        </div>
      ) : (
        <div className="min-w-0 rounded-card border border-linea bg-blanco shadow-sm">
          <Table aria-label="Envíos">
            <TableHead>
              <TableHeaderCell>Código</TableHeaderCell>
              <TableHeaderCell>Ruta</TableHeaderCell>
              <TableHeaderCell>Unidad / conductor</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell className="text-right">Programado</TableHeaderCell>
            </TableHead>
            <TableBody>
              {envios.isPending ? (
                Array.from({ length: 4 }, (_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 5 }, (__, cell) => (
                      <TableCell key={cell}><Skeleton className="h-4 w-full max-w-32" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-asfalto-3">
                    {lista.length === 0 ? 'No hay envíos registrados.' : 'No hay envíos que coincidan con la búsqueda.'}
                  </TableCell>
                </TableRow>
              ) : filas.map(({ envio, estado }) => (
                <TableRow key={envio.id}>
                  <TableCell className="whitespace-nowrap font-mono font-medium">
                    <Link className="underline" to={`/envios/${envio.id}`}>{shortCode(envio.id)}</Link>
                  </TableCell>
                  <TableCell className="min-w-56">
                    <div className="font-medium">{envio.origenTexto || '—'} → {envio.destinoTexto || '—'}</div>
                    <span className="text-asfalto-3">{envio.clienteNombre}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <span className="font-mono font-medium">{envio.vehiculoPlaca ?? 'Sin unidad'}</span>
                    <span className="text-asfalto-3"> · {envio.conductorNombre ?? 'Sin conductor'}</span>
                  </TableCell>
                  <TableCell><StatusChip tone={estado.tone} label={estado.label} /></TableCell>
                  <TableCell className="whitespace-nowrap text-right font-mono">
                    <time dateTime={envio.fechaProgramada} title={new Date(envio.fechaProgramada).toLocaleString('es-HN')}>
                      {formatRelativeDateTime(envio.fechaProgramada)}
                    </time>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
