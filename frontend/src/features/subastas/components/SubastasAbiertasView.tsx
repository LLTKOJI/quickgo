import { useState } from 'react'
import { Gavel, RefreshCw } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import { extraerMensajeError } from '../api/subastas.api'
import { useSubastasAbiertas, useTiposVehiculo } from '../api/subastas.queries'
import { SubastaAbiertaCard } from './SubastaAbiertaCard'

type Filtro = 'todas' | 'sin-pujar' | 'mias'

const FILTROS: Array<{ value: Filtro; label: string }> = [
  { value: 'todas', label: 'Abiertas' },
  { value: 'sin-pujar', label: 'Sin pujar' },
  { value: 'mias', label: 'Ya pujé' },
]

/** Transportista (Admin / Despachador): cargas publicadas por otras empresas. */
export function SubastasAbiertasView() {
  const subastas = useSubastasAbiertas()
  const tipos = useTiposVehiculo()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [tipoVehiculoId, setTipoVehiculoId] = useState('')

  const lista = subastas.data ?? []
  const porTipo = tipoVehiculoId ? lista.filter((s) => s.tipoVehiculoId === tipoVehiculoId) : lista
  const visibles = [...porTipo]
    .filter((s) => (filtro === 'mias' ? s.yaPuje : filtro === 'sin-pujar' ? !s.yaPuje : true))
    .sort((a, b) => new Date(a.fechaCierre).getTime() - new Date(b.fechaCierre).getTime())

  const conteo: Record<Filtro, number> = {
    todas: porTipo.length,
    'sin-pujar': porTipo.filter((s) => !s.yaPuje).length,
    mias: porTipo.filter((s) => s.yaPuje).length,
  }

  return (
    <>
      <PageHeader
        eyebrow="Subasta inversa"
        title="Subastas abiertas"
        description="Cargas publicadas por empresas cliente. Gana la oferta más baja al cierre."
        actions={
          <Button
            variant="secondary"
            onClick={() => void subastas.refetch()}
            loading={subastas.isFetching && !subastas.isPending}
            leadingIcon={<RefreshCw aria-hidden className="size-5" />}
          >
            Actualizar
          </Button>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div
          role="tablist"
          aria-label="Filtrar subastas"
          className="inline-flex w-fit gap-1 rounded-card bg-linea/70 p-1"
        >
          {FILTROS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filtro === value}
              onClick={() => setFiltro(value)}
              className={cn(
                'h-10 rounded-control px-4 text-label font-medium transition-colors',
                filtro === value
                  ? 'bg-blanco font-semibold text-asfalto shadow-sm'
                  : 'text-asfalto-3 hover:text-asfalto',
              )}
            >
              {label} · <span className="font-mono">{conteo[value]}</span>
            </button>
          ))}
        </div>
        <SelectField
          label="Tipo de vehículo"
          placeholder="Todos los tipos"
          value={tipoVehiculoId}
          onChange={(event) => setTipoVehiculoId(event.target.value)}
          disabled={tipos.isPending}
          className="sm:w-72"
        >
          {(tipos.data ?? []).map((tipo) => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.nombre}
            </option>
          ))}
        </SelectField>
      </div>

      {subastas.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Alert tone="error" title="No pudimos cargar las subastas">
            {extraerMensajeError(subastas.error)}
          </Alert>
          <Button variant="secondary" onClick={() => void subastas.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : subastas.isPending ? (
        <section aria-busy="true" aria-label="Cargando subastas" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} className="flex flex-col gap-4 p-5">
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-12 w-full" />
            </Card>
          ))}
        </section>
      ) : visibles.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
            <Gavel aria-hidden className="size-6" />
          </span>
          <p className="text-body font-semibold text-asfalto">
            {lista.length === 0 ? 'No hay subastas abiertas en este momento' : 'Ninguna subasta coincide con el filtro'}
          </p>
          <p className="max-w-md text-label text-asfalto-3">
            {lista.length === 0
              ? 'Solo ves cargas para los tipos de vehículo que tiene tu flota. La lista se actualiza sola cada 30 segundos.'
              : 'Prueba con otro tipo de vehículo o cambia de pestaña.'}
          </p>
        </Card>
      ) : (
        <section aria-label="Subastas" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((subasta) => (
            <SubastaAbiertaCard key={subasta.id} subasta={subasta} />
          ))}
        </section>
      )}
    </>
  )
}
