import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, ChevronRight, IdCard, Plus, Search, UserRound } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip, type StatusTone } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { TextField } from '@/components/ui/TextField'
import { hasRole } from '@/lib/roles'
import { getSession } from '@/lib/session'
import { extraerMensajeError } from '../api/conductores.api'
import { useConductores, useLicenciasPorVencer } from '../api/conductores.queries'
import type { Conductor, EstadoConductor, TipoConductor } from '../types'
import { ConductorForm } from './ConductorForm'

const ESTADOS: EstadoConductor[] = ['Activo', 'Inactivo']
const TIPOS: TipoConductor[] = ['Interno', 'Externo']

const fecha = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  )
}

const tonoEstado: Record<EstadoConductor, StatusTone> = { Activo: 'entregado', Inactivo: 'neutro' }

/** /conductores — Admin y Despachador. */
export function ConductoresPage() {
  const session = getSession()
  const gestiona = session?.tipoEmpresa === 'Transportista' && hasRole(session.rol, ['Admin', 'Despachador'])
  const [editor, setEditor] = useState<Conductor | null>(null)
  const [actualizado, setActualizado] = useState(false)
  const [estado, setEstado] = useState<EstadoConductor | ''>('')
  const [tipo, setTipo] = useState<TipoConductor | ''>('')
  const [busqueda, setBusqueda] = useState('')
  const filtro = useMemo(
    () => ({ ...(estado ? { estado } : {}), ...(tipo ? { tipoConductor: tipo } : {}) }),
    [estado, tipo],
  )
  const conductores = useConductores(filtro)
  const licencias = useLicenciasPorVencer(30, gestiona)

  const lista = conductores.data ?? []
  const visibles = lista.filter((conductor) => {
    const texto = `${conductor.nombreCompleto} ${conductor.licencia} ${conductor.email ?? ''}`.toLocaleLowerCase()
    return texto.includes(busqueda.trim().toLocaleLowerCase())
  })
  const activas = lista.filter((conductor) => conductor.estado === 'Activo').length

  return (
    <>
      <PageHeader
        eyebrow="Flota"
        title="Conductores"
        description={
          conductores.isSuccess
            ? `${lista.length} ${lista.length === 1 ? 'conductor' : 'conductores'} · ${activas} activos`
            : 'Administra los conductores y revisa sus licencias.'
        }
        actions={
          gestiona && (
            <ButtonLink to="/conductores/nuevo" variant="primary">
              <Plus aria-hidden className="size-5" /> Registrar conductor
            </ButtonLink>
          )
        }
      />

      {actualizado && <Alert tone="success">Conductor actualizado.</Alert>}
      {gestiona && editor && (
        <ConductorForm
          conductor={editor}
          onCancel={() => setEditor(null)}
          onSaved={() => { setEditor(null); setActualizado(true) }}
        />
      )}
      {gestiona && licencias.isError && (
        <Alert tone="error" title="No pudimos revisar las licencias">
          {extraerMensajeError(licencias.error)}
        </Alert>
      )}
      {gestiona && (licencias.data?.length ?? 0) > 0 && (
        <Alert tone={licencias.data!.some((licencia) => licencia.vencida) ? 'error' : 'info'} title="Licencias vencidas o por vencer">
          <ul className="mt-1 flex flex-col gap-1">
            {licencias.data!.slice(0, 5).map((licencia) => (
              <li key={licencia.conductorId} className="flex flex-wrap items-center gap-x-2">
                <Link to={`/conductores/${licencia.conductorId}`} className="font-medium underline">
                  {licencia.nombreCompleto}
                </Link>
                <span>· licencia {licencia.licencia}</span>
                <span>· {licencia.vencida ? 'vencida' : `vence ${fecha(licencia.venceLicencia)}`}</span>
              </li>
            ))}
            {licencias.data!.length > 5 && <li>y {licencias.data!.length - 5} más.</li>}
          </ul>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          aria-pressed={!estado}
          onClick={() => setEstado('')}
          className="flex items-center gap-4 rounded-card border border-linea bg-blanco px-5 py-4 text-left hover:border-asfalto-3"
        >
          <span className="font-display text-h2 text-asfalto">
            {conductores.isPending ? <Skeleton className="h-8 w-8" /> : lista.length}
          </span>
          <span className="text-label font-semibold text-asfalto-2">Todos</span>
        </button>
        {ESTADOS.map((opcion) => (
          <button
            key={opcion}
            type="button"
            aria-pressed={estado === opcion}
            onClick={() => setEstado(estado === opcion ? '' : opcion)}
            className="flex items-center gap-4 rounded-card border border-linea bg-blanco px-5 py-4 text-left hover:border-asfalto-3"
          >
            <span className="font-display text-h2 text-asfalto">
              {conductores.isPending ? (
                <Skeleton className="h-8 w-8" />
              ) : (
                lista.filter((conductor) => conductor.estado === opcion).length
              )}
            </span>
            <StatusChip tone={tonoEstado[opcion]} label={opcion === 'Activo' ? 'Activos' : 'Inactivos'} />
          </button>
        ))}
        <div className="flex items-end">
          <SelectField
            label="Tipo de conductor"
            placeholder="Todos los tipos"
            value={tipo}
            onChange={(event) => setTipo(event.target.value as TipoConductor | '')}
            className="w-full"
          >
            {TIPOS.map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <p className="text-label text-asfalto-3">Filtra por estado, tipo, nombre, licencia o email.</p>
        <TextField
          label="Buscar conductor"
          placeholder="Nombre, licencia o email"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          className="sm:w-80"
        />
      </div>

      <Card>
        {conductores.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar los conductores">
              {extraerMensajeError(conductores.error)}
            </Alert>
            <Button variant="secondary" onClick={() => void conductores.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : !conductores.isPending && visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-card bg-ambar-claro text-ambar-texto">
              {lista.length === 0 ? <UserRound aria-hidden className="size-6" /> : <Search aria-hidden className="size-6" />}
            </span>
            <p className="text-body font-semibold text-asfalto">
              {lista.length === 0 ? 'Aún no registras conductores' : 'Ningún conductor coincide con la búsqueda'}
            </p>
            <p className="max-w-md text-label text-asfalto-3">
              {lista.length === 0
                ? 'Registra conductores internos o externos para asignarlos a los vehículos de tu flota.'
                : 'Prueba con otro nombre, número de licencia o email.'}
            </p>
            {lista.length === 0 && gestiona && (
              <ButtonLink to="/conductores/nuevo" variant="primary">
                <Plus aria-hidden className="size-5" /> Agregar conductor
              </ButtonLink>
            )}
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Conductor</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Licencia</TableHeaderCell>
              <TableHeaderCell>Acceso</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>
                <span className="sr-only">Abrir</span>
              </TableHeaderCell>
            </TableHead>
            <TableBody>
              {conductores.isPending
                ? Array.from({ length: 5 }, (_, row) => (
                    <TableRow key={row}>
                      {Array.from({ length: 6 }, (__, column) => (
                        <TableCell key={column}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibles.map((conductor) => {
                    const vencida = conductor.venceLicencia < new Date().toLocaleDateString('sv-SE')
                    const vencePronto =
                      !vencida &&
                      (new Date(`${conductor.venceLicencia}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) /
                        86_400_000 <=
                        30
                    return (
                      <TableRow key={conductor.id}>
                        <TableCell>
                          <Link to={`/conductores/${conductor.id}`} aria-label={conductor.nombreCompleto} className="flex flex-col hover:underline">
                            <span className="font-medium text-asfalto">{conductor.nombreCompleto}</span>
                            <span className="text-label text-asfalto-3">
                              {conductor.telefono ?? conductor.email ?? 'Sin teléfono ni email'}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <IdCard aria-hidden className="size-4 text-asfalto-3" />
                            {conductor.tipoConductor}
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="flex flex-col">
                            <span className="font-mono text-label text-asfalto">{conductor.licencia}</span>
                            <span className={`text-label ${vencida || vencePronto ? 'font-semibold text-alerta' : 'text-asfalto-3'}`}>
                              {vencida ? 'Vencida' : `Vence ${fecha(conductor.venceLicencia)}`}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>{conductor.tieneAcceso ? 'Con acceso' : 'Sin acceso'}</TableCell>
                        <TableCell>
                          <StatusChip tone={tonoEstado[conductor.estado]} label={conductor.estado} />
                        </TableCell>
                        <TableCell>
                          {gestiona && (
                            <Button variant="ghost" disabled={!!editor} aria-label={`Editar a ${conductor.nombreCompleto}`}
                              onClick={() => { setActualizado(false); setEditor(conductor) }}>
                              Editar
                            </Button>
                          )}
                          <Link
                            to={`/conductores/${conductor.id}`}
                            aria-label={`Ver ${conductor.nombreCompleto}`}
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

      {gestiona && licencias.isSuccess && licencias.data.some((item) => item.vencida) && (
        <p className="flex items-center gap-2 text-label text-alerta">
          <AlertTriangle aria-hidden className="size-4" /> Hay conductores con licencia vencida.
        </p>
      )}
    </>
  )
}
