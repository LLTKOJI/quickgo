import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { ArrowLeft, Pencil, ShieldAlert, ShieldCheck, Truck } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { formatWeight } from '@/lib/format'
import { usePermisos } from '@/lib/permisos'
import { extraerMensajeError } from '../api/vehiculos.api'
import { useDarDeBaja, useTiposVehiculo, useVehiculo } from '../api/vehiculos.queries'
import { ESTADO_VEHICULO, PROPIEDAD_LABEL } from '../estado'
import { AsignacionCard } from './AsignacionCard'
import { DocumentosCard } from './DocumentosCard'
import { EditarVehiculoForm } from './EditarVehiculoForm'

/** /vehiculos/:id — los permisos de cada bloque siguen los roles de VehiculoController. */
export function VehiculoDetallePage() {
  const { id = '' } = useParams()
  const { state } = useLocation() as { state: { creado?: boolean } | null }
  const { can } = usePermisos()
  const esAdmin = can('flota.administrar')
  const gestiona = can('flota.gestionar')

  const vehiculo = useVehiculo(id)
  const tipos = useTiposVehiculo()
  const baja = useDarDeBaja(id)
  const [editando, setEditando] = useState(false)
  const [confirmarBaja, setConfirmarBaja] = useState(false)
  const [guardado, setGuardado] = useState(false)

  const volver = (
    <ButtonLink to="/vehiculos" variant="ghost" className="h-10 w-fit px-3 text-label">
      <ArrowLeft aria-hidden className="size-4" /> Vehículos
    </ButtonLink>
  )

  if (vehiculo.isPending) {
    return (
      <div aria-busy="true" aria-label="Cargando vehículo" className="flex flex-col gap-6">
        <Skeleton className="h-16 w-1/2" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-60 w-full" />
        </div>
      </div>
    )
  }

  if (vehiculo.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        {volver}
        <Alert tone="error" title="No pudimos cargar el vehículo">
          {extraerMensajeError(vehiculo.error)}
        </Alert>
      </div>
    )
  }

  const v = vehiculo.data
  const chip = ESTADO_VEHICULO[v.estado]
  const deBaja = v.estado === 'Baja'
  const tipo = tipos.isSuccess ? tipos.data.find((t) => t.id === v.tipoVehiculoId) : undefined

  return (
    <>
      <div className="flex flex-col gap-4">
        {volver}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-card bg-asfalto text-ambar">
              <Truck aria-hidden className="size-8" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className="font-mono text-h1 font-medium text-asfalto">{v.placa}</h1>
              <div className="flex flex-wrap gap-2">
                <StatusChip tone={chip.tone} label={chip.label} />
                <span className="rounded-full bg-linea px-3 py-1 text-label font-semibold text-asfalto-2">
                  {PROPIEDAD_LABEL[v.propiedad]}
                </span>
              </div>
            </div>
          </div>
          {!deBaja && (gestiona || esAdmin) && (
            <div className="flex flex-wrap gap-3">
              {esAdmin && (
                <Button variant="danger" onClick={() => setConfirmarBaja(true)}>
                  Dar de baja
                </Button>
              )}
              {gestiona && !editando && (
                <Button
                  variant="secondary"
                  leadingIcon={<Pencil aria-hidden className="size-4" />}
                  onClick={() => {
                    setGuardado(false)
                    setEditando(true)
                  }}
                >
                  Editar
                </Button>
              )}
            </div>
          )}
        </header>
      </div>

      {state?.creado && (
        <Alert tone="success" title="Vehículo registrado">
          Ya puedes asignarle conductor y cargar sus documentos.
        </Alert>
      )}
      {guardado && <Alert tone="success">Cambios guardados.</Alert>}
      {deBaja && (
        <Alert tone="info" title="Vehículo dado de baja">
          Ya no aparece en la flota activa, no se le pueden asignar conductores ni registrar documentos.
        </Alert>
      )}
      {!deBaja && !v.seguroVigente && (
        <Alert tone="error" title="Sin seguro vigente">
          {esAdmin ? 'Registra el seguro en Documentos.' : 'Pide a un administrador que registre el seguro.'}
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title={editando ? 'Editar vehículo' : 'Datos del vehículo'} />
            {!editando && tipos.isError && (
              <QueryErrorAlert className="mx-6 mb-4" title="No pudimos cargar los tipos de vehículo" message={extraerMensajeError(tipos.error)}
                onRetry={() => void tipos.refetch()} retrying={tipos.isFetching} />
            )}
            {editando ? (
              <EditarVehiculoForm
                vehiculo={v}
                onDone={() => {
                  setEditando(false)
                  setGuardado(true)
                }}
              />
            ) : (
              <dl className="grid gap-x-6 gap-y-4 px-6 pb-6 text-label sm:grid-cols-3">
                {[
                  ['Tipo', v.tipoVehiculo],
                  ['Capacidad', tipo ? formatWeight(tipo.capacidadKg) : '—'],
                  ['Volumen', tipo ? `${tipo.volumenMaxM3} m³` : '—'],
                  ['Medidas (L×A×A)', tipo ? `${tipo.largoM} × ${tipo.anchoM} × ${tipo.altoM} m` : '—'],
                  ['VIN', v.vin || '—'],
                  ['Propiedad', PROPIEDAD_LABEL[v.propiedad]],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1">
                    <dt className="text-overline uppercase text-asfalto-3">{label}</dt>
                    <dd
                      className={label === 'VIN' || label.startsWith('Medidas') ? 'font-mono text-body' : 'text-body'}
                    >
                      {value}
                    </dd>
                  </div>
                ))}
                <div className="flex flex-col gap-1">
                  <dt className="text-overline uppercase text-asfalto-3">Seguro</dt>
                  <dd
                    className={
                      v.seguroVigente
                        ? 'flex items-center gap-2 text-ruta'
                        : 'flex items-center gap-2 font-semibold text-alerta'
                    }
                  >
                    {v.seguroVigente ? (
                      <ShieldCheck aria-hidden className="size-4" />
                    ) : (
                      <ShieldAlert aria-hidden className="size-4" />
                    )}
                    {v.seguroVigente ? 'Vigente' : 'Sin seguro vigente'}
                  </dd>
                </div>
              </dl>
            )}
          </Card>

          {/* GET documentos: Admin y Despachador. El conductor no los ve. */}
          {gestiona && <DocumentosCard vehiculoId={v.id} puedeAgregar={esAdmin} deBaja={deBaja} />}
        </div>

        <div className="flex flex-col gap-6">
          <AsignacionCard vehiculoId={v.id} puedeAsignar={gestiona} deBaja={deBaja} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmarBaja}
        title={`¿Dar de baja ${v.placa}?`}
        confirmLabel="Dar de baja"
        tone="danger"
        loading={baja.isPending}
        error={baja.isError ? extraerMensajeError(baja.error) : null}
        onCancel={() => {
          baja.reset()
          setConfirmarBaja(false)
        }}
        onConfirm={() => baja.mutate(undefined, { onSuccess: () => setConfirmarBaja(false) })}
      >
        <p>La unidad sale de la flota activa. Sus documentos y su historial se conservan.</p>
        <p className="font-semibold text-asfalto">No se puede dar de baja si tiene envíos asignados o en curso.</p>
      </ConfirmDialog>
    </>
  )
}
