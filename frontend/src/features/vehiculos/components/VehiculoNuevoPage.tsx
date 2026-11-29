import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router'
import { ArrowLeft, Building2, Handshake, Truck } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { RadioCard } from '@/components/ui/RadioCard'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { formatWeight } from '@/lib/format'
import { extraerMensajeError, toCrearVehiculoRequest } from '../api/vehiculos.api'
import { useCrearVehiculo, useTiposVehiculo } from '../api/vehiculos.queries'
import { crearVehiculoSchema, normalizarPlaca, type CrearVehiculoFormValues } from '../schema/vehiculo.schema'

const CAMPOS = new Set<keyof CrearVehiculoFormValues>(['tipoVehiculoId', 'placa', 'vin', 'propiedad'])

/** /vehiculos/nuevo — Admin y Despachador. */
export function VehiculoNuevoPage() {
  const navigate = useNavigate()
  const tipos = useTiposVehiculo()
  const crear = useCrearVehiculo()
  const [errorServidor, setErrorServidor] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CrearVehiculoFormValues>({
    resolver: zodResolver(crearVehiculoSchema),
    mode: 'onChange', // Zod valida mientras se escribe (clase 16)
    defaultValues: { tipoVehiculoId: '', placa: '', vin: '', propiedad: 'Propio' },
  })

  const valores = useWatch({ control })
  const tipo = tipos.data?.find((t) => t.id === valores.tipoVehiculoId)

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      const vehiculo = await crear.mutateAsync(toCrearVehiculoRequest(values))
      navigate(`/vehiculos/${vehiculo.id}`, { state: { creado: true } })
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (CAMPOS.has(field as keyof CrearVehiculoFormValues)) {
            setError(field as keyof CrearVehiculoFormValues, { message: messages[0] })
          }
        }
        // 409 del controller: "La placa ya está registrada para esta empresa."
        if (error.status === 409) setError('placa', { message: error.message })
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <>
      <div className="flex flex-col gap-4">
        <ButtonLink to="/vehiculos" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Vehículos
        </ButtonLink>
        <PageHeader
          eyebrow="Flota"
          title="Agregar vehículo"
          description="La unidad queda Disponible. Después puedes asignarle conductor y registrar sus documentos."
        />
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        <div className="flex flex-col gap-6">
          {errorServidor && (
            <Alert tone="error" title="No pudimos registrar el vehículo">
              {errorServidor}
            </Alert>
          )}

          <Card>
            <CardHeader title="Datos de la unidad" />
            <div className="flex flex-col gap-6 p-6">
              <SelectField
                label="Tipo de vehículo"
                placeholder={tipos.isPending ? 'Cargando tipos…' : 'Selecciona un tipo'}
                disabled={tipos.isPending}
                error={errors.tipoVehiculoId?.message}
                hint={
                  tipo
                    ? `Capacidad ${formatWeight(tipo.capacidadKg)} · ${tipo.largoM} × ${tipo.anchoM} × ${tipo.altoM} m · ${tipo.volumenMaxM3} m³`
                    : 'Define en qué subastas podrá pujar tu empresa.'
                }
                {...register('tipoVehiculoId')}
              >
                {(tipos.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre} · hasta {formatWeight(t.capacidadKg)}
                  </option>
                ))}
              </SelectField>
              {tipos.isError && <Alert tone="error">{extraerMensajeError(tipos.error)}</Alert>}

              <div className="grid gap-6 sm:grid-cols-2">
                <TextField
                  label="Placa"
                  mono
                  autoComplete="off"
                  placeholder="HND-4821"
                  maxLength={20}
                  error={errors.placa?.message}
                  hint="Se guarda en mayúsculas. Debe ser única en tu empresa."
                  className="[&_input]:uppercase"
                  {...register('placa')}
                />
                <TextField
                  label="VIN"
                  optional
                  mono
                  autoComplete="off"
                  placeholder="1FUJGLDR8CLBP8821"
                  maxLength={50}
                  error={errors.vin?.message}
                  {...register('vin')}
                />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Propiedad" />
            <fieldset className="flex flex-col gap-3 p-6">
              <legend className="sr-only">Propiedad del vehículo</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <RadioCard
                  value="Propio"
                  title="Propio"
                  description="La unidad es de tu empresa."
                  icon={<Building2 aria-hidden className="size-5" />}
                  {...register('propiedad')}
                />
                <RadioCard
                  value="Externo"
                  title="Externo"
                  description="Subcontratada o de un tercero."
                  icon={<Handshake aria-hidden className="size-5" />}
                  {...register('propiedad')}
                />
              </div>
              {errors.propiedad && <p className="text-label font-medium text-alerta">{errors.propiedad.message}</p>}
            </fieldset>
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8">
          <p className="text-overline uppercase text-asfalto-3">Resumen</p>
          <Card className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-card bg-asfalto text-ambar">
                <Truck aria-hidden className="size-6" />
              </span>
              <div className="flex flex-col">
                <span className="font-mono text-h3 font-medium text-asfalto">
                  {valores.placa?.trim() ? normalizarPlaca(valores.placa) : 'Sin placa'}
                </span>
                <span className="text-label text-asfalto-3">{tipo?.nombre ?? 'Tipo sin elegir'}</span>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-control bg-papel p-3 text-label">
              <div>
                <dt className="text-asfalto-3">Propiedad</dt>
                <dd className="font-medium text-asfalto">{valores.propiedad ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-asfalto-3">Estado inicial</dt>
                <dd className="font-medium text-ruta">Disponible</dd>
              </div>
            </dl>
          </Card>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Guardar vehículo
          </Button>
          <ButtonLink to="/vehiculos" variant="secondary" fullWidth>
            Cancelar
          </ButtonLink>
        </aside>
      </form>
    </>
  )
}
