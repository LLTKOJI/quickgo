import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { conductoresKey } from '@/features/conductores/api/conductores.api'
import { cuentaStepSchema } from '@/features/registro/schema/registro.schema'
import type { TipoEmpresa } from '@/features/login/types'
import { ROL_LABEL } from '@/lib/roles'
import { actualizarUsuario, crearUsuario, listarRoles, usuariosKey, type Usuario } from '../api/usuarios.api'

const baseSchema = cuentaStepSchema
  .omit({ email: true, password: true, confirmPassword: true })
  .extend({ rolId: z.guid('Selecciona un rol.') })
const editarSchema = baseSchema.extend({ email: z.string(), password: z.string() })
const crearSchema = baseSchema.extend({
  email: cuentaStepSchema.shape.email,
  password: cuentaStepSchema.shape.password,
})
type Campos = z.infer<typeof crearSchema>

interface UsuarioFormProps {
  usuario?: Usuario
  tipoEmpresa?: TipoEmpresa
  onCancel: () => void
  onSaved: (message: string) => void
}

export function UsuarioForm({ usuario, tipoEmpresa, onCancel, onSaved }: UsuarioFormProps) {
  const client = useQueryClient()
  const roles = useQuery({ queryKey: ['catalogos', 'roles'], queryFn: listarRoles })
  const opciones = (roles.data ?? []).filter(({ nombre }) =>
    nombre === 'Admin' || (tipoEmpresa === 'Transportista'
      ? nombre === 'Despachador' || nombre === 'Conductor'
      : nombre === 'Contratante'),
  )
  const { register, handleSubmit, setFocus, formState: { errors } } = useForm<Campos>({
    // La edición deja las credenciales fuera de la validación y del DTO.
    resolver: zodResolver(usuario ? editarSchema : crearSchema),
    defaultValues: {
      primerNombre: usuario?.primerNombre ?? '',
      segundoNombre: usuario?.segundoNombre ?? '',
      primerApellido: usuario?.primerApellido ?? '',
      segundoApellido: usuario?.segundoApellido ?? '',
      telefono: usuario?.telefono ?? '',
      rolId: usuario?.rolId ?? '',
      email: usuario?.email ?? '',
      password: '',
    },
  })
  useEffect(() => setFocus('primerNombre'), [setFocus])
  const save = useMutation({
    mutationFn: ({ email, password, segundoNombre, segundoApellido, telefono, ...values }: Campos) => {
      const body = {
        ...values,
        segundoNombre: segundoNombre || null,
        segundoApellido: segundoApellido || null,
        telefono: telefono || null,
      }
      return usuario ? actualizarUsuario(usuario.id, body) : crearUsuario({ ...body, email, password })
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: usuariosKey }),
        client.invalidateQueries({ queryKey: conductoresKey }),
      ])
      onSaved(usuario ? 'Usuario actualizado.' : 'Usuario creado.')
    },
  })

  return (
    <Card>
      <CardHeader title={usuario ? `Editar a ${usuario.nombreCompleto}` : 'Agregar usuario'} />
      <form noValidate onSubmit={handleSubmit((values) => save.mutate(values))} className="flex flex-col gap-4 p-6">
        {save.isError && <Alert tone="error" title="No pudimos guardar el usuario">{save.error.message}</Alert>}
        {roles.isError && (
          <Alert tone="error" title="No pudimos cargar los roles">
            {roles.error.message}{' '}
            <button type="button" className="underline" onClick={() => void roles.refetch()}>Reintentar</button>
          </Alert>
        )}
        <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
          <TextField label="Primer nombre" error={errors.primerNombre?.message} {...register('primerNombre')} />
          <TextField label="Segundo nombre" optional error={errors.segundoNombre?.message} {...register('segundoNombre')} />
          <TextField label="Primer apellido" error={errors.primerApellido?.message} {...register('primerApellido')} />
          <TextField label="Segundo apellido" optional error={errors.segundoApellido?.message} {...register('segundoApellido')} />
          <TextField label="Teléfono" type="tel" optional error={errors.telefono?.message} {...register('telefono')} />
          <SelectField
            key={roles.isSuccess ? 'listo' : 'espera'}
            label="Rol"
            placeholder={roles.isPending ? 'Cargando roles…' : 'Selecciona un rol'}
            disabled={!roles.isSuccess}
            error={errors.rolId?.message}
            {...register('rolId')}
          >
            {opciones.map(({ id, nombre }) => <option key={id} value={id}>{ROL_LABEL[nombre]}</option>)}
          </SelectField>
          {usuario ? (
            <TextField label="Correo electrónico" value={usuario.email} readOnly />
          ) : (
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
          <Button type="submit" loading={save.isPending} disabled={!roles.isSuccess}>Guardar usuario</Button>
        </div>
      </form>
    </Card>
  )
}
