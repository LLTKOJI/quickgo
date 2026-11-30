import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowLeft, CircleCheck, TrendingDown } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { formatMoney, formatRelativeDateTime, formatWeight, shortCode } from '@/lib/format'
import { extraerMensajeError } from '../api/subastas.api'
import { useMejorOferta, useRetirarPuja, useSubastasAbiertas } from '../api/subastas.queries'
import type { PujaResponse } from '../types'
import { ConfirmarDialog } from './ConfirmarDialog'
import { CuentaRegresiva } from './CuentaRegresiva'
import { PujaForm } from './PujaForm'

export function PujarPage() {
  const { id = '' } = useParams()
  const abiertas = useSubastasAbiertas()
  const mejor = useMejorOferta(id)
  const retirar = useRetirarPuja(id)
  const [miPuja, setMiPuja] = useState<PujaResponse | null>(null)
  const [confirmarRetiro, setConfirmarRetiro] = useState(false)
  const [retiroConfirmado, setRetirada] = useState(false)

  const subasta = abiertas.data?.find((s) => s.id === id)
  const mejorOferta = mejor.data?.monto ?? subasta?.mejorOferta ?? null
  const yaPuje = Boolean(subasta?.yaPuje || miPuja)
  const retirada = retiroConfirmado || subasta?.estadoMiPuja === 'Retirada'

  const volver = (
    <ButtonLink to="/subastas" variant="ghost" className="h-10 w-fit px-3 text-label">
      <ArrowLeft aria-hidden className="size-4" /> Subastas abiertas
    </ButtonLink>
  )

  if (abiertas.isPending) {
    return (
      <div aria-busy="true" aria-label="Cargando subasta" className="flex flex-col gap-6">
        <Skeleton className="h-10 w-2/3" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    )
  }

  if (abiertas.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        {volver}
        <Alert tone="error" title="No pudimos cargar la subasta">
          {extraerMensajeError(abiertas.error)}
        </Alert>
      </div>
    )
  }

  if (!subasta) {
    return (
      <div className="flex flex-col items-start gap-4">
        {volver}
        <Alert tone="info" title="Esta subasta ya no está abierta">
          Puede que haya cerrado o que el cliente la haya adjudicado o cancelado.
        </Alert>
      </div>
    )
  }

  const titulo = `${subasta.descripcion ?? subasta.tipoVehiculo} · ${formatWeight(subasta.pesoKg)}`
  const voyGanando = mejor.data?.esMia ?? false

  return (
    <>
      <div className="flex flex-col gap-4">
        {volver}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip tone="pujando" label="Pujando" />
              <span className="rounded-full bg-linea px-3 py-1 text-label font-semibold text-asfalto-2">
                Subasta inversa
              </span>
              <span className="font-mono text-label text-asfalto-3">{shortCode(subasta.id, 'QG-S')}</span>
            </div>
            <h1 className="font-display text-h1 text-asfalto">{titulo}</h1>
            <p className="text-body text-asfalto-2">
              {subasta.origenCiudad} → {subasta.destinoCiudad} · gana la puja más baja
            </p>
          </div>
          <CuentaRegresiva fechaCierre={subasta.fechaCierre} variante="panel" className="sm:min-w-52" />
        </header>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Detalle de la carga" />
          <div className="flex flex-col gap-5 p-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-label">
              {[
                ['Origen', subasta.origenCiudad || '—'],
                ['Destino', subasta.destinoCiudad || '—'],
                ['Carga', subasta.descripcion ?? 'Sin descripción'],
                ['Peso', formatWeight(subasta.pesoKg)],
                ['Vehículo requerido', subasta.tipoVehiculo],
                ['Volumen', subasta.volumenM3 != null ? `${subasta.volumenM3} m³` : '—'],
                ['Cierre', formatRelativeDateTime(subasta.fechaCierre)],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col gap-1">
                  <dt className="text-overline uppercase text-asfalto-3">{label}</dt>
                  <dd className="text-body text-asfalto">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between gap-4 rounded-control bg-ambar-claro px-4 py-3">
              <span className="text-label font-medium text-ambar-texto">Precio máximo del cliente</span>
              <span className="font-mono text-h3 font-medium text-asfalto">
                {formatMoney(subasta.precioMaximo, subasta.monedaCodigo)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-control bg-papel px-4 py-3">
              <span className="flex items-center gap-2 text-label font-medium text-asfalto-2">
                <TrendingDown aria-hidden className="size-4" /> Mejor oferta actual
              </span>
              <span className="font-mono text-h3 font-medium text-asfalto">
                {mejorOferta != null ? formatMoney(mejorOferta, subasta.monedaCodigo) : 'Sin pujas'}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={yaPuje || retirada ? 'Tu puja' : 'Enviar puja'}
            description={yaPuje || retirada ? undefined : 'Ofrece un monto menor a la mejor oferta para ir ganando.'}
          />
          <div className="flex flex-col gap-5 p-6">
            {retirada ? (
              <Alert tone="info" title="Retiraste tu puja">
                Tu empresa ya no puede volver a pujar en esta subasta.
              </Alert>
            ) : yaPuje ? (
              <>
                {miPuja && (
                  <Alert tone="success" title="Puja enviada">
                    Ofertaste <span className="font-mono">{formatMoney(miPuja.monto, subasta.monedaCodigo)}</span>.
                  </Alert>
                )}
                <div
                  className={
                    voyGanando
                      ? 'flex flex-col gap-1 rounded-control bg-ruta/10 px-4 py-4 text-ruta'
                      : 'flex flex-col gap-1 rounded-control bg-alerta/10 px-4 py-4 text-alerta'
                  }
                >
                  <span className="flex items-center gap-2 text-body font-semibold">
                    <CircleCheck aria-hidden className="size-5" />
                    {voyGanando ? 'Vas ganando' : 'Te superaron'}
                  </span>
                  <span className="text-label text-asfalto-2">
                    {voyGanando
                      ? 'Tu oferta es la más baja. Si nadie la mejora antes del cierre, el cliente podrá adjudicártela.'
                      : `La mejor oferta es ${mejorOferta != null ? formatMoney(mejorOferta, subasta.monedaCodigo) : '—'} y no es de tu empresa.`}
                  </span>
                </div>
                <Button variant="danger" onClick={() => setConfirmarRetiro(true)}>
                  Retirar mi puja
                </Button>
              </>
            ) : (
              <PujaForm subasta={subasta} mejorOferta={mejorOferta} onPujado={setMiPuja} />
            )}
          </div>
        </Card>
      </div>

      <ConfirmarDialog
        open={confirmarRetiro}
        title="¿Retirar tu puja?"
        confirmLabel="Retirar puja"
        tone="danger"
        loading={retirar.isPending}
        error={retirar.isError ? extraerMensajeError(retirar.error) : null}
        onCancel={() => {
          retirar.reset()
          setConfirmarRetiro(false)
        }}
        onConfirm={() =>
          retirar.mutate(undefined, {
            onSuccess: () => {
              setConfirmarRetiro(false)
              setMiPuja(null)
              setRetirada(true)
            },
          })
        }
      >
        <p>Tu oferta dejará de competir en esta subasta.</p>
        <p className="font-semibold text-asfalto">No podrás volver a pujar en esta subasta.</p>
      </ConfirmarDialog>
    </>
  )
}
