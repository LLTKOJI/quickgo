import { useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { usuariosKey } from '@/features/usuarios/api/usuarios.api'
import { actualizarConductor, conductorDetalleKey, conductoresKey, crearConductor, type Conductor } from '../api/conductores.api'
import { crearConductorSchema, editarConductorSchema, type CamposConductor } from '../schema/conductor.schema'

interface ConductorFormProps {
  conductor?: Conductor
  onCancel: () => void
  onSaved: (conductor: Conductor) => void
}

export function ConductorForm({ conductor, onCancel, onSaved }: ConductorFormProps) {
  const client = useQueryClient()
  const { control, register, handleSubmit, setFocus, formState: { errors } } = useForm<CamposConductor>({
    resolver: zodResolver(conductor ? editarConductorSchema : crearConductorSchema),
    defaultValues: {
      primerNombre: conductor?.primerNombre ?? '',
      segundoNombre: conductor?.segundoNombre ?? '',
      primerApellido: conductor?.primerApellido ?? '',
      segundoApellido: conductor?.segundoApellido ?? '',
      telefono: conductor?.telefono ?? '',
      licencia: conductor?.licencia ?? '',
      venceLicencia: conductor?.venceLicencia ?? '',
      estado: conductor?.estado ?? 'Activo',
      tipoConductor: conductor?.tipoConductor ?? 'Interno',
      email: '',
      password: '',
    },
  })
  useEffect(() => setFocus('primerNombre'), [setFocus])
  const tipo = useWatch({ control, name: 'tipoConductor' })
  const save = useMutation({
    mutationFn: ({ tipoConductor, estado, email, password, segundoNombre, segundoApellido, telefono, ...values }: CamposConductor) => {
      const body = {
        ...values,
        segundoNombre: segundoNombre || null,
        segundoApellido: segundoApellido || null,
        telefono: telefono || null,
      }
      return conductor
        ? actualizarConductor(conductor.id, { ...body, estado })
        : crearConductor({
            ...body,
            tipoConductor,
            email: tipoConductor === 'Interno' ? email : null,
            password: tipoConductor === 'Interno' ? password : null,
          })
    },
    onSuccess: async (guardado) => {
      client.setQueryData(conductorDetalleKey(guardado.id), guardado)
      await Promise.all([
        client.invalidateQueries({ queryKey: conductoresKey }),
        client.invalidateQueries({ queryKey: usuariosKey }),
      ])
    },
  })

  return (
    <Card>
      <CardHeader title={conductor ? `Editar a ${conductor.nombreCompleto}` : 'Datos del conductor'} />
      <form
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onSaved }))}
        className="flex flex-col gap-4 p-6"
      >
        {save.isError && <Alert tone="error" title="No pudimos guardar el conductor">{save.error.message}</Alert>}
        <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
          <TextField label="Primer nombre" error={errors.primerNombre?.message} {...register('primerNombre')} />
          <TextField label="Segundo nombre" optional error={errors.segundoNombre?.message} {...register('segundoNombre')} />
          <TextField label="Primer apellido" error={errors.primerApellido?.message} {...register('primerApellido')} />
          <TextField label="Segundo apellido" optional error={errors.segundoApellido?.message} {...register('segundoApellido')} />
          <TextField label="Teléfono" type="tel" optional error={errors.telefono?.message} {...register('telefono')} />
          <TextField label="Número de licencia" mono error={errors.licencia?.message} {...register('licencia')} />
          <TextField label="Vencimiento de la licencia" type="date" error={errors.venceLicencia?.message} {...register('venceLicencia')} />
          {conductor ? (
            <SelectField
              label="Estado del conductor"
              hint="El estado operativo no cambia el acceso de la cuenta."
              error={errors.estado?.message}
              {...register('estado')}
            >
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </SelectField>
          ) : (
            <SelectField
              label="Tipo de conductor"
              hint="Solo los conductores internos tienen cuenta de acceso."
              error={errors.tipoConductor?.message}
              {...register('tipoConductor')}
            >
              <option value="Interno">Interno</option>
              <option value="Externo">Externo</option>
            </SelectField>
          )}
          {!conductor && tipo === 'Interno' && (
            <>
              <TextField label="Correo electrónico" type="email" autoComplete="off" error={errors.email?.message} {...register('email')} />
              <TextField
                label="Contraseña inicial"
                type="password"
                autoComplete="new-password"
                hint="Al menos 8 caracteres, con una letra y un número."
                error={errors.password?.message}
                {...register('password')}
              />
            </>
          )}
        </fieldset>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={save.isPending}>Cancelar</Button>
          <Button type="submit" loading={save.isPending}>Guardar conductor</Button>
        </div>
      </form>
    </Card>
  )
}
