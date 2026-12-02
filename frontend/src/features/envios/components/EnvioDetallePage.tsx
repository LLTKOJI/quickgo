import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router'
import { z } from 'zod'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { api } from '@/lib/api'
import { usePermisos } from '@/lib/permisos'
import { listarConductoresActivos, listarMonedas } from '@/features/subastas/api/catalogos.api'
import { listarVehiculos } from '@/features/vehiculos/api/vehiculos.api'
import { obtenerEnvio } from '../api/envios.api'
import { enviosKeys } from '../api/envios.queries'
import { estadoVisualEnvio } from '../estado'
import { EnvioForm } from './EnvioForm'

type Cambio = { ruta: string; method?: 'PATCH' | 'POST'; body?: unknown }
type Cotizacion = { id: string; monto: number; monedaCodigo: string; validaHasta: string; aceptada: boolean; vencida: boolean }
const boton = 'rounded-control border border-linea bg-blanco px-4 py-2 font-semibold disabled:opacity-60'
const campo = 'rounded-control border border-linea bg-blanco p-2'
const asignacionSchema = z.object({
  vehiculoId: z.string().min(1, 'Selecciona un vehículo.'),
  conductorId: z.string().min(1, 'Selecciona un conductor.'),
  costoExterno: z.string().refine((v) => !v || (Number.isFinite(Number(v)) && Number(v) >= 0), 'El costo no puede ser negativo.'),
})
const cotizacionSchema = z.object({
  monto: z.string().refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, 'Ingresa un monto positivo.'),
  monedaCodigo: z.string().min(1, 'Selecciona una moneda.'),
  validaHasta: z.string().refine((v) => Date.parse(v) > Date.now(), 'La vigencia debe ser futura.'),
})

export function EnvioDetallePage({ editar = false }: { editar?: boolean }) {
  const { id = '' } = useParams()
  const [envioPorCancelar, setEnvioPorCancelar] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const asignacion = useForm({ resolver: zodResolver(asignacionSchema), mode: 'onChange',
    defaultValues: { vehiculoId: '', conductorId: '', costoExterno: '' } })
  const cotizacionForm = useForm({ resolver: zodResolver(cotizacionSchema), mode: 'onChange',
    defaultValues: { monto: '', monedaCodigo: '', validaHasta: '' } })
  const { can } = usePermisos()
  const gestiona = can('envios.gestionar')
  const puedeCambiarEstado = gestiona || can('conductor.perfil')
  const detalle = useQuery({ queryKey: enviosKeys.detalle(id), queryFn: () => obtenerEnvio(id), enabled: !!id })
  const envio = detalle.data
  const esPendiente = envio?.estado === 'Pendiente'
  const cotizable = esPendiente || envio?.estado === 'Asignado'
  const vehiculos = useQuery({ queryKey: ['envios', 'vehiculos'], queryFn: () => listarVehiculos(), enabled: gestiona && esPendiente && !editar })
  const conductores = useQuery({ queryKey: ['envios', 'conductores'], queryFn: listarConductoresActivos, enabled: gestiona && esPendiente && !editar })
  const monedas = useQuery({
    queryKey: ['envios', 'monedas'],
    queryFn: listarMonedas,
    enabled: gestiona && cotizable && !editar,
  })
  const cotizaciones = useQuery({
    queryKey: ['envios', 'cotizaciones', id],
    queryFn: () => api<Cotizacion[]>(`/envios/${id}/cotizaciones`),
    enabled: !!envio && !editar && gestiona,
  })
  const cambio = useMutation({
    mutationFn: ({ ruta, method = 'PATCH', body }: Cambio) => api(`/envios/${id}/${ruta}`, { method, body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: enviosKeys.all }),
  })

  if (!envio && detalle.error) return <p role="alert">{detalle.error.message}</p>
  if (!envio) return <p>Cargando envío…</p>
  if (editar) {
    if (!gestiona) return <p role="alert">No tienes permiso para editar envíos.</p>
    return esPendiente ? <EnvioForm key={id} envio={envio} /> : <p>Solo se pueden editar envíos pendientes.</p>
  }
  const confirmaCancelacion = envioPorCancelar === id
  const cancelando = cambio.variables?.ruta === 'cancelar'
  const error = confirmaCancelacion && cancelando ? null : cambio.error
  const unidades = vehiculos.data?.filter((vehiculo) => vehiculo.seguroVigente && vehiculo.estado !== 'Baja') ?? []

  return (
    <section className="space-y-5">
      <Link to="/envios" className="underline">Volver a envíos</Link>
      <h1 className="font-display text-3xl font-bold">Envío {id.slice(0, 8)}</h1>
      {error && <p role="alert">{error.message}</p>}
      <div className="space-y-2 rounded-control border border-linea bg-blanco p-4">
        <p><strong>Cliente:</strong> {envio.clienteNombre}</p>
        <p><strong>Estado:</strong> {estadoVisualEnvio(envio).label}</p>
        <p><strong>Ruta:</strong> {envio.origen.texto} → {envio.destino.texto}</p>
        <p><strong>Unidad y conductor:</strong> {envio.vehiculoPlaca ?? 'Sin unidad'} · {envio.conductorNombre ?? 'Sin conductor'}</p>
        <p><strong>Fecha programada:</strong> {new Date(envio.fechaProgramada).toLocaleString('es-HN')}</p>
        <div className="flex flex-wrap gap-3">
          {gestiona && esPendiente && <Link className={boton} to={`/envios/${id}/editar`}>Editar</Link>}
          {gestiona && cotizable && <button className={boton} type="button" disabled={cambio.isPending}
            onClick={() => setEnvioPorCancelar(id)}>Cancelar envío</button>}
          {puedeCambiarEstado && envio.estado === 'Asignado' && <button className={boton} type="button" disabled={cambio.isPending}
            onClick={() => cambio.mutate({ ruta: 'estado', body: { estado: 'EnCurso' } })}>Iniciar recorrido</button>}
          {(envio.estado === 'EnCurso' || envio.estado === 'Completado') && (
            <Link className={boton} to={`/seguimiento?envio=${encodeURIComponent(id)}`}>Ver mapa</Link>
          )}
          {puedeCambiarEstado && envio.estado === 'EnCurso' && (
            <button className={boton} type="button" disabled={cambio.isPending}
              onClick={() => cambio.mutate({ ruta: 'estado', body: { estado: 'Completado' } })}>Completar envío</button>
          )}
        </div>
      </div>
      {gestiona && esPendiente && (
        <form noValidate className="flex flex-wrap items-end gap-3 rounded-control border border-linea bg-blanco p-4"
          onSubmit={asignacion.handleSubmit(({ costoExterno, ...valores }) => cambio.mutate({
            ruta: 'asignar', body: { ...valores, costoExterno: costoExterno ? Number(costoExterno) : null },
           }))}>
          <h2 className="w-full font-semibold">Asignar envío</h2>
          {vehiculos.isError && (
            <QueryErrorAlert className="w-full" title="No pudimos cargar los vehículos" message={vehiculos.error.message}
              onRetry={() => void vehiculos.refetch()} retrying={vehiculos.isFetching} />
          )}
          {conductores.isError && (
            <QueryErrorAlert className="w-full" title="No pudimos cargar los conductores" message={conductores.error.message}
              onRetry={() => void conductores.refetch()} retrying={conductores.isFetching} />
          )}
          <label className="grid">Vehículo
            <select className={campo} disabled={!vehiculos.isSuccess} {...asignacion.register('vehiculoId')}>
              <option value="">{vehiculos.isPending ? 'Cargando vehículos…' : 'Selecciona'}</option>
              {unidades.map((v) => <option key={v.id} value={v.id}>{v.placa}</option>)}
            </select>
          </label>
          <label className="grid">Conductor
            <select className={campo} disabled={!conductores.isSuccess} {...asignacion.register('conductorId')}>
              <option value="">{conductores.isPending ? 'Cargando conductores…' : 'Selecciona'}</option>
              {conductores.data?.map((c) => <option key={c.id} value={c.id}>{c.nombreCompleto}</option>)}
            </select>
          </label>
          <label className="grid">Costo externo<input className={campo} {...asignacion.register('costoExterno')} type="number" min="0" step="any" /></label>
          <button className={boton} disabled={cambio.isPending || !vehiculos.isSuccess || !conductores.isSuccess || !unidades.length || !conductores.data.length}>Asignar</button>
          {!!Object.keys(asignacion.formState.errors).length && <ul role="alert" className="w-full">
            {Object.entries(asignacion.formState.errors).map(([nombre, e]) => <li key={nombre}>{e.message}</li>)}
          </ul>}
        </form>
      )}
      {gestiona && (
        <section className="space-y-3 rounded-control border border-linea bg-blanco p-4">
          <h2 className="font-semibold">Cotizaciones</h2>
          {cotizaciones.isError && (
            <QueryErrorAlert title="No pudimos cargar las cotizaciones" message={cotizaciones.error.message}
              onRetry={() => void cotizaciones.refetch()} retrying={cotizaciones.isFetching} />
          )}
          {cotizaciones.isPending && <p>Cargando cotizaciones…</p>}
          {cotizaciones.isSuccess && cotizaciones.data.length === 0 && <p>No hay cotizaciones.</p>}
          {cotizaciones.data?.map((cotizacion) => (
            <div key={cotizacion.id} className="flex flex-wrap items-center gap-3">
              <span>{cotizacion.monto} {cotizacion.monedaCodigo} · {cotizacion.aceptada ? 'Aceptada' : cotizacion.vencida ? 'Vencida' : `Válida hasta ${new Date(cotizacion.validaHasta).toLocaleString('es-HN')}`}</span>
              {gestiona && !cotizacion.aceptada && !cotizacion.vencida && !cotizaciones.data.some((c) => c.aceptada) &&
                <button type="button" className={boton} disabled={cambio.isPending}
                  onClick={() => cambio.mutate({ ruta: `cotizaciones/${cotizacion.id}/aceptar` })}>Aceptar</button>}
            </div>
          ))}
          {gestiona && cotizable && (
            <form noValidate className="flex flex-wrap items-end gap-3" onSubmit={cotizacionForm.handleSubmit((valores) => {
              cambio.mutate({ ruta: 'cotizaciones', method: 'POST', body: { monto: Number(valores.monto),
                monedaCodigo: valores.monedaCodigo, validaHasta: new Date(valores.validaHasta).toISOString() } },
              { onSuccess: () => cotizacionForm.reset() })
            })}>
              {monedas.isError && (
                <QueryErrorAlert className="w-full" title="No pudimos cargar las monedas" message={monedas.error.message}
                  onRetry={() => void monedas.refetch()} retrying={monedas.isFetching} />
              )}
              <label className="grid">Monto<input {...cotizacionForm.register('monto')} className={campo} type="number" min="0.01" step="any" /></label>
              <label className="grid">Moneda<select {...cotizacionForm.register('monedaCodigo')} className={campo} disabled={!monedas.isSuccess}>
                <option value="">{monedas.isPending ? 'Cargando monedas…' : 'Selecciona'}</option>
                {monedas.data?.map((m) => <option key={m.codigo} value={m.codigo}>{m.codigo}</option>)}
              </select></label>
              <label className="grid">Válida hasta<input {...cotizacionForm.register('validaHasta')} className={campo} type="datetime-local" /></label>
              <button className={boton} disabled={cambio.isPending || !monedas.isSuccess || !monedas.data.length}>Agregar cotización</button>
              {!!Object.keys(cotizacionForm.formState.errors).length && <ul role="alert" className="w-full">
                {Object.entries(cotizacionForm.formState.errors).map(([nombre, e]) => <li key={nombre}>{e.message}</li>)}
              </ul>}
            </form>
          )}
        </section>
      )}
      <ConfirmDialog
        open={confirmaCancelacion}
        title="¿Cancelar el envío?"
        tone="danger"
        confirmLabel="Sí, cancelar envío"
        loading={cancelando && cambio.isPending}
        error={cancelando ? cambio.error?.message : null}
        onCancel={() => {
          if (cancelando) cambio.reset()
          setEnvioPorCancelar(null)
        }}
        onConfirm={() => cambio.mutate({ ruta: 'cancelar' }, { onSuccess: () => setEnvioPorCancelar(null) })}
      >
        <p>El envío quedará cancelado y no se podrá reactivar.</p>
      </ConfirmDialog>
    </section>
  )
}
