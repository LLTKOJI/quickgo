import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { useClientesEnvio, useCrearEnvio, useDireccionesEnvio } from '../api/envios.queries'
import type { CrearEnvioRequest } from '../types'

const campos = new Set([
  'clienteId',
  'origenDireccionId',
  'destinoDireccionId',
  'tipoServicio',
  'fechaProgramada',
  'pesoKg',
  'volumenM3',
  'tarifa',
])

const envioSchema = z.object({
  clienteId: z.string().min(1, 'Selecciona un cliente.'),
  origenDireccionId: z.string().min(1, 'Selecciona el origen.'),
  destinoDireccionId: z.string().min(1, 'Selecciona el destino.'),
  tipoServicio: z.enum(['Carga', 'Grua', 'Maquinaria']),
  fechaProgramada: z.string()
    .min(1, 'Indica la fecha programada.')
    .refine((fecha) => new Date(fecha).getTime() > Date.now(), 'La fecha debe ser futura.'),
  pesoKg: z.number().min(1, 'El peso debe ser mayor que cero.'),
  volumenM3: z.number().positive('El volumen debe ser mayor que cero.').nullable(),
  tarifa: z.number().positive('La tarifa debe ser mayor que cero.'),
}).refine((values) => values.origenDireccionId !== values.destinoDireccionId, {
  message: 'El origen y el destino deben ser distintos.',
  path: ['destinoDireccionId'],
})

type EnvioFormData = z.infer<typeof envioSchema>

function fechaLocalFutura(): string {
  const date = new Date(Date.now() + 60 * 60 * 1000)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

function errorMensaje(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'No pudimos registrar el envío. Inténtalo de nuevo.'
}

function nombreCliente(cliente: {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
}): string {
  return [cliente.primerNombre, cliente.segundoNombre, cliente.primerApellido, cliente.segundoApellido]
    .filter(Boolean)
    .join(' ')
}

export default function EnvioNuevo() {
  const navigate = useNavigate()
  const clientes = useClientesEnvio()
  const crear = useCrearEnvio()
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EnvioFormData>({
    resolver: zodResolver(envioSchema),
    mode: 'onChange',
    defaultValues: {
      clienteId: '',
      origenDireccionId: '',
      destinoDireccionId: '',
      tipoServicio: 'Carga',
      fechaProgramada: fechaLocalFutura(),
      pesoKg: 1,
      volumenM3: null,
      tarifa: 1,
    },
  })

  const clienteId = useWatch({ control, name: 'clienteId' })
  const direcciones = useDireccionesEnvio(clienteId)

  useEffect(() => {
    setValue('origenDireccionId', '')
    setValue('destinoDireccionId', '')
  }, [clienteId, setValue])

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      const request: CrearEnvioRequest = {
        ...values,
        fechaProgramada: new Date(values.fechaProgramada).toISOString(),
      }
      const envio = await crear.mutateAsync(request)
      navigate(`/envios/${envio.id}`)
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (campos.has(field)) {
            setError(field as keyof EnvioFormData, { message: messages[0] })
          }
        }
      }
      setErrorServidor(errorMensaje(error))
    }
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <ButtonLink to="/envios" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Volver a envíos
        </ButtonLink>
        <PageHeader title="Crear envío" description="Completa los datos de la carga y su programación." />
      </div>

      {errorServidor && <Alert tone="error" title="No se pudo crear el envío">{errorServidor}</Alert>}
      {clientes.isError && <Alert tone="error" title="No se pudieron cargar los clientes">{errorMensaje(clientes.error)}</Alert>}
      {direcciones.isError && <Alert tone="error" title="No se pudieron cargar las direcciones">{errorMensaje(direcciones.error)}</Alert>}

      <form noValidate onSubmit={onSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Ruta y servicio" />
            <div className="flex flex-col gap-6 p-6">
              <SelectField
                label="Cliente"
                placeholder={clientes.isPending ? 'Cargando clientes...' : 'Selecciona un cliente'}
                disabled={clientes.isPending || clientes.isError}
                error={errors.clienteId?.message}
                {...register('clienteId')}
              >
                {(clientes.data ?? []).map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>{nombreCliente(cliente)}</option>
                ))}
              </SelectField>

              <div className="grid gap-6 sm:grid-cols-2">
                <SelectField
                  label="Dirección de origen"
                  placeholder={direcciones.isPending ? 'Cargando direcciones...' : 'Selecciona el origen'}
                  disabled={!clienteId || direcciones.isPending || direcciones.isError}
                  error={errors.origenDireccionId?.message}
                  {...register('origenDireccionId')}
                >
                  {(direcciones.data ?? []).map((direccion) => (
                    <option key={direccion.id} value={direccion.id}>
                      {[direccion.ciudadNombre, direccion.coloniaSector, direccion.callePrincipal].filter(Boolean).join(' · ')}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  label="Dirección de destino"
                  placeholder={direcciones.isPending ? 'Cargando direcciones...' : 'Selecciona el destino'}
                  disabled={!clienteId || direcciones.isPending || direcciones.isError}
                  error={errors.destinoDireccionId?.message}
                  {...register('destinoDireccionId')}
                >
                  {(direcciones.data ?? []).map((direccion) => (
                    <option key={direccion.id} value={direccion.id}>
                      {[direccion.ciudadNombre, direccion.coloniaSector, direccion.callePrincipal].filter(Boolean).join(' · ')}
                    </option>
                  ))}
                </SelectField>
              </div>

              {clienteId && !direcciones.isPending && !direcciones.isError && direcciones.data?.length === 0 && (
                <Alert tone="info">Este cliente todavía no tiene direcciones registradas.</Alert>
              )}

              <SelectField label="Tipo de servicio" error={errors.tipoServicio?.message} {...register('tipoServicio')}>
                <option value="Carga">Carga</option>
                <option value="Grua">Grúa</option>
                <option value="Maquinaria">Maquinaria</option>
              </SelectField>
            </div>
          </Card>

          <Card>
            <CardHeader title="Carga y tarifa" />
            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <TextField
                label="Peso (kg)"
                type="number"
                min={1}
                step="any"
                error={errors.pesoKg?.message}
                {...register('pesoKg', { valueAsNumber: true })}
              />
              <TextField
                label="Volumen (m³)"
                type="number"
                min={0.01}
                step="any"
                optional
                error={errors.volumenM3?.message}
                {...register('volumenM3', { setValueAs: (value) => value === '' ? null : Number(value) })}
              />
              <TextField
                label="Tarifa (HNL)"
                type="number"
                min={0.01}
                step="any"
                error={errors.tarifa?.message}
                {...register('tarifa', { valueAsNumber: true })}
              />
              <TextField
                label="Fecha programada"
                type="datetime-local"
                error={errors.fechaProgramada?.message}
                {...register('fechaProgramada')}
              />
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-8">
          <Button type="submit" fullWidth loading={isSubmitting || crear.isPending}>
            Crear envío
          </Button>
          <ButtonLink to="/envios" variant="secondary" fullWidth>
            Cancelar
          </ButtonLink>
        </aside>
      </form>
    </div>
  )
}
