import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft, CalendarDays, IdCard, Mail, Phone, Truck, UserRound } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip, type StatusTone } from '@/components/ui/StatusChip'
import { extraerMensajeError } from '../api/conductores.api'
import { useAsignacionesConductor, useConductor } from '../api/conductores.queries'
import type { EstadoConductor } from '../types'

const fecha = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('es-HN', { day: '2-digit', month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  )
}

const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

const tonoEstado: Record<EstadoConductor, StatusTone> = { Activo: 'entregado', Inactivo: 'neutro' }

/** /conductores/{id} — perfil e historial de asignaciones. */
export function ConductorDetallePage() {
  const { id = '' } = useParams()
  const { state } = useLocation()
  const conductor = useConductor(id)
  const asignaciones = useAsignacionesConductor(id)

  if (conductor.isPending) {
    return (
      <>
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </>
    )
  }

  if (conductor.isError) {
    return (
      <>
        <ButtonLink to="/conductores" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Conductores
        </ButtonLink>
        <Alert tone="error" title="No pudimos cargar el conductor">
          {extraerMensajeError(conductor.error)}
        </Alert>
      </>
    )
  }

  const item = conductor.data
  const vencida = item.venceLicencia < new Date().toLocaleDateString('sv-SE')

  return (
    <>
      <div className="flex flex-col gap-4">
        <ButtonLink to="/conductores" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Conductores
        </ButtonLink>
        <PageHeader
          eyebrow="Flota · Conductor"
          title={item.nombreCompleto}
          description="Información del conductor y vehículos que tiene o tuvo asignados."
          actions={<StatusChip tone={tonoEstado[item.estado]} label={item.estado} />}
        />
      </div>

      {state?.creado && <Alert tone="success">Conductor registrado.</Alert>}
      <Card>
        <CardHeader title="Información del conductor" />
        <dl className="grid gap-6 p-6 sm:grid-cols-2 xl:grid-cols-3">
          <div className="flex items-start gap-3">
            <UserRound aria-hidden className="mt-1 size-5 text-asfalto-3" />
            <div>
              <dt className="text-label text-asfalto-3">Tipo</dt>
              <dd className="font-medium text-asfalto">{item.tipoConductor}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone aria-hidden className="mt-1 size-5 text-asfalto-3" />
            <div>
              <dt className="text-label text-asfalto-3">Teléfono</dt>
              <dd className="font-medium text-asfalto">{item.telefono ?? 'No registrado'}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail aria-hidden className="mt-1 size-5 text-asfalto-3" />
            <div>
              <dt className="text-label text-asfalto-3">Email</dt>
              <dd className="font-medium text-asfalto">{item.email ?? 'No registrado'}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <IdCard aria-hidden className="mt-1 size-5 text-asfalto-3" />
            <div>
              <dt className="text-label text-asfalto-3">Licencia</dt>
              <dd className="font-mono font-medium text-asfalto">{item.licencia}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CalendarDays aria-hidden className="mt-1 size-5 text-asfalto-3" />
            <div>
              <dt className="text-label text-asfalto-3">Vencimiento de licencia</dt>
              <dd className={`font-medium ${vencida ? 'text-alerta' : 'text-asfalto'}`}>
                {fecha(item.venceLicencia)}{vencida ? ' · vencida' : ''}
              </dd>
            </div>
          </div>
          <div>
            <dt className="text-label text-asfalto-3">Acceso al sistema</dt>
            <dd className="font-medium text-asfalto">{item.tieneAcceso ? 'Habilitado' : 'No tiene acceso'}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <CardHeader title="Historial de vehículos" description="Asignaciones actuales y anteriores de este conductor." />
        {asignaciones.isError ? (
          <div className="p-6">
            <QueryErrorAlert title="No pudimos cargar el historial de vehículos" message={extraerMensajeError(asignaciones.error)}
              onRetry={() => void asignaciones.refetch()} retrying={asignaciones.isFetching} />
          </div>
        ) : asignaciones.isPending ? (
          <div className="flex flex-col gap-4 p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : asignaciones.data.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <Truck aria-hidden className="size-7 text-asfalto-3" />
            <p className="text-label text-asfalto-3">Este conductor aún no tiene asignaciones.</p>
          </div>
        ) : (
          <div className="divide-y divide-linea">
            {asignaciones.data.map((asignacion) => (
              <div key={asignacion.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div className="flex flex-col gap-1">
                  <Link to={`/vehiculos/${asignacion.vehiculoId}`} className="font-mono font-semibold text-asfalto hover:underline">
                    {asignacion.placa}
                  </Link>
                  <span className="text-label text-asfalto-3">
                    Desde {fechaHora(asignacion.fechaInicio)}
                    {asignacion.fechaFin ? ` · hasta ${fechaHora(asignacion.fechaFin)}` : ''}
                  </span>
                </div>
                <StatusChip
                  tone={asignacion.vigente ? 'entregado' : 'neutro'}
                  label={asignacion.vigente ? 'Vigente' : 'Finalizada'}
                />
              </div>
            ))}
          </div>
        )}
      </Card>

      <ButtonLink to="/conductores" variant="secondary" className="w-fit">
        Volver a conductores
      </ButtonLink>
    </>
  )
}
