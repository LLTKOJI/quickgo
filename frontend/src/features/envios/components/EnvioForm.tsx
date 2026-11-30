import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { api } from '@/lib/api'
import { listarDirecciones } from '@/features/subastas/api/catalogos.api'
import { enviosKeys } from '../api/envios.queries'
import type { Envio } from '../types'

const numero = (minimo: number) => z.string().trim().min(1, 'Ingresa un número.').refine(
  (valor) => Number.isFinite(Number(valor)) && Number(valor) >= minimo,
  'El valor no está en el rango permitido.',
)
const schema = z.object({
  clienteId: z.string().min(1, 'Selecciona un cliente.'),
  origenDireccionId: z.string().min(1, 'Selecciona el origen.'),
  destinoDireccionId: z.string().min(1, 'Selecciona el destino.'),
  tipoServicio: z.enum(['Carga', 'Grua', 'Maquinaria']),
  fechaProgramada: z.string().refine((valor) => Number.isFinite(Date.parse(valor)), 'Ingresa una fecha válida.'),
  pesoKg: numero(0).refine((valor) => Number(valor) > 0, 'El peso debe ser mayor que cero.'),
  volumenM3: z.string().refine((valor) => !valor || (Number.isFinite(Number(valor)) && Number(valor) > 0), 'Ingresa un volumen positivo.'),
  tarifa: numero(0),
}).refine((valores) => valores.origenDireccionId !== valores.destinoDireccionId, {
  path: ['destinoDireccionId'], message: 'El destino debe ser distinto del origen.',
})

type Valores = z.infer<typeof schema>
type Cliente = { id: string; primerNombre: string; primerApellido: string }
const campo = 'w-full rounded-control border border-linea bg-blanco p-2'

function fechaLocal(valor?: string) {
  if (!valor) return ''
  const fecha = new Date(valor)
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function EnvioForm({ envio }: { envio?: Envio }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const clientes = useQuery({ queryKey: ['envios', 'clientes'], queryFn: () => api<Cliente[]>('/clientes') })
  const direcciones = useQuery({ queryKey: ['envios', 'direcciones'], queryFn: listarDirecciones })
  const { register, handleSubmit, formState: { errors } } = useForm<Valores>({
    resolver: zodResolver(schema), mode: 'onChange',
    defaultValues: {
      clienteId: envio?.clienteId ?? '', origenDireccionId: envio?.origenDireccionId ?? '',
      destinoDireccionId: envio?.destinoDireccionId ?? '', tipoServicio: envio?.tipoServicio ?? 'Carga',
      fechaProgramada: fechaLocal(envio?.fechaProgramada), pesoKg: envio?.pesoKg?.toString() ?? '',
      volumenM3: envio?.volumenM3?.toString() ?? '', tarifa: envio?.tarifa?.toString() ?? '',
    },
  })
  const guardar = useMutation({
    mutationFn: (v: Valores) => api<Envio>(envio ? `/envios/${envio.id}` : '/envios', {
      method: envio ? 'PUT' : 'POST',
      body: { ...v, fechaProgramada: new Date(v.fechaProgramada).toISOString(), pesoKg: Number(v.pesoKg),
        volumenM3: v.volumenM3 ? Number(v.volumenM3) : null, tarifa: Number(v.tarifa) },
    }),
    onSuccess: async (resultado) => {
      await queryClient.invalidateQueries({ queryKey: enviosKeys.all })
      navigate(`/envios/${resultado.id}`, { replace: true })
    },
  })
  const error = clientes.error ?? direcciones.error ?? guardar.error
  return (
    <section className="space-y-4">
      <Link to={envio ? `/envios/${envio.id}` : '/envios'} className="underline">Volver</Link>
      <h1 className="font-display text-3xl font-bold">{envio ? 'Editar envío' : 'Nuevo envío'}</h1>
      {error && <p role="alert">{error.message}</p>}
      {!clientes.isPending && !clientes.data?.length && <Link className="underline" to="/clientes">Registra un cliente para continuar.</Link>}
      {!direcciones.isPending && (direcciones.data?.length ?? 0) < 2 && <Link className="block underline" to="/direcciones">Registra dos direcciones distintas.</Link>}
      <form noValidate className="grid max-w-3xl gap-4 rounded-control border border-linea bg-blanco p-5 sm:grid-cols-2"
        onSubmit={handleSubmit((valores) => guardar.mutate(valores))}>
        <label>Cliente
          <select className={campo} {...register('clienteId')}><option value="">Selecciona</option>
            {clientes.data?.map((c) => <option key={c.id} value={c.id}>{c.primerNombre} {c.primerApellido}</option>)}
          </select>
        </label>
        <label>Servicio
          <select className={campo} {...register('tipoServicio')}><option>Carga</option><option value="Grua">Grúa</option><option>Maquinaria</option></select>
        </label>
        {(['origenDireccionId', 'destinoDireccionId'] as const).map((nombre) => (
          <label key={nombre}>{nombre === 'origenDireccionId' ? 'Origen' : 'Destino'}
            <select className={campo} {...register(nombre)}><option value="">Selecciona</option>
              {direcciones.data?.map((d) => <option key={d.id} value={d.id}>{d.callePrincipal} · {d.ciudadNombre}</option>)}
            </select>
          </label>
        ))}
        <label>Fecha programada<input className={campo} type="datetime-local" {...register('fechaProgramada')} /></label>
        <label>Peso (kg)<input className={campo} type="number" step="any" {...register('pesoKg')} /></label>
        <label>Volumen (m³)<input className={campo} type="number" step="any" {...register('volumenM3')} /></label>
        <label>Tarifa<input className={campo} type="number" step="any" {...register('tarifa')} /></label>
        {!!Object.keys(errors).length && <ul role="alert" className="sm:col-span-2">
          {Object.entries(errors).map(([nombre, e]) => <li key={nombre}>{e.message}</li>)}
        </ul>}
        <button type="submit" disabled={guardar.isPending || clientes.isPending || direcciones.isPending}
          className="w-fit rounded-control bg-ambar px-4 py-2 font-semibold disabled:opacity-60">
          {guardar.isPending ? 'Guardando…' : 'Guardar envío'}
        </button>
      </form>
    </section>
  )
}
