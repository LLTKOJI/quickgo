import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { enviosKeys } from '@/features/envios/api/envios.queries'
import { estadoVisualEnvio } from '@/features/envios/estado'
import { formatMoney, formatRelativeDateTime, shortCode } from '@/lib/format'
import {
  aceptarCotizacion,
  cotizacionesKeys,
  listarCotizacionesGlobal,
  type CotizacionFiltro,
  type CotizacionListadoItem,
  type EstadoCotizacion,
} from '../api/cotizaciones.api'

const TAMANO_PAGINA = 10
const fechaVigencia = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' })

const ESTADOS: { value: EstadoCotizacion; label: string }[] = [
  { value: 'Vigente', label: 'Vigente' },
  { value: 'Aceptada', label: 'Aceptada' },
  { value: 'Vencida', label: 'Vencida' },
]

function estadoCotizacion(cotizacion: CotizacionListadoItem) {
  switch (cotizacion.estado) {
    case 'Aceptada':
      return { label: 'Aceptada', tone: 'entregado' as const }
    case 'Vencida':
      return { label: 'Vencida', tone: 'alerta' as const }
    case 'Vigente':
      return { label: 'Vigente', tone: 'pujando' as const }
  }
}

export function CotizacionesPage() {
  const [estado, setEstado] = useState<EstadoCotizacion | ''>('')
  const [pagina, setPagina] = useState(1)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const filtro: CotizacionFiltro = { estado: estado || undefined, pagina, tamanoPagina: TAMANO_PAGINA }
  const cotizaciones = useQuery({
    queryKey: cotizacionesKeys.global(filtro),
    queryFn: () => listarCotizacionesGlobal(filtro),
  })
  const aceptar = useMutation({
    mutationFn: (cotizacion: CotizacionListadoItem) => aceptarCotizacion(cotizacion.envioId, cotizacion.id),
    onSuccess: () => {
      setMensaje('Cotización aceptada. La tarifa del envío se actualizó.')
      void queryClient.invalidateQueries({ queryKey: cotizacionesKeys.all })
      void queryClient.invalidateQueries({ queryKey: enviosKeys.all })
    },
  })

  const respuesta = cotizaciones.data
  const items = respuesta?.items ?? []
  const total = respuesta?.total ?? 0
  const totalPaginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA))

  function cambiarEstado(valor: string) {
    setEstado(valor as EstadoCotizacion | '')
    setPagina(1)
    setMensaje(null)
  }

  function cambiarPagina(nueva: number) {
    setPagina(nueva)
    setMensaje(null)
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-6">
      <PageHeader
        title="Cotizaciones"
        description="Revisa y acepta las cotizaciones de tu empresa. Puedes filtrar por estado."
      />

      {mensaje && <Alert tone="success">{mensaje}</Alert>}
      {aceptar.isError && (
        <Alert tone="error" title="No pudimos aceptar la cotización">
          {aceptar.error.message}
        </Alert>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <SelectField
          label="Estado de la cotización"
          placeholder="Todas"
          value={estado}
          onChange={(evento) => cambiarEstado(evento.target.value)}
          className="w-full sm:w-64"
        >
          {ESTADOS.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>{opcion.label}</option>
          ))}
        </SelectField>
        {!cotizaciones.isError && (
          <p className="pb-3 text-label text-asfalto-3">
            {total} {total === 1 ? 'cotización' : 'cotizaciones'}
          </p>
        )}
      </div>

      {cotizaciones.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Alert tone="error" title="No pudimos cargar las cotizaciones">
            {cotizaciones.error.message}
          </Alert>
          <Button variant="secondary" onClick={() => void cotizaciones.refetch()}>Reintentar</Button>
        </div>
      ) : (
        <>
          <div className="min-w-0 rounded-card border border-linea bg-blanco shadow-sm">
            <Table aria-label="Cotizaciones">
              <TableHead>
                <TableHeaderCell>Envío</TableHeaderCell>
                <TableHeaderCell>Ruta</TableHeaderCell>
                <TableHeaderCell>Estado del envío</TableHeaderCell>
                <TableHeaderCell>Programado</TableHeaderCell>
                <TableHeaderCell>Monto</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Vigencia</TableHeaderCell>
                <TableHeaderCell className="text-right">Acción</TableHeaderCell>
              </TableHead>
              <TableBody>
                {cotizaciones.isPending ? (
                  Array.from({ length: 5 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 8 }, (__, cell) => (
                        <TableCell key={cell}><Skeleton className="h-4 w-full max-w-32" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-asfalto-3">
                      No hay cotizaciones para el filtro seleccionado.
                    </TableCell>
                  </TableRow>
                ) : items.map((cotizacion) => {
                  const estadoVisual = estadoCotizacion(cotizacion)
                  const envio = estadoVisualEnvio({
                    estado: cotizacion.estadoEnvio,
                    fechaProgramada: cotizacion.fechaProgramada,
                  })
                  const puedeAceptar = !cotizacion.aceptada && !cotizacion.vencida
                  return (
                    <TableRow key={cotizacion.id}>
                      <TableCell className="min-w-40">
                        <Link className="font-mono font-medium underline" to={`/envios/${cotizacion.envioId}`}>
                          {shortCode(cotizacion.envioId)}
                        </Link>
                        <div className="mt-1 text-label text-asfalto-3">{cotizacion.clienteNombre || '—'}</div>
                      </TableCell>
                      <TableCell className="min-w-56">
                        <div className="font-medium">
                          {cotizacion.origenTexto || '—'} → {cotizacion.destinoTexto || '—'}
                        </div>
                      </TableCell>
                      <TableCell><StatusChip tone={envio.tone} label={envio.label} /></TableCell>
                      <TableCell className="whitespace-nowrap">
                        <time
                          dateTime={cotizacion.fechaProgramada}
                          title={new Date(cotizacion.fechaProgramada).toLocaleString('es-HN')}
                        >
                          {formatRelativeDateTime(cotizacion.fechaProgramada)}
                        </time>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono font-semibold">
                        {formatMoney(cotizacion.monto, cotizacion.monedaCodigo)}
                      </TableCell>
                      <TableCell><StatusChip tone={estadoVisual.tone} label={estadoVisual.label} /></TableCell>
                      <TableCell className="whitespace-nowrap">
                        <time dateTime={cotizacion.validaHasta}>{fechaVigencia.format(new Date(cotizacion.validaHasta))}</time>
                      </TableCell>
                      <TableCell className="text-right">
                        {puedeAceptar ? (
                          <Button
                            variant="secondary"
                            loading={aceptar.isPending && aceptar.variables?.id === cotizacion.id}
                            onClick={() => aceptar.mutate(cotizacion)}
                          >
                            Aceptar
                          </Button>
                        ) : (
                          <span className="text-asfalto-3">{cotizacion.aceptada ? 'Ya aceptada' : 'No disponible'}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-label text-asfalto-3">
                Página {pagina} de {totalPaginas} · {total} {total === 1 ? 'cotización' : 'cotizaciones'}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={pagina <= 1 || cotizaciones.isFetching}
                  onClick={() => cambiarPagina(pagina - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  disabled={pagina >= totalPaginas || cotizaciones.isFetching}
                  onClick={() => cambiarPagina(pagina + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
