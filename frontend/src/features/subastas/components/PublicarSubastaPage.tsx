import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, Gavel } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { TextAreaField } from '@/components/ui/TextAreaField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { formatMoney, formatWeight } from '@/lib/format'
import { extraerMensajeError, toCrearSubastaRequest } from '../api/subastas.api'
import { useCrearSubasta, useDirecciones, useMonedas, useTiposVehiculo } from '../api/subastas.queries'
import { textoDireccion } from '../estado'
import { CAMPOS_SUBASTA, crearSubastaSchema, parseMonto, type CrearSubastaFormValues } from '../schema/subasta.schema'

/** Fecha para <input type="datetime-local"> en hora local: "2026-11-28T23:30". */
function aInputLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const CAMPOS = new Set<string>(CAMPOS_SUBASTA)

export function PublicarSubastaPage() {
  const navigate = useNavigate()
  const tipos = useTiposVehiculo()
  const monedas = useMonedas()
  const direcciones = useDirecciones()
  const crear = useCrearSubasta()
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const [ahora] = useState(() => new Date())

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CrearSubastaFormValues>({
    resolver: zodResolver(crearSubastaSchema),
    mode: 'onChange',
    defaultValues: {
      descripcion: '',
      tipoVehiculoId: '',
      origenDireccionId: '',
      destinoDireccionId: '',
      pesoKg: '',
      volumenM3: '',
      precioMaximo: '',
      monedaCodigo: 'HNL',
      fechaCierre: aInputLocal(new Date(ahora.getTime() + 24 * 3_600_000)),
    },
  })

  const valores = useWatch({ control })
  const tipo = tipos.data?.find((t) => t.id === valores.tipoVehiculoId)
  const origen = direcciones.data?.find((d) => d.id === valores.origenDireccionId)
  const destino = direcciones.data?.find((d) => d.id === valores.destinoDireccionId)
  const peso = parseMonto(valores.pesoKg)
  const precio = parseMonto(valores.precioMaximo)
  const excedeCapacidad = tipo != null && Number.isFinite(peso) && peso > tipo.capacidadKg
  const sinDirecciones = direcciones.isSuccess && direcciones.data.length < 2
  const catalogosDisponibles =
    tipos.isSuccess && tipos.data.length > 0 &&
    monedas.isSuccess && monedas.data.length > 0 &&
    direcciones.isSuccess && direcciones.data.length >= 2

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      const subasta = await crear.mutateAsync(toCrearSubastaRequest(values))
      navigate(`/subastas/${subasta.id}`, { state: { publicada: true } })
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          const nombreCampo = field.charAt(0).toLowerCase() + field.slice(1)
          if (CAMPOS.has(nombreCampo)) {
            setError(nombreCampo as keyof CrearSubastaFormValues, { message: messages[0] })
          }
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <>
      <div className="flex flex-col gap-4">
        <ButtonLink to="/subastas" variant="ghost" className="h-10 w-fit px-3 text-label">
          <ArrowLeft aria-hidden className="size-4" /> Mis subastas
        </ButtonLink>
        <PageHeader
          eyebrow="Nueva subasta"
          title="Publica tu carga"
          description="Los transportistas verificados pujarán a la baja desde tu precio máximo."
        />
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        <div className="flex flex-col gap-6">
          {errorServidor && (
            <Alert tone="error" title="No pudimos publicar la carga">
              {errorServidor}
            </Alert>
          )}

          <Card>
            <CardHeader title="¿Qué vas a mover?" />
            <div className="flex flex-col gap-6 p-6">
              <TextAreaField
                label="Descripción de la carga"
                optional
                rows={2}
                maxLength={500}
                placeholder="Ej. Granos básicos, a granel"
                error={errors.descripcion?.message}
                {...register('descripcion')}
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <TextField
                  label="Peso (kg)"
                  mono
                  inputMode="decimal"
                  placeholder="22000"
                  error={errors.pesoKg?.message}
                  hint={Number.isFinite(peso) && peso > 0 ? formatWeight(peso) : undefined}
                  {...register('pesoKg')}
                />
                <TextField
                  label="Volumen (m³)"
                  optional
                  mono
                  inputMode="decimal"
                  placeholder="68"
                  error={errors.volumenM3?.message}
                  {...register('volumenM3')}
                />
              </div>
              <SelectField
                label="Vehículo requerido"
                placeholder={tipos.isPending ? 'Cargando tipos…' : 'Selecciona un tipo de vehículo'}
                disabled={tipos.isPending || tipos.isError || tipos.data?.length === 0}
                error={errors.tipoVehiculoId?.message}
                hint={tipo ? `Capacidad hasta ${formatWeight(tipo.capacidadKg)} · ${tipo.volumenMaxM3} m³` : undefined}
                {...register('tipoVehiculoId')}
              >
                {(tipos.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre} · hasta {formatWeight(t.capacidadKg)}
                  </option>
                ))}
              </SelectField>
              {excedeCapacidad && tipo && (
                <Alert tone="info">
                  El peso supera la capacidad de un {tipo.nombre.toLowerCase()} ({formatWeight(tipo.capacidadKg)}).
                  Revisa el tipo de vehículo.
                </Alert>
              )}
              {tipos.isError && (
                <Alert tone="error" title="No pudimos cargar los vehículos">
                  {extraerMensajeError(tipos.error)}
                  <div className="mt-3">
                    <Button variant="secondary" onClick={() => void tipos.refetch()}>Reintentar</Button>
                  </div>
                </Alert>
              )}
              {tipos.isSuccess && tipos.data.length === 0 && (
                <Alert tone="info">No hay tipos de vehículo disponibles para publicar la carga.</Alert>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Ruta" description="Usa direcciones registradas por tu empresa." />
            <div className="flex flex-col gap-6 p-6">
              {sinDirecciones && (
                <Alert tone="info" title="Necesitas al menos dos direcciones">
                  Registra el punto de carga y el de entrega en{' '}
                  <Link to="/direcciones" className="font-semibold underline">
                    Direcciones
                  </Link>
                  .
                </Alert>
              )}
              <div className="grid gap-6 sm:grid-cols-2">
                <SelectField
                  label="Origen"
                  placeholder={direcciones.isPending ? 'Cargando direcciones…' : 'Selecciona el punto de carga'}
                  disabled={direcciones.isPending}
                  error={errors.origenDireccionId?.message}
                  {...register('origenDireccionId')}
                >
                  {(direcciones.data ?? []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {textoDireccion(d)}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  label="Destino"
                  placeholder={direcciones.isPending ? 'Cargando direcciones…' : 'Selecciona el punto de entrega'}
                  disabled={direcciones.isPending}
                  error={errors.destinoDireccionId?.message}
                  {...register('destinoDireccionId')}
                >
                  {(direcciones.data ?? []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {textoDireccion(d)}
                    </option>
                  ))}
                </SelectField>
              </div>
              {direcciones.isError && (
                <Alert tone="error" title="No pudimos cargar las direcciones">
                  {extraerMensajeError(direcciones.error)}
                  <div className="mt-3">
                    <Button variant="secondary" onClick={() => void direcciones.refetch()}>Reintentar</Button>
                  </div>
                </Alert>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Precio y cierre" />
            <div className="flex flex-col gap-6 p-6">
              <div className="grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <TextField
                  label="Precio máximo"
                  mono
                  inputMode="decimal"
                  placeholder="38000.00"
                  error={errors.precioMaximo?.message}
                  hint="Nadie podrá pujar por encima de este monto."
                  {...register('precioMaximo')}
                />
                <SelectField
                  label="Moneda"
                  mono
                  disabled={monedas.isPending || monedas.isError || monedas.data?.length === 0}
                  error={errors.monedaCodigo?.message}
                  {...register('monedaCodigo')}
                >
                  {(monedas.data ?? []).map((m) => (
                    <option key={m.codigo} value={m.codigo}>
                      {m.codigo} · {m.nombre}
                    </option>
                  ))}
                </SelectField>
              </div>
              {monedas.isError && (
                <Alert tone="error" title="No pudimos cargar las monedas">
                  {extraerMensajeError(monedas.error)}
                  <div className="mt-3">
                    <Button variant="secondary" onClick={() => void monedas.refetch()}>Reintentar</Button>
                  </div>
                </Alert>
              )}
              {monedas.isSuccess && monedas.data.length === 0 && (
                <Alert tone="info">No hay monedas disponibles para publicar la carga.</Alert>
              )}
              <TextField
                label="Cierre de la subasta"
                type="datetime-local"
                mono
                min={aInputLocal(ahora)}
                error={errors.fechaCierre?.message}
                hint="Si nadie puja antes del cierre, la subasta queda vencida."
                {...register('fechaCierre')}
              />
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8">
          <p className="text-overline uppercase text-asfalto-3">Así la verán los transportistas</p>
          <Card className="flex flex-col gap-4 border-ambar p-5 ring-1 ring-ambar">
            <div className="flex flex-col gap-1">
              <span className="font-display text-h3 text-asfalto">
                {valores.descripcion?.trim() || tipo?.nombre || 'Tu carga'}
                {Number.isFinite(peso) && peso > 0 ? ` · ${formatWeight(peso)}` : ''}
              </span>
              <span className="text-label text-asfalto-3">
                {origen?.ciudadNombre ?? 'Origen'} → {destino?.ciudadNombre ?? 'Destino'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-control bg-papel p-3 text-label">
              <span className="text-asfalto-3">Precio máximo</span>
              <span className="font-mono font-medium text-asfalto">
                {Number.isFinite(precio) && precio > 0 ? formatMoney(precio, valores.monedaCodigo || 'HNL') : '—'}
              </span>
            </div>
          </Card>
          <Button
            type="submit"
            fullWidth
            loading={isSubmitting}
            disabled={!catalogosDisponibles}
            leadingIcon={<Gavel aria-hidden className="size-5" />}
          >
            Publicar carga
          </Button>
          <ButtonLink to="/subastas" variant="secondary" fullWidth>
            Cancelar
          </ButtonLink>
        </aside>
      </form>
    </>
  )
}
