import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserRound } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { initials } from '@/lib/format'
import { extraerMensajeError } from '../api/vehiculos.api'
import {
  useAsignaciones,
  useAsignarConductor,
  useConductoresActivos,
  useFinalizarAsignacion,
} from '../api/vehiculos.queries'
import { asignacionSchema, type AsignacionFormValues } from '../schema/vehiculo.schema'

interface AsignacionCardProps {
  vehiculoId: string
  /** POST /asignaciones: Admin y Despachador. */
  puedeAsignar: boolean
  deBaja: boolean
}

const fecha = (iso: string) =>
  new Intl.DateTimeFormat('es-HN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso))

/** Conductor asignado, reasignar, finalizar e historial (GET /vehiculos/{id}/asignaciones). */
export function AsignacionCard({ vehiculoId, puedeAsignar, deBaja }: AsignacionCardProps) {
  const asignaciones = useAsignaciones(vehiculoId)
  const conductores = useConductoresActivos()
  const asignar = useAsignarConductor(vehiculoId)
  const finalizar = useFinalizarAsignacion()
  const [editando, setEditando] = useState(false)
  const [confirmarFin, setConfirmarFin] = useState(false)

  const lista = [...(asignaciones.data ?? [])].sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio))
  const vigente = lista.find((a) => a.vigente || a.fechaFin == null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AsignacionFormValues>({
    resolver: zodResolver(asignacionSchema),
    defaultValues: { conductorId: '' },
  })

  const onSubmit = handleSubmit(async ({ conductorId }) => {
    try {
      await asignar.mutateAsync(conductorId)
      reset({ conductorId: '' })
      setEditando(false)
    } catch {
      // El mensaje del servidor se muestra con asignar.error.
    }
  })

  const mostrarFormulario = puedeAsignar && !deBaja && (editando || (!vigente && asignaciones.isSuccess))
  const opciones = (conductores.data ?? []).filter((c) => c.id !== vigente?.conductorId)

  return (
    <>
      <Card aria-labelledby="asignacion-title">
        <CardHeader id="asignacion-title" title="Conductor asignado" />
        <div className="flex flex-col gap-4 px-6 pb-6">
          {asignaciones.isError ? (
            <QueryErrorAlert title="No pudimos cargar las asignaciones" message={extraerMensajeError(asignaciones.error)}
              onRetry={() => void asignaciones.refetch()} retrying={asignaciones.isFetching} />
          ) : asignaciones.isPending ? (
            <Skeleton className="h-16 w-full" />
          ) : vigente ? (
            <div className="flex items-center gap-3 rounded-control bg-papel p-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-ambar font-display text-label font-bold text-asfalto">
                {initials(vigente.nombreConductor)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body font-semibold text-asfalto">{vigente.nombreConductor}</span>
                <span className="text-label text-asfalto-3">
                  Desde <span className="font-mono">{fecha(vigente.fechaInicio)}</span>
                </span>
              </div>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-label text-asfalto-3">
              <UserRound aria-hidden className="size-4" /> Sin conductor asignado.
            </p>
          )}

          {puedeAsignar && !deBaja && vigente && !editando && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" className="h-11 text-label" onClick={() => setEditando(true)}>
                Reasignar
              </Button>
              <Button variant="danger" className="h-11 text-label" onClick={() => setConfirmarFin(true)}>
                Finalizar asignación
              </Button>
            </div>
          )}

          {mostrarFormulario && (
            <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
              {asignar.isError && <Alert tone="error">{extraerMensajeError(asignar.error)}</Alert>}
              {conductores.isError && (
                <QueryErrorAlert title="No pudimos cargar los conductores activos" message={extraerMensajeError(conductores.error)}
                  onRetry={() => void conductores.refetch()} retrying={conductores.isFetching} />
              )}
              <SelectField
                label={vigente ? 'Nuevo conductor' : 'Asignar conductor'}
                placeholder={conductores.isPending ? 'Cargando conductores…' : 'Selecciona un conductor'}
                disabled={!conductores.isSuccess || opciones.length === 0}
                error={errors.conductorId?.message}
                hint={vigente ? 'La asignación actual se cierra sola al guardar.' : 'Solo conductores activos.'}
                {...register('conductorId')}
              >
                {opciones.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombreCompleto} · {c.tipoConductor === 'Interno' ? 'interno' : 'externo'}
                  </option>
                ))}
              </SelectField>
              {conductores.isSuccess && opciones.length === 0 && (
                <Alert tone="info">No hay otros conductores activos. Regístralos en Conductores.</Alert>
              )}
              <div className="flex gap-2">
                {vigente && (
                  <Button
                    variant="secondary"
                    className="h-11 text-label"
                    onClick={() => {
                      asignar.reset()
                      setEditando(false)
                    }}
                  >
                    Cancelar
                  </Button>
                )}
                <Button type="submit" className="h-11 text-label" loading={isSubmitting} disabled={!conductores.isSuccess || opciones.length === 0}>
                  {vigente ? 'Reasignar' : 'Asignar'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>

      {lista.length > 0 && (
        <Card aria-labelledby="historial-title">
          <CardHeader id="historial-title" title="Historial de asignaciones" />
          <ul className="divide-y divide-linea border-t border-linea">
            {lista.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="flex flex-col">
                  <span className="text-label font-semibold text-asfalto">{a.nombreConductor}</span>
                  <span className="font-mono text-label text-asfalto-3">
                    {fecha(a.fechaInicio)} – {a.fechaFin ? fecha(a.fechaFin) : 'hoy'}
                  </span>
                </div>
                {!a.fechaFin && <StatusChip tone="entregado" label="Actual" />}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ConfirmDialog
        open={confirmarFin}
        title="¿Finalizar la asignación?"
        confirmLabel="Finalizar"
        tone="danger"
        loading={finalizar.isPending}
        error={finalizar.isError ? extraerMensajeError(finalizar.error) : null}
        onCancel={() => {
          finalizar.reset()
          setConfirmarFin(false)
        }}
        onConfirm={() => {
          if (!vigente) return
          finalizar.mutate(vigente.id, { onSuccess: () => setConfirmarFin(false) })
        }}
      >
        <p>{vigente?.nombreConductor} dejará de estar asignado a esta unidad. Queda en el historial.</p>
      </ConfirmDialog>
    </>
  )
}
