import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { useGuardarCliente } from '../api/clientes.queries'
import type { Cliente } from '../types'

const schema = z.object({
  primerNombre: z.string().trim().min(1, 'Ingresa el primer nombre.').max(60),
  segundoNombre: z.string().trim().max(60).transform((value) => value || null),
  primerApellido: z.string().trim().min(1, 'Ingresa el primer apellido.').max(60),
  segundoApellido: z.string().trim().max(60).transform((value) => value || null),
  telefono: z.string().trim().min(1, 'Ingresa el teléfono.').max(30),
  email: z.string().trim().max(150)
    .refine((value) => !value || /^[^@]+@[^@]+$/.test(value), 'Ingresa un correo válido.')
    .transform((value) => value || null),
  tipoCliente: z.string().pipe(z.enum(['Empresa', 'Particular'], { error: 'Selecciona un tipo de cliente.' })),
})

interface ClienteFormProps {
  cliente?: Cliente
  onCancel: () => void
  onSaved: () => void
}

export function ClienteForm({ cliente, onCancel, onSaved }: ClienteFormProps) {
  const guardar = useGuardarCliente(cliente?.id)
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      primerNombre: cliente?.primerNombre ?? '',
      segundoNombre: cliente?.segundoNombre ?? '',
      primerApellido: cliente?.primerApellido ?? '',
      segundoApellido: cliente?.segundoApellido ?? '',
      telefono: cliente?.telefono ?? '',
      email: cliente?.email ?? '',
      tipoCliente: cliente?.tipoCliente ?? 'Particular',
    },
  })

  return (
    <Card>
      <CardHeader title={cliente ? 'Editar cliente' : 'Nuevo cliente'} />
      <form noValidate onSubmit={handleSubmit((body) => guardar.mutate(body, { onSuccess: onSaved }))} className="p-6">
        <fieldset disabled={guardar.isPending} className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Datos del cliente</legend>
          <TextField label="Primer nombre" autoComplete="given-name" maxLength={60} required error={errors.primerNombre?.message} {...register('primerNombre')} />
          <TextField label="Segundo nombre" autoComplete="additional-name" maxLength={60} optional error={errors.segundoNombre?.message} {...register('segundoNombre')} />
          <TextField label="Primer apellido" autoComplete="family-name" maxLength={60} required error={errors.primerApellido?.message} {...register('primerApellido')} />
          <TextField label="Segundo apellido" maxLength={60} optional error={errors.segundoApellido?.message} {...register('segundoApellido')} />
          <TextField label="Teléfono" type="tel" autoComplete="tel" maxLength={30} required error={errors.telefono?.message} {...register('telefono')} />
          <TextField label="Correo electrónico" type="email" autoComplete="email" maxLength={150} optional error={errors.email?.message} {...register('email')} />
          <SelectField label="Tipo de cliente" placeholder="Selecciona un tipo" required error={errors.tipoCliente?.message} {...register('tipoCliente')}>
            <option value="Particular">Particular</option>
            <option value="Empresa">Empresa</option>
          </SelectField>
        </fieldset>
        {guardar.isError && (
          <Alert className="mt-4" tone="error" title="No pudimos guardar el cliente">
            {guardar.error instanceof ApiError ? guardar.error.message : 'Inténtalo de nuevo.'}
          </Alert>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" disabled={guardar.isPending} onClick={onCancel}>Cancelar</Button>
          <Button type="submit" loading={guardar.isPending}>Guardar cliente</Button>
        </div>
      </form>
    </Card>
  )
}
