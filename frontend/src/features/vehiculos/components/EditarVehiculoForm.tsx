import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { extraerMensajeError, toActualizarVehiculoRequest } from '../api/vehiculos.api'
import { useActualizarVehiculo } from '../api/vehiculos.queries'
import { ESTADO_VEHICULO } from '../estado'
import { editarVehiculoSchema, type EditarVehiculoFormValues } from '../schema/vehiculo.schema'
import type { Vehiculo } from '../types'

interface EditarVehiculoFormProps {
  vehiculo: Vehiculo
  onDone: () => void
}

/** PUT /vehiculos/{id}: estado (sin Baja), placa y VIN. */
export function EditarVehiculoForm({ vehiculo, onDone }: EditarVehiculoFormProps) {
  const actualizar = useActualizarVehiculo(vehiculo.id)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EditarVehiculoFormValues>({
    resolver: zodResolver(editarVehiculoSchema),
    mode: 'onChange',
    defaultValues: {
      estado: vehiculo.estado === 'Baja' ? 'Disponible' : vehiculo.estado,
      placa: vehiculo.placa,
      vin: vehiculo.vin ?? '',
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    try {
      await actualizar.mutateAsync(toActualizarVehiculoRequest(values, vehiculo))
      onDone()
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) setError('placa', { message: error.message })
        if (error.fieldErrors.placa) setError('placa', { message: error.fieldErrors.placa[0] })
        if (error.fieldErrors.vin) setError('vin', { message: error.fieldErrors.vin[0] })
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 p-6">
      {errorServidor && <Alert tone="error">{errorServidor}</Alert>}
      <SelectField
        label="Estado"
        error={errors.estado?.message}
        hint="Para retirar la unidad de la flota usa “Dar de baja”."
        {...register('estado')}
      >
        {(['Disponible', 'EnServicio', 'Mantenimiento'] as const).map((estado) => (
          <option key={estado} value={estado}>
            {ESTADO_VEHICULO[estado].label}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Placa"
          mono
          maxLength={20}
          autoComplete="off"
          className="[&_input]:uppercase"
          error={errors.placa?.message}
          {...register('placa')}
        />
        <TextField
          label="VIN"
          optional
          mono
          maxLength={50}
          autoComplete="off"
          error={errors.vin?.message}
          {...register('vin')}
        />
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onDone} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
