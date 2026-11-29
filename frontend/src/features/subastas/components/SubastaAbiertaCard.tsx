import { ArrowRight, CircleCheck } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusChip } from '@/components/ui/StatusChip'
import { cn } from '@/lib/cn'
import { formatMoney, formatWeight } from '@/lib/format'
import type { SubastaAbierta } from '../types'
import { CuentaRegresiva } from './CuentaRegresiva'

/** Tarjeta presentacional de una subasta abierta (vista del transportista). */
export function SubastaAbiertaCard({ subasta }: { subasta: SubastaAbierta }) {
  const titulo = subasta.descripcion ?? subasta.tipoVehiculo
  const sinPujas = subasta.mejorOferta == null

  return (
    <Card className={cn('flex flex-col gap-4 p-5', subasta.yaPuje && 'border-ambar ring-1 ring-ambar')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusChip tone="pujando" label="Pujando" />
        <CuentaRegresiva fechaCierre={subasta.fechaCierre} />
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="font-display text-h3 text-asfalto">
          {titulo} · {formatWeight(subasta.pesoKg)}
        </h2>
        <p className="text-label text-asfalto-3">
          {subasta.origenCiudad || 'Origen'} → {subasta.destinoCiudad || 'Destino'}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-label">
        <div className="flex flex-col gap-1">
          <dt className="text-overline uppercase text-asfalto-3">Vehículo</dt>
          <dd className="text-asfalto">{subasta.tipoVehiculo}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-overline uppercase text-asfalto-3">Volumen</dt>
          <dd className="font-mono text-asfalto">{subasta.volumenM3 != null ? `${subasta.volumenM3} m³` : '—'}</dd>
        </div>
      </dl>

      <div className="flex items-end justify-between gap-3 rounded-control bg-papel p-3">
        <div className="flex flex-col">
          <span className="text-label text-asfalto-3">{sinPujas ? 'Sin pujas todavía' : 'Mejor oferta'}</span>
          <span className="font-mono text-h3 font-medium text-asfalto">
            {sinPujas ? '—' : formatMoney(subasta.mejorOferta!, subasta.monedaCodigo)}
          </span>
        </div>
        <div className="flex flex-col text-right">
          <span className="text-label text-asfalto-3">Precio máximo</span>
          <span className="font-mono text-label font-medium text-asfalto-2">
            {formatMoney(subasta.precioMaximo, subasta.monedaCodigo)}
          </span>
        </div>
      </div>

      {subasta.yaPuje ? (
        <p className="flex items-center gap-2 text-label font-semibold text-ambar-texto">
          <CircleCheck aria-hidden className="size-4" /> Tu empresa ya pujó en esta subasta
        </p>
      ) : (
        <p className="text-label text-asfalto-3">
          {sinPujas ? 'Sé el primero en ofertar.' : 'Gana la oferta más baja al cierre.'}
        </p>
      )}

      <ButtonLink
        to={`/subastas/${subasta.id}/pujar`}
        variant={subasta.yaPuje ? 'secondary' : 'primary'}
        fullWidth
        className="mt-auto"
      >
        {subasta.yaPuje ? 'Ver mi puja' : 'Pujar'} <ArrowRight aria-hidden className="size-5" />
      </ButtonLink>
    </Card>
  )
}
