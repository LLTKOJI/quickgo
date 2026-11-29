import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, FileWarning, Plus, ShieldAlert, ShieldCheck, Truck } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { cn } from '@/lib/cn'
import { hasRole } from '@/lib/roles'
import { getSession } from '@/lib/session'
import { extraerMensajeError } from '../api/vehiculos.api'
import { useDocumentosPorVencer, useTiposVehiculo, useVehiculos } from '../api/vehiculos.queries'
import { ESTADO_VEHICULO, PROPIEDAD_LABEL, TIPO_DOCUMENTO_LABEL } from '../estado'
import type { EstadoVehiculo } from '../types'

const ESTADOS: EstadoVehiculo[] = ['Disponible', 'EnServicio', 'Mantenimiento', 'Baja']

/** /vehiculos — Admin, Despachador (gestionan) y Conductor (solo lectura). */
export function VehiculosPage() {
  const rol = getSession()?.rol ?? ''
  const gestiona = hasRole(rol, ['Admin', 'Despachador'])

  const [estado, setEstado] = useState<EstadoVehiculo | undefined>(undefined)
  const [tipoVehiculoId, setTipoVehiculoId] = useState('')

  // Una sola consulta con los de baja incluidos: los conteos y los filtros salen de ella.
  const vehiculos = useVehiculos(true, { incluirBaja: true })
  const tipos = useTiposVehiculo()
  const porVencer = useDocumentosPorVencer(30, gestiona)

  const lista = vehiculos.data ?? []
  const porTipo = tipoVehiculoId ? lista.filter((v) => v.tipoVehiculoId === tipoVehiculoId) : lista
  const visibles = porTipo
    .filter((v) => (estado ? v.estado === estado : v.estado !== 'Baja'))
    .sort((a, b) => a.placa.localeCompare(b.placa))
  const conteo = (e: EstadoVehiculo) => porTipo.filter((v) => v.estado === e).length
  const activos = lista.filter((v) => v.estado !== 'Baja')
  const propios = activos.filter((v) => v.propiedad === 'Propio').length
  const alertas = porVencer.data ?? []

  return (
    <>
      <PageHeader
        eyebrow="Flota"
        title="Vehículos"
        description={
          vehiculos.isSuccess
            ? `${activos.length} ${activos.length === 1 ? 'unidad' : 'unidades'} · ${propios} propias, ${activos.length - propios} externas`
            : 'Unidades de tu empresa, su estado y sus documentos.'
        }
        actions={
          gestiona && (
            <ButtonLink to="/vehiculos/nuevo" variant="primary">
              <Plus aria-hidden className="size-5" /> Agregar vehículo
            </ButtonLink>
          )
        }
      />

      {alertas.length > 0 && (
        <Alert tone={alertas.some((d) => d.vencido) ? 'error' : 'info'} title="Documentos por vencer en 30 días">
          <ul className="mt-1 flex flex-col gap-1">
            {alertas.slice(0, 4).map((d) => (
              <li key={d.documentoId}>
                <Link to={`/vehiculos/${d.vehiculoId}`} className="font-mono font-medium underline">
                  {d.placa}
                </Link>{' '}
                · {TIPO_DOCUMENTO_LABEL[d.tipo] ?? d.tipo}{' '}
                {d.vencido ? `venció hace ${Math.abs(d.diasRestantes)} días` : `vence en ${d.diasRestantes} días`}
              </li>
            ))}
            {alertas.length > 4 && <li>y {alertas.length - 4} más.</li>}
          </ul>
        </Alert>
      )}

      <section aria-label="Filtrar por estado" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ESTADOS.map((e) => {
          const activo = estado === e
          const chip = ESTADO_VEHICULO[e]
          return (
            <button
              key={e}
              type="button"
              aria-pressed={activo}
              onClick={() => setEstado(activo ? undefined : e)}
              className={cn(
                'flex items-center gap-4 rounded-card border bg-blanco px-5 py-4 text-left transition-colors',
                activo ? 'border-asfalto ring-1 ring-asfalto' : 'border-linea hover:border-asfalto-3',
              )}
            >
              <span className="font-display text-h2 text-asfalto">
                {vehiculos.isPending ? <Skeleton className="h-8 w-8" /> : conteo(e)}
              </span>
              <StatusChip tone={chip.tone} label={chip.label} />
            </button>
          )
        })}
      </section>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-label text-asfalto-3">
          {estado
            ? `Mostrando: ${ESTADO_VEHICULO[estado].label.toLowerCase()}. Toca la tarjeta de nuevo para quitar el filtro.`
            : 'Mostrando todos menos los dados de baja.'}
        </p>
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

      <Card>
        {vehiculos.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar los vehículos">
              {extraerMensajeError(vehiculos.error)}
            </Alert>
            <Button variant="secondary" onClick={() => void vehiculos.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : !vehiculos.isPending && visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              <Truck aria-hidden className="size-6" />
            </span>
            <p className="text-body font-semibold text-asfalto">
              {lista.length === 0 ? 'Aún no registras vehículos' : 'Ningún vehículo coincide con el filtro'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              {lista.length === 0
                ? 'Registra tu flota para asignar conductores y ver las subastas de los tipos de vehículo que tienes.'
                : 'Cambia el estado o el tipo de vehículo.'}
            </p>
            {lista.length === 0 && gestiona && (
              <ButtonLink to="/vehiculos/nuevo" variant="primary">
                <Plus aria-hidden className="size-5" /> Agregar vehículo
              </ButtonLink>
            )}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Placa</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Propiedad</TableHeaderCell>
              <TableHeaderCell>Seguro</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>
                <span className="sr-only">Abrir</span>
              </TableHeaderCell>
            </TableHead>
            <TableBody>
              {vehiculos.isPending
                ? Array.from({ length: 5 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 6 }, (__, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-full max-w-28" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibles.map((vehiculo) => {
                    const chip = ESTADO_VEHICULO[vehiculo.estado]
                    return (
                      <TableRow
                        key={vehiculo.id}
                        className={cn(!vehiculo.seguroVigente && vehiculo.estado !== 'Baja' && 'bg-alerta/5')}
                      >
                        <TableCell className="whitespace-nowrap">
                          <Link to={`/vehiculos/${vehiculo.id}`} className="flex flex-col hover:underline">
                            <span className="font-mono text-body font-medium text-asfalto">{vehiculo.placa}</span>
                            <span className="font-mono text-label text-asfalto-3">
                              {vehiculo.vin ? `VIN ${vehiculo.vin}` : 'Sin VIN'}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">{vehiculo.tipoVehiculo}</TableCell>
                        <TableCell>{PROPIEDAD_LABEL[vehiculo.propiedad]}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {vehiculo.seguroVigente ? (
                            <span className="inline-flex items-center gap-2 text-label text-ruta">
                              <ShieldCheck aria-hidden className="size-4" /> Vigente
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-2 text-label font-semibold text-alerta">
                              <ShieldAlert aria-hidden className="size-4" /> Sin seguro vigente
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusChip tone={chip.tone} label={chip.label} />
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/vehiculos/${vehiculo.id}`}
                            aria-label={`Abrir ${vehiculo.placa}`}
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

      {gestiona && porVencer.isError && (
        <p className="flex items-center gap-2 text-label text-asfalto-3">
          <FileWarning aria-hidden className="size-4" /> No pudimos revisar los documentos por vencer.
        </p>
      )}
    </>
  )
}
