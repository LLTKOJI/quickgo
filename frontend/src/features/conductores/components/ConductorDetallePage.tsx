import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Truck } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { vehiculosKeys } from '@/features/vehiculos/api/vehiculos.queries'
import { conductorDetalleKey, listarAsignacionesConductor, obtenerConductor } from '../api/conductores.api'

const fechaLicencia = new Intl.DateTimeFormat('es-HN', { dateStyle: 'long', timeZone: 'UTC' })
const fechaHora = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' })

export function ConductorDetallePage() {
  const { id = '' } = useParams()
  const { state } = useLocation()
  const conductor = useQuery({
    queryKey: conductorDetalleKey(id),
    queryFn: () => obtenerConductor(id),
  })
  const asignaciones = useQuery({
    // Las asignaciones y la placa pueden cambiar al editar vehículos.
    queryKey: [...vehiculosKeys.all, 'asignaciones-conductor', id],
    queryFn: () => listarAsignacionesConductor(id),
    enabled: conductor.isSuccess,
  })

  const { data: item, isError, isPending } = conductor
  const vence = item?.venceLicencia ? new Date(item.venceLicencia) : null
  const vencida = !!item?.venceLicencia && item.venceLicencia < new Date().toISOString().slice(0, 10)

  return (
    <>
      <ButtonLink to="/conductores" variant="ghost" className="w-fit">
        <ArrowLeft aria-hidden className="size-4" /> Conductores
      </ButtonLink>
      {isPending ? (
        <div role="status">
          <span className="sr-only">Cargando conductor…</span>
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-start gap-4">
          <Alert tone="error" title="No pudimos cargar el conductor">{conductor.error.message}</Alert>
          <Button variant="secondary" onClick={() => void conductor.refetch()}>Reintentar</Button>
        </div>
      ) : (
        <>
          <PageHeader
            eyebrow="Flota · Conductor"
            title={item.nombreCompleto}
            description="Consulta la licencia y el historial de asignaciones de vehículos."
            actions={<StatusChip tone={item.estado === 'Activo' ? 'entregado' : 'neutro'} label={item.estado} />}
          />
          {state?.creado && <Alert tone="success">Conductor registrado.</Alert>}
          <Card>
            <CardHeader title="Información del conductor" />
            <dl className="grid gap-6 p-6 sm:grid-cols-2 xl:grid-cols-3">
              <div>
                <dt className="text-label text-asfalto-3">Tipo de conductor</dt>
                <dd className="font-medium">{item.tipoConductor}</dd>
              </div>
              <div>
                <dt className="text-label text-asfalto-3">Teléfono</dt>
                <dd className="font-medium">{item.telefono || 'No registrado'}</dd>
              </div>
              <div>
                <dt className="text-label text-asfalto-3">Correo electrónico</dt>
                <dd className="font-medium wrap-anywhere">{item.email || 'No registrado'}</dd>
              </div>
              <div>
                <dt className="text-label text-asfalto-3">Licencia</dt>
                <dd className="font-mono font-medium">{item.licencia || 'No registrada'}</dd>
              </div>
              <div>
                <dt className="text-label text-asfalto-3">Vencimiento de la licencia</dt>
                <dd className={vencida ? 'font-medium text-alerta' : 'font-medium'}>
                  {vence ? <time dateTime={item.venceLicencia}>{fechaLicencia.format(vence)}</time> : 'No registrado'}
                  {vencida && ' · vencida'}
                </dd>
              </div>
              <div>
                <dt className="text-label text-asfalto-3">Acceso al sistema</dt>
                <dd className="font-medium">{item.tieneAcceso ? 'Habilitado' : 'Sin acceso'}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Historial de vehículos" description="Asignaciones vigentes y finalizadas." />
            {asignaciones.isPending ? (
              <div role="status" className="p-6">
                <span className="sr-only">Cargando asignaciones…</span>
                <Skeleton className="h-16 w-full" />
              </div>
            ) : asignaciones.isError ? (
              <div className="flex flex-col items-start gap-4 p-6">
                <Alert tone="error" title="No pudimos cargar las asignaciones">{asignaciones.error.message}</Alert>
                <Button variant="secondary" onClick={() => void asignaciones.refetch()}>Reintentar</Button>
              </div>
            ) : asignaciones.data.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-asfalto-3">
                <Truck aria-hidden className="size-7" />
                <p>Este conductor aún no tiene asignaciones.</p>
              </div>
            ) : (
              <ul className="divide-y divide-linea">
                {asignaciones.data.map((asignacion) => (
                  <li key={asignacion.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <Link to={`/vehiculos/${asignacion.vehiculoId}`} className="font-mono font-semibold text-asfalto underline underline-offset-2">
                        {asignacion.placa}
                      </Link>
                      <span className="text-label text-asfalto-3">
                        Desde <time dateTime={asignacion.fechaInicio}>{fechaHora.format(new Date(asignacion.fechaInicio))}</time>
                        {asignacion.fechaFin && (
                          <> · hasta <time dateTime={asignacion.fechaFin}>{fechaHora.format(new Date(asignacion.fechaFin))}</time></>
                        )}
                      </span>
                    </div>
                    <StatusChip tone={asignacion.vigente ? 'entregado' : 'neutro'} label={asignacion.vigente ? 'Vigente' : 'Finalizada'} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  )
}
