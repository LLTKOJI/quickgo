import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import { ArrowLeft, Gavel, Trophy } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { cn } from '@/lib/cn'
import { formatMoney, formatRelativeDateTime, formatWeight, shortCode } from '@/lib/format'
import { extraerMensajeError } from '../api/subastas.api'
import { useAdjudicarSubasta, useCancelarSubasta, useDirecciones, usePujas, useSubasta } from '../api/subastas.queries'
import { ESTADO_PUJA, ESTADO_SUBASTA, ordenarPujas, textoDireccion } from '../estado'
import type { PujaDetalle } from '../types'
import { ConfirmarDialog } from './ConfirmarDialog'
import { CuentaRegresiva } from './CuentaRegresiva'

/** Contratante dueño: detalle de su subasta, ofertas recibidas, adjudicar y cancelar. */
export function SubastaDetallePage() {
  const { id = '' } = useParams()
  const { state } = useLocation() as { state: { publicada?: boolean } | null }
  const subasta = useSubasta(id)
  const pujas = usePujas(id)
  const direcciones = useDirecciones()
  const adjudicar = useAdjudicarSubasta(id)
  const cancelar = useCancelarSubasta(id)
  const [porAdjudicar, setPorAdjudicar] = useState<PujaDetalle | null>(null)
  const [confirmarCancelar, setConfirmarCancelar] = useState(false)
  const [adjudicadaA, setAdjudicadaA] = useState<string | null>(null)

  const volver = (
    <ButtonLink to="/subastas" variant="ghost" className="h-10 w-fit px-3 text-label">
      <ArrowLeft aria-hidden className="size-4" /> Mis subastas
    </ButtonLink>
  )

  if (subasta.isPending) {
    return (
      <div aria-busy="true" aria-label="Cargando subasta" className="flex flex-col gap-6">
        <Skeleton className="h-10 w-2/3" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (subasta.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        {volver}
        <Alert tone="error" title="No pudimos cargar la subasta">
          {extraerMensajeError(subasta.error)}
        </Alert>
      </div>
    )
  }

  const s = subasta.data
  const chip = ESTADO_SUBASTA[s.estado]
  const abierta = s.estado === 'Abierta'
  const ofertas = pujas.isSuccess ? ordenarPujas<PujaDetalle>(pujas.data) : []
  const activas = ofertas.filter((p) => p.estado === 'Activa')
  const mejor = ofertas.find((p) => p.estado === 'Activa' || p.estado === 'Ganadora')
  const ahorro = mejor ? s.precioMaximo - mejor.monto : 0
  const origen = direcciones.isSuccess ? direcciones.data.find((d) => d.id === s.origenDireccionId) : undefined
  const destino = direcciones.isSuccess ? direcciones.data.find((d) => d.id === s.destinoDireccionId) : undefined
  const titulo = `${s.descripcion ?? s.tipoVehiculo} · ${formatWeight(s.pesoKg)}`

  return (
    <>
      <div className="flex flex-col gap-4">
        {volver}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip tone={chip.tone} label={chip.label} />
              <span className="font-mono text-label text-asfalto-3">{shortCode(s.id, 'QG-S')}</span>
            </div>
            <h1 className="font-display text-h1 text-asfalto">{titulo}</h1>
            <p className="text-body text-asfalto-2">
              {origen?.ciudadNombre ?? 'Origen'} → {destino?.ciudadNombre ?? 'Destino'} · {s.tipoVehiculo}
            </p>
          </div>
          <div className="flex flex-wrap items-stretch gap-3">
            {abierta && (
              <Button variant="danger" onClick={() => setConfirmarCancelar(true)} className="self-center">
                Cancelar subasta
              </Button>
            )}
            {abierta && <CuentaRegresiva fechaCierre={s.fechaCierre} variante="panel" className="min-w-48" />}
          </div>
        </header>
      </div>

      {state?.publicada && (
        <Alert tone="success" title="Carga publicada">
          Los transportistas ya pueden ver tu subasta y empezar a pujar.
        </Alert>
      )}
      {adjudicadaA && (
        <Alert tone="success" title="Subasta adjudicada">
          Se creó el envío en {adjudicadaA}. Las demás ofertas quedaron como perdedoras.
        </Alert>
      )}
      {s.estado === 'Vencida' && (
        <Alert tone="info" title="La subasta venció">
          Cerró el {formatRelativeDateTime(s.fechaCierre)} sin adjudicarse. Puedes publicar la carga de nuevo.
        </Alert>
      )}

      <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-3">
        <Card className="flex flex-col gap-2 p-5">
          <span className="text-overline uppercase text-asfalto-3">Tu precio máximo</span>
          <span className="font-mono text-h2 font-medium text-asfalto">
            {formatMoney(s.precioMaximo, s.monedaCodigo)}
          </span>
        </Card>
        <Card className={cn('flex flex-col gap-2 p-5', mejor && 'border-ruta/30 bg-ruta/5')}>
          <span className={cn('text-overline uppercase', mejor ? 'text-ruta' : 'text-asfalto-3')}>Mejor oferta</span>
          <span className={cn('font-mono text-h2 font-medium', mejor ? 'text-ruta' : 'text-asfalto-3')}>
            {mejor ? formatMoney(mejor.monto, s.monedaCodigo) : pujas.isSuccess ? 'Sin ofertas' : '—'}
          </span>
          {mejor && ahorro > 0 && (
            <span className="text-label font-semibold text-ruta">
              Ahorras {formatMoney(ahorro, s.monedaCodigo)} ({((ahorro / s.precioMaximo) * 100).toFixed(1)}%)
            </span>
          )}
        </Card>
        <Card className="flex flex-col gap-2 p-5">
          <span className="text-overline uppercase text-asfalto-3">Ofertas activas</span>
          <span className="font-display text-h2 text-asfalto">{pujas.isSuccess ? activas.length : '—'}</span>
          {pujas.isSuccess && <span className="text-label text-asfalto-3">de {ofertas.length} recibidas</span>}
        </Card>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader title="Detalle de la carga" />
          {direcciones.isError && (
            <QueryErrorAlert className="mx-6" title="No pudimos cargar las direcciones" message={extraerMensajeError(direcciones.error)}
              onRetry={() => void direcciones.refetch()} retrying={direcciones.isFetching} />
          )}
          <dl className="grid gap-4 p-6 text-label">
            {[
              ['Origen', origen ? textoDireccion(origen) : '—'],
              ['Destino', destino ? textoDireccion(destino) : '—'],
              ['Vehículo requerido', s.tipoVehiculo],
              ['Peso', formatWeight(s.pesoKg)],
              ['Volumen', s.volumenM3 != null ? `${s.volumenM3} m³` : '—'],
              ['Cierre', formatRelativeDateTime(s.fechaCierre)],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-overline uppercase text-asfalto-3">{label}</dt>
                <dd className="text-body text-asfalto">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card aria-labelledby="ofertas-title">
          <CardHeader
            id="ofertas-title"
            title="Ofertas"
            description="Ordenadas de menor a mayor. Gana la que adjudiques."
          />
          {pujas.isError ? (
            <div className="p-6">
              <QueryErrorAlert title="No pudimos cargar las ofertas" message={extraerMensajeError(pujas.error)}
                onRetry={() => void pujas.refetch()} retrying={pujas.isFetching} />
            </div>
          ) : pujas.isPending ? (
            <ul className="divide-y divide-linea">
              {Array.from({ length: 3 }, (_, index) => (
                <li key={index} className="flex flex-col gap-2 px-6 py-4">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-2 w-full" />
                </li>
              ))}
            </ul>
          ) : ofertas.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-card bg-papel text-asfalto-3">
                <Gavel aria-hidden className="size-6" />
              </span>
              <p className="text-body font-semibold text-asfalto">Aún no hay ofertas</p>
              <p className="max-w-sm text-label text-asfalto-3">
                {abierta ? 'Te avisaremos aquí en cuanto un transportista puje.' : 'Esta subasta cerró sin ofertas.'}
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-linea">
              {ofertas.map((puja, index) => {
                const esMejor = puja.id === mejor?.id
                const ganadora = puja.estado === 'Ganadora'
                const estadoPuja = ESTADO_PUJA[puja.estado]
                const porcentaje = Math.min(100, (puja.monto / s.precioMaximo) * 100)
                return (
                  <li
                    key={puja.id}
                    className={cn('flex flex-col gap-3 px-6 py-4', (ganadora || (abierta && esMejor)) && 'bg-ruta/5')}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-label font-medium',
                          ganadora || esMejor ? 'bg-ruta text-blanco' : 'bg-linea text-asfalto-2',
                        )}
                      >
                        {ganadora ? <Trophy className="size-4" /> : index + 1}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body font-semibold text-asfalto">
                          {puja.empresaNombre || 'Transportista'}
                        </span>
                        <span className="text-label text-asfalto-3">Conductor: {puja.conductorNombre || '—'}</span>
                      </div>
                      {puja.estado !== 'Activa' && <StatusChip tone={estadoPuja.tone} label={estadoPuja.label} />}
                      <span
                        className={cn(
                          'font-mono text-h3 font-medium',
                          puja.estado === 'Activa' || ganadora ? 'text-asfalto' : 'text-asfalto-3 line-through',
                        )}
                      >
                        {formatMoney(puja.monto, s.monedaCodigo)}
                      </span>
                      {abierta && puja.estado === 'Activa' && (
                        <Button
                          variant={esMejor ? 'primary' : 'secondary'}
                          className="h-11 px-4 text-label"
                          onClick={() => setPorAdjudicar(puja)}
                        >
                          Adjudicar
                        </Button>
                      )}
                    </div>
                    {puja.mensaje && <p className="pl-11 text-label text-asfalto-2">“{puja.mensaje}”</p>}
                    <div aria-hidden className="ml-11 h-1.5 overflow-hidden rounded-full bg-linea">
                      <div
                        className={cn('h-full rounded-full', esMejor || ganadora ? 'bg-ruta' : 'bg-asfalto-3')}
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          {ofertas.length > 0 && (
            <p className="border-t border-linea px-6 py-3 text-label text-asfalto-3">
              La barra compara cada oferta con tu precio máximo de {formatMoney(s.precioMaximo, s.monedaCodigo)}. Menor
              es mejor.
            </p>
          )}
        </Card>
      </div>

      <ConfirmarDialog
        open={porAdjudicar != null}
        title={`Adjudicar a ${porAdjudicar?.empresaNombre || 'este transportista'}`}
        confirmLabel="Adjudicar"
        loading={adjudicar.isPending}
        error={adjudicar.isError ? extraerMensajeError(adjudicar.error) : null}
        onCancel={() => {
          adjudicar.reset()
          setPorAdjudicar(null)
        }}
        onConfirm={() => {
          if (!porAdjudicar) return
          const ganador = porAdjudicar.empresaNombre || 'la empresa ganadora'
          adjudicar.mutate(
            { pujaId: porAdjudicar.id },
            {
              onSuccess: () => {
                setPorAdjudicar(null)
                setAdjudicadaA(ganador)
              },
            },
          )
        }}
      >
        {porAdjudicar && (
          <div className="flex items-center justify-between rounded-control bg-ruta/10 px-4 py-3 font-semibold text-ruta">
            <span>Monto</span>
            <span className="font-mono">{formatMoney(porAdjudicar.monto, s.monedaCodigo)}</span>
          </div>
        )}
        <p>Se cierra la subasta, se crea el envío en la empresa ganadora y las demás ofertas quedan descartadas.</p>
      </ConfirmarDialog>

      <ConfirmarDialog
        open={confirmarCancelar}
        title="¿Cancelar la subasta?"
        confirmLabel="Cancelar subasta"
        tone="danger"
        loading={cancelar.isPending}
        error={cancelar.isError ? extraerMensajeError(cancelar.error) : null}
        onCancel={() => {
          cancelar.reset()
          setConfirmarCancelar(false)
        }}
        onConfirm={() => cancelar.mutate(undefined, { onSuccess: () => setConfirmarCancelar(false) })}
      >
        <p>
          Los transportistas dejarán de verla y se descartarán {pujas.isSuccess ? `sus ${activas.length} ofertas activas` : 'las ofertas activas'}. No se puede deshacer.
        </p>
      </ConfirmarDialog>
    </>
  )
}
