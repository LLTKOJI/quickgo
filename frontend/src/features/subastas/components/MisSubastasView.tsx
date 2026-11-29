import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Gavel, Plus } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { cn } from '@/lib/cn'
import { formatMoney, formatRelativeDateTime, formatWeight, shortCode } from '@/lib/format'
import { extraerMensajeError } from '../api/subastas.api'
import { useMisSubastas } from '../api/subastas.queries'
import { ESTADO_SUBASTA } from '../estado'
import type { EstadoSubasta } from '../types'
import { CuentaRegresiva } from './CuentaRegresiva'

const PESTANAS: Array<{ value: EstadoSubasta | undefined; label: string }> = [
  { value: undefined, label: 'Todas' },
  { value: 'Abierta', label: 'Abiertas' },
  { value: 'Adjudicada', label: 'Adjudicadas' },
  { value: 'Vencida', label: 'Vencidas' },
  { value: 'Cancelada', label: 'Canceladas' },
]

/** Contratante: cargas publicadas por su empresa. El filtro por estado lo resuelve el backend. */
export function MisSubastasView() {
  const [estado, setEstado] = useState<EstadoSubasta | undefined>(undefined)
  const subastas = useMisSubastas(estado)
  const lista = subastas.data ?? []

  // Abiertas primero (las que cierran antes); el resto, las más recientes arriba.
  const ordenadas = [...lista].sort((a, b) => {
    if (a.estado === 'Abierta' && b.estado !== 'Abierta') return -1
    if (b.estado === 'Abierta' && a.estado !== 'Abierta') return 1
    const diff = new Date(a.fechaCierre).getTime() - new Date(b.fechaCierre).getTime()
    return a.estado === 'Abierta' ? diff : -diff
  })

  return (
    <>
      <PageHeader
        eyebrow="Subasta inversa"
        title="Mis subastas"
        description="Publica una carga con tu precio máximo y elige la mejor oferta de transportistas verificados."
        actions={
          <ButtonLink to="/subastas/nueva" variant="primary">
            <Plus aria-hidden className="size-5" /> Publicar carga
          </ButtonLink>
        }
      />

      <div
        role="tablist"
        aria-label="Estado de la subasta"
        className="flex w-fit flex-wrap gap-1 rounded-card bg-linea/70 p-1"
      >
        {PESTANAS.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={estado === value}
            onClick={() => setEstado(value)}
            className={cn(
              'h-10 rounded-control px-4 text-label font-medium transition-colors',
              estado === value ? 'bg-blanco font-semibold text-asfalto shadow-sm' : 'text-asfalto-3 hover:text-asfalto',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <Card>
        {subastas.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar tus subastas">
              {extraerMensajeError(subastas.error)}
            </Alert>
            <Button variant="secondary" onClick={() => void subastas.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : !subastas.isPending && lista.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              <Gavel aria-hidden className="size-6" />
            </span>
            <p className="text-body font-semibold text-asfalto">
              {estado ? 'No hay subastas en este estado' : 'Aún no publicas cargas'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              Publica tu primera carga y recibe pujas de transportistas verificados.
            </p>
            {!estado && (
              <ButtonLink to="/subastas/nueva" variant="primary">
                <Plus aria-hidden className="size-5" /> Publicar carga
              </ButtonLink>
            )}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Carga</TableHeaderCell>
              <TableHeaderCell>Unidad requerida</TableHeaderCell>
              <TableHeaderCell className="text-right">Precio máx.</TableHeaderCell>
              <TableHeaderCell className="text-right">Pujas</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Cierre</TableHeaderCell>
              <TableHeaderCell>
                <span className="sr-only">Abrir</span>
              </TableHeaderCell>
            </TableHead>
            <TableBody>
              {subastas.isPending
                ? Array.from({ length: 4 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 7 }, (__, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-full max-w-28" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : ordenadas.map((subasta) => {
                    const chip = ESTADO_SUBASTA[subasta.estado]
                    return (
                      <TableRow key={subasta.id}>
                        <TableCell className="min-w-56">
                          <Link to={`/subastas/${subasta.id}`} className="flex flex-col hover:underline">
                            <span className="font-medium text-asfalto">
                              {subasta.descripcion ?? 'Carga sin descripción'}
                            </span>
                            <span className="text-asfalto-3">
                              <span className="font-mono">{shortCode(subasta.id, 'QG-S')}</span> ·{' '}
                              {formatWeight(subasta.pesoKg)}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{subasta.tipoVehiculo}</TableCell>
                        <TableCell className="whitespace-nowrap text-right font-mono font-medium">
                          {formatMoney(subasta.precioMaximo, subasta.monedaCodigo)}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">{subasta.totalPujas}</TableCell>
                        <TableCell>
                          <StatusChip tone={chip.tone} label={chip.label} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {subasta.estado === 'Abierta' ? (
                            <CuentaRegresiva fechaCierre={subasta.fechaCierre} />
                          ) : (
                            <span className="font-mono text-asfalto-3">
                              {formatRelativeDateTime(subasta.fechaCierre)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/subastas/${subasta.id}`}
                            aria-label={`Abrir ${subasta.descripcion ?? 'subasta'}`}
                            className="flex size-10 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel hover:text-asfalto"
                          >
                            <ChevronRight aria-hidden className="size-5" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    )
                  })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
