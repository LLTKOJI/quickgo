import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Gavel } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { TextAreaField } from '@/components/ui/TextAreaField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { formatMoney } from '@/lib/format'
import { extraerMensajeError, toCrearPujaRequest } from '../api/subastas.api'
import { useConductoresActivos, usePujar } from '../api/subastas.queries'
import { crearPujaSchema, parseMonto, type CrearPujaFormValues } from '../schema/subasta.schema'
import type { PujaResponse, SubastaAbierta } from '../types'

interface PujaFormProps {
  subasta: SubastaAbierta
  /** Mejor oferta actual (puede ser más reciente que la de la lista). */
  mejorOferta: number | null
  onPujado: (puja: PujaResponse) => void
}

export function PujaForm({ subasta, mejorOferta, onPujado }: PujaFormProps) {
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const conductores = useConductoresActivos()
  const mutation = usePujar(subasta.id)

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CrearPujaFormValues>({
    resolver: zodResolver(crearPujaSchema(subasta.precioMaximo)),
    mode: 'onChange', // Zod valida mientras se escribe (clase 16)
    defaultValues: { conductorId: '', monto: '', mensaje: '' },
  })

  const montoTexto = useWatch({ control, name: 'monto' })
  const monto = parseMonto(montoTexto)
  // El backend acepta cualquier monto ≤ precio máximo; ofertar por encima de la mejor no gana.
  const noMejora = mejorOferta != null && Number.isFinite(monto) && monto >= mejorOferta

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      const puja = await mutation.mutateAsync(toCrearPujaRequest(values))
      onPujado(puja)
    } catch (error) {
      if (error instanceof ApiError) {
        // FluentValidation llega en fieldErrors; SubastaPujaService.Invalido usa el campo como título
        // ("Monto", "ConductorId") y el mensaje en detail.
        const porCampo = Object.entries(error.fieldErrors)
        if (porCampo.length === 0 && error.status === 400) porCampo.push([error.title, [error.message]])
        for (const [campo, messages] of porCampo) {
          const field = campo.charAt(0).toLowerCase() + campo.slice(1)
          if (field === 'conductorId' || field === 'monto' || field === 'mensaje') {
            setError(field, { message: messages[0] })
          }
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  const sinConductores = conductores.isSuccess && conductores.data.length === 0

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {errorServidor && (
        <Alert tone="error" title="El servidor rechazó la puja">
          {errorServidor}
        </Alert>
      )}

      <TextField
        label={`Monto (${subasta.monedaCodigo === 'HNL' ? 'L' : subasta.monedaCodigo})`}
        mono
        inputMode="decimal"
        autoComplete="off"
        placeholder={mejorOferta != null ? String(Math.max(mejorOferta - 100, 1)) : String(subasta.precioMaximo)}
        error={errors.monto?.message}
        hint={
          mejorOferta != null
            ? `La mejor oferta actual es ${formatMoney(mejorOferta, subasta.monedaCodigo)}. Máximo ${formatMoney(subasta.precioMaximo, subasta.monedaCodigo)}.`
            : `Nadie ha pujado. El máximo es ${formatMoney(subasta.precioMaximo, subasta.monedaCodigo)}.`
        }
        {...register('monto')}
      />
      {noMejora && !errors.monto && (
        <p className="-mt-3 text-label font-medium text-ambar-texto">
          Tu oferta no es menor a la mejor actual: no irías ganando.
        </p>
      )}

      <SelectField
        label="Conductor"
        placeholder={conductores.isPending ? 'Cargando conductores…' : 'Selecciona un conductor'}
        disabled={conductores.isPending || sinConductores}
        error={errors.conductorId?.message}
        hint="Solo aparecen conductores activos de tu empresa."
        {...register('conductorId')}
      >
        {(conductores.data ?? []).map((conductor) => (
          <option key={conductor.id} value={conductor.id}>
            {conductor.nombreCompleto} · {conductor.tipoConductor === 'Interno' ? 'interno' : 'externo'}
          </option>
        ))}
      </SelectField>
      {sinConductores && <Alert tone="info">Registra al menos un conductor activo antes de pujar.</Alert>}
      {conductores.isError && <Alert tone="error">{extraerMensajeError(conductores.error)}</Alert>}

      <TextAreaField
        label="Mensaje al cliente"
        optional
        placeholder="Ej. Unidad con GPS y seguro de carga vigente."
        maxLength={500}
        error={errors.mensaje?.message}
        {...register('mensaje')}
      />

      <p className="text-label text-asfalto-3">
        Tu empresa solo puede pujar una vez por subasta. Si retiras la puja, no podrás volver a ofertar.
      </p>

      <Button
        type="submit"
        fullWidth
        loading={isSubmitting}
        disabled={sinConductores}
        leadingIcon={<Gavel aria-hidden className="size-5" />}
      >
        Enviar puja
      </Button>
    </form>
  )
}
