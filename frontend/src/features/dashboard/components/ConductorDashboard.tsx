import { ArrowRight, CircleCheck, MapPin, Navigation, Package, Truck } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { useEnvios, useEnviosDetalle } from '@/features/envios/api/envios.queries'
import { estadoVisualEnvio } from '@/features/envios/estado'
import type { Envio } from '@/features/envios/types'
import { formatRelativeDateTime, shortCode } from '@/lib/format'
import { resumenEnvios, enviosActivosOrdenados, envioActivoConductor, plural } from '../api/kpis'
import type { Kpi } from '../types'
import { KpiCard } from './KpiCard'

/** Panel del conductor: solo ve sus envíos (el backend ya filtra por conductorId del token). */
export function ConductorDashboard() {
  const envios = useEnvios()
  const e = resumenEnvios(envios.data ?? [])
  const enviosKpi = { isLoading: envios.isPending, isError: envios.isError }

  const activos = enviosActivosOrdenados(envios.data ?? [])

  const kpis: Kpi[] = [
    {
      label: 'En ruta',
      icon: Navigation,
      value: e.enRuta,
      detail: e.enRuta > 0 ? 'Envío en curso' : 'Sin envíos en curso',
      detailTone: e.enRuta > 0 ? 'ruta' : 'neutro',
      to: '/envios',
      ...enviosKpi,
    },
    {
      label: 'Por salir',
      icon: Package,
      value: e.asignados,
      detail: e.retrasados ? plural(e.retrasados, 'retrasado') : e.asignados > 0 ? 'Asignados a ti' : 'Sin pendientes',
      detailTone: e.retrasados ? 'alerta' : e.asignados > 0 ? 'pujando' : 'neutro',
      to: '/envios',
      ...enviosKpi,
    },
    {
      label: 'Entregados',
      icon: CircleCheck,
      value: e.entregados,
      detail: e.entregados > 0 ? plural(e.entregados, 'completado') : 'Histórico',
      to: '/envios',
      ...enviosKpi,
    },
  ]

  // Envío más urgente: EnCurso primero, luego el primer Asignado
  const principal = envioActivoConductor(envios.data ?? [])

  return (
    <>
      {/* KPIs */}
      <section aria-label="Indicadores" aria-busy={envios.isPending} className="grid gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </section>

      {/* Tarjeta del envío activo más urgente — usa los campos de la lista (sin query extra) */}
      {principal && (
        <EnvioActivoCard
          envio={principal}
          isLoading={envios.isPending}
        />
      )}

      {/* Tabla completa de activos */}
      <MisEnviosTable
        envios={activos}
        isLoading={envios.isPending}
        isError={envios.isError}
        onRetry={() => void envios.refetch()}
      />
    </>
  )
}

/* ── Tarjeta del envío activo más urgente ───────────────────────────────── */
interface EnvioActivoCardProps {
  envio: Envio
  isLoading: boolean
}

function EnvioActivoCard({ envio, isLoading }: EnvioActivoCardProps) {
  const estado = estadoVisualEnvio(envio)

  return (
    <Card aria-labelledby="envio-activo-title" className="border-l-4 border-l-ruta">
      <CardHeader
        id="envio-activo-title"
        title="Envío activo"
        description="Tu asignación más urgente."
        actions={
          <ButtonLink to="/mi-viaje" variant="ghost" className="h-10 px-3 text-label">
            Mi viaje <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
        }
      />
      <div className="p-6 pt-0">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Ruta — el backend incluye origenTexto/destinoTexto en la lista */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-body font-semibold text-asfalto">
                <MapPin aria-hidden className="size-4 shrink-0 text-ruta" />
                <span>
                  {envio.origenTexto ?? '—'}
                  <span className="text-asfalto-3"> → </span>
                  {envio.destinoTexto ?? '—'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-label text-asfalto-3">
                <Truck aria-hidden className="size-4 shrink-0" />
                <span>{envio.vehiculoPlaca ?? 'Sin vehículo'}</span>
              </div>
              <p className="text-label text-asfalto-3">
                {formatRelativeDateTime(envio.fechaProgramada)}
              </p>
            </div>
            {/* Estado + código */}
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <StatusChip tone={estado.tone} label={estado.label} />
              <span className="font-mono text-label text-asfalto-3">{shortCode(envio.id)}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}

/* ── Tabla de todos los envíos activos del conductor ────────────────────── */
interface MisEnviosTableProps {
  envios: ReturnType<typeof enviosActivosOrdenados>
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

function MisEnviosTable({ envios, isLoading, isError, onRetry }: MisEnviosTableProps) {
  const detalles = useEnviosDetalle(envios.map((e) => e.id))

  return (
    <Card aria-labelledby="mis-envios-title" aria-busy={isLoading}>
      <CardHeader
        id="mis-envios-title"
        title="Mis envíos"
        description="Pendientes, asignados y en ruta."
        actions={
          <ButtonLink to="/envios" variant="ghost" className="h-10 px-3 text-label">
            Ver todos <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
        }
      />
      {isError ? (
        <div className="flex flex-col items-start gap-4 p-6">
          <p className="text-label text-alerta">No pudimos cargar tus envíos.</p>
          <button
            onClick={onRetry}
            className="rounded-control border border-linea px-4 py-2 text-label font-medium text-asfalto transition-colors hover:bg-papel"
          >
            Reintentar
          </button>
        </div>
      ) : !isLoading && envios.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-card bg-papel text-asfalto-3">
            <Package aria-hidden className="size-6" />
          </span>
          <p className="text-body font-semibold text-asfalto">Sin envíos activos</p>
          <p className="max-w-sm text-label text-asfalto-3">
            Cuando el despachador te asigne un envío, aparecerá aquí.
          </p>
        </div>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>Código</TableHeaderCell>
            <TableHeaderCell>Ruta</TableHeaderCell>
            <TableHeaderCell>Unidad</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell className="text-right">Programado</TableHeaderCell>
          </TableHead>
          <TableBody>
            {isLoading
              ? Array.from({ length: 3 }, (_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }, (__, c) => (
                      <TableCell key={c}>
                        <Skeleton className="h-4 w-full max-w-32" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : envios.map((envio, index) => {
                  const detalle = detalles[index]?.data
                  const estado = estadoVisualEnvio(envio)
                  // Usamos los campos de la lista (origenTexto, etc.) si el detalle aún no cargó
                  const origenLabel = detalle?.origen.texto ?? envio.origenTexto ?? null
                  const destinoLabel = detalle?.destino.texto ?? envio.destinoTexto ?? null
                  const placa = detalle?.vehiculoPlaca ?? envio.vehiculoPlaca ?? null
                  return (
                    <TableRow key={envio.id}>
                      <TableCell className="whitespace-nowrap font-mono font-medium">
                        {shortCode(envio.id)}
                      </TableCell>
                      <TableCell className="min-w-48">
                        {origenLabel ? (
                          <span>
                            {origenLabel} <span className="text-asfalto-3">→</span> {destinoLabel ?? '—'}
                          </span>
                        ) : (
                          <Skeleton className="h-4 w-40" />
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {placa !== null ? (
                          <span className="font-mono font-medium">{placa}</span>
                        ) : (
                          <Skeleton className="h-4 w-24" />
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
                })}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}
