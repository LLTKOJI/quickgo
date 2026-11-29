import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router'
import { ArrowLeft, IdCard, KeyRound, UserRound } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { RadioCard } from '@/components/ui/RadioCard'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { extraerMensajeError, toCrearConductorRequest } from '../api/conductores.api'
import { useCrearConductor } from '../api/conductores.queries'
import { crearConductorSchema, type CrearConductorFormValues } from '../schema/conductor.schema'

const CAMPOS = new Set<keyof CrearConductorFormValues>([
  'primerNombre',
  'segundoNombre',
  'primerApellido',
  'segundoApellido',
  'telefono',
  'email',
  'password',
  'tipoConductor',
  'licencia',
  'venceLicencia',
])

/** /conductores/nuevo — Admin y Despachador. */
export function ConductorNuevoPage() {
  const navigate = useNavigate()
  const crear = useCrearConductor()
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CrearConductorFormValues>({
    resolver: zodResolver(crearConductorSchema),
    mode: 'onChange',
    defaultValues: {
      primerNombre: '',
      segundoNombre: '',
      primerApellido: '',
      segundoApellido: '',
      telefono: '',
      email: '',
      password: '',
      tipoConductor: 'Interno',
      licencia: '',
      venceLicencia: '',
    },
  })

  const valores = useWatch({ control })
  const interno = valores.tipoConductor === 'Interno'

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      const conductor = await crear.mutateAsync(toCrearConductorRequest(values))
      navigate(`/conductores/${conductor.id}`, { state: { creado: true } })
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [serverField, messages] of Object.entries(error.fieldErrors)) {
          const field = (serverField.charAt(0).toLowerCase() + serverField.slice(1)) as keyof CrearConductorFormValues
          if (CAMPOS.has(field)) setError(field, { message: messages[0] })
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <>
      <div className="flex flex-col gap-4">
        <ButtonLink to="/conductores" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Conductores
        </ButtonLink>
        <PageHeader
          eyebrow="Flota"
          title="Agregar conductor"
          description="Los conductores internos tienen acceso al sistema. Los externos se registran sin usuario."
        />
      </div>

      <form noValidate onSubmit={onSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          {errorServidor && (
            <Alert tone="error" title="No pudimos registrar el conductor">
              {errorServidor}
            </Alert>
          )}

          <Card>
            <CardHeader title="Datos personales" />
            <div className="grid gap-5 p-6 sm:grid-cols-2">
              <TextField label="Primer nombre" autoComplete="given-name" maxLength={60} error={errors.primerNombre?.message} {...register('primerNombre')} />
              <TextField label="Segundo nombre" optional maxLength={60} error={errors.segundoNombre?.message} {...register('segundoNombre')} />
              <TextField label="Primer apellido" autoComplete="family-name" maxLength={60} error={errors.primerApellido?.message} {...register('primerApellido')} />
              <TextField label="Segundo apellido" optional maxLength={60} error={errors.segundoApellido?.message} {...register('segundoApellido')} />
              <TextField
                label="Teléfono"
                optional
                type="tel"
                autoComplete="tel"
                maxLength={30}
                error={errors.telefono?.message}
                {...register('telefono')}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Tipo de conductor" />
            <fieldset className="flex flex-col gap-3 p-6">
              <legend className="sr-only">Tipo de conductor</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <RadioCard
                  value="Interno"
                  title="Interno"
                  description="Tiene usuario y acceso al sistema."
                  icon={<KeyRound aria-hidden className="size-5" />}
                  {...register('tipoConductor')}
                />
                <RadioCard
                  value="Externo"
                  title="Externo"
                  description="No requiere email ni contraseña."
                  icon={<UserRound aria-hidden className="size-5" />}
                  {...register('tipoConductor')}
                />
              </div>
              {errors.tipoConductor && <p className="text-label font-medium text-alerta">{errors.tipoConductor.message}</p>}
              {interno && (
                <div className="grid gap-5 pt-3 sm:grid-cols-2">
                  <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    maxLength={150}
                    error={errors.email?.message}
                    {...register('email')}
                  />
                  <TextField
                    label="Contraseña temporal"
                    type="password"
                    autoComplete="new-password"
                    hint="Mínimo 8 caracteres, con al menos una letra y un número."
                    error={errors.password?.message}
                    {...register('password')}
                  />
                </div>
              )}
            </fieldset>
          </Card>

          <Card>
            <CardHeader title="Licencia de conducir" />
            <div className="grid gap-5 p-6 sm:grid-cols-2">
              <TextField label="Número de licencia" mono maxLength={50} error={errors.licencia?.message} {...register('licencia')} />
              <TextField
                label="Fecha de vencimiento"
                type="date"
                error={errors.venceLicencia?.message}
                {...register('venceLicencia')}
              />
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8">
          <p className="text-overline uppercase text-asfalto-3">Resumen</p>
          <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-card bg-asfalto text-ambar">
                <IdCard aria-hidden className="size-6" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body font-semibold text-asfalto">
                  {[valores.primerNombre, valores.segundoNombre, valores.primerApellido, valores.segundoApellido]
                    .filter(Boolean)
                    .join(' ') || 'Nuevo conductor'}
                </span>
                <span className="text-label text-asfalto-3">{interno ? 'Interno · con acceso' : 'Externo · sin acceso'}</span>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-control bg-papel p-3 text-label">
              <div>
                <dt className="text-asfalto-3">Licencia</dt>
                <dd className="font-mono font-medium text-asfalto">{valores.licencia || '—'}</dd>
              </div>
              <div>
                <dt className="text-asfalto-3">Estado inicial</dt>
                <dd className="font-medium text-ruta">Activo</dd>
              </div>
            </dl>
          </Card>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Guardar conductor
          </Button>
          <ButtonLink to="/conductores" variant="secondary" fullWidth>
            Cancelar
          </ButtonLink>
        </aside>
      </form>
    </>
  )
}
