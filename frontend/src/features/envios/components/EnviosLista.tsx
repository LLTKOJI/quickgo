import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { useEnvios, useEnviosDetalle } from '@/features/envios/api/envios.queries'
import { estadoVisualEnvio } from '@/features/envios/estado'
import { shortCode, formatRelativeDateTime } from '@/lib/format'

export default function EnviosLista() {
  const [busqueda, setBusqueda] = useState('')
  const envios = useEnvios()
  const lista = envios.data ?? []
  const detalles = useEnviosDetalle(lista.map((envio) => envio.id))
  const filtro = busqueda.trim().toLocaleLowerCase()
  const enviosFiltrados = useMemo(
    () =>
      lista.filter((envio) =>
        [envio.id, envio.clienteNombre, envio.estado].some((valor) => valor.toLocaleLowerCase().includes(filtro)),
      ),
    [filtro, lista],
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Envíos" description="Consulta los envíos y su estado actual." />

      <div className="relative">
        <Search aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-asfalto-3" />
        <input
          aria-label="Buscar envíos"
          type="search"
          placeholder="Buscar por código, cliente o estado..."
          className="h-12 w-full rounded-control border border-linea bg-white pl-10 pr-4 text-body outline-none focus:ring-2 focus:ring-ambar"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>

      {envios.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Alert tone="error">No pudimos cargar los envíos. Verifica tu acceso e inténtalo de nuevo.</Alert>
          <Button variant="secondary" onClick={() => void envios.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-linea bg-white">
          <Table>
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
                      <TableCell key={cell}>
                        <Skeleton className="h-4 w-full max-w-32" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : enviosFiltrados.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center text-asfalto-3">
                    {lista.length === 0 ? 'No hay envíos registrados.' : 'No hay envíos que coincidan con la búsqueda.'}
                  </TableCell>
                </TableRow>
              ) : (
                enviosFiltrados.map((envio) => {
                  const index = lista.findIndex((item) => item.id === envio.id)
                  const detalle = detalles[index]?.data
                  const detalleCargando = detalles[index]?.isPending
                  const estado = estadoVisualEnvio(envio)
                  return (
                    <TableRow key={envio.id}>
                      <TableCell className="whitespace-nowrap font-mono font-medium">{shortCode(envio.id)}</TableCell>
                      <TableCell className="min-w-56">
                        {detalle ? (
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {detalle.origen.texto} <span className="text-asfalto-3">→</span> {detalle.destino.texto}
                            </span>
                            <span className="text-asfalto-3">{envio.clienteNombre}</span>
                          </div>
                        ) : detalleCargando ? (
                          <Skeleton className="h-4 w-48" />
                        ) : (
                          <span className="text-asfalto-3">{envio.clienteNombre}</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {detalle ? (
                          detalle.vehiculoPlaca ? (
                            <span>
                              <span className="font-mono font-medium">{detalle.vehiculoPlaca}</span>
                              <span className="text-asfalto-3"> · {detalle.conductorNombre ?? 'Sin conductor'}</span>
                            </span>
                          ) : (
                            <span className="text-asfalto-3">Sin asignar</span>
                          )
                        ) : detalleCargando ? (
                          <Skeleton className="h-4 w-32" />
                        ) : (
                          <span className="text-asfalto-3">Sin detalle</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusChip tone={estado.tone} label={estado.label} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono font-medium">
                        {formatRelativeDateTime(envio.fechaProgramada)}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
