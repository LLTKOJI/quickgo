import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { extraerMensajeError } from '../api/usuarios.api'
import { useActualizarUsuario, useCrearUsuario } from '../api/usuarios.queries'
import { usuarioSchema, type UsuarioFormValues } from '../schema/usuario.schema'
import type { ActualizarUsuarioRequest, CrearUsuarioRequest, Rol, Usuario } from '../types'

interface UsuarioFormDialogProps {
  usuario: Usuario | null
  roles: Rol[]
  onSaved?: (message: string) => void
  onClose: () => void
}

const CAMPOS = new Set<keyof UsuarioFormValues>([
  'primerNombre',
  'segundoNombre',
  'primerApellido',
  'segundoApellido',
  'telefono',
  'email',
  'password',
  'rolId',
])

const nullable = (value: string) => value.trim() || null

export function UsuarioFormDialog({ usuario, roles, onClose, onSaved }: UsuarioFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const crear = useCrearUsuario()
  const actualizar = useActualizarUsuario()
  const editando = usuario !== null
  const rolSoloLectura = usuario?.rol === 'Conductor'
  const guardando = crear.isPending || actualizar.isPending
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UsuarioFormValues>({
    resolver: zodResolver(usuarioSchema(editando)),
    mode: 'onChange',
    defaultValues: {
      primerNombre: usuario?.primerNombre ?? '',
      segundoNombre: usuario?.segundoNombre ?? '',
      primerApellido: usuario?.primerApellido ?? '',
      segundoApellido: usuario?.segundoApellido ?? '',
      telefono: usuario?.telefono ?? '',
      email: usuario?.email ?? '',
      password: '',
      rolId: usuario?.rolId ?? '',
    },
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    const persona = {
      primerNombre: values.primerNombre.trim(),
      segundoNombre: nullable(values.segundoNombre),
      primerApellido: values.primerApellido.trim(),
      segundoApellido: nullable(values.segundoApellido),
      telefono: nullable(values.telefono),
      rolId: rolSoloLectura ? usuario.rolId : values.rolId,
    }
    try {
      if (usuario) {
        await actualizar.mutateAsync({ id: usuario.id, request: persona satisfies ActualizarUsuarioRequest })
      } else {
        await crear.mutateAsync({
          ...persona,
          email: values.email.trim(),
          password: values.password,
        } satisfies CrearUsuarioRequest)
      }
      if (onSaved) onSaved(usuario ? 'Usuario actualizado.' : 'Usuario creado.')
      else onClose()
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (CAMPOS.has(field as keyof UsuarioFormValues)) {
            setError(field as keyof UsuarioFormValues, { message: messages[0] })
          }
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="usuario-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!guardando) onClose()
      }}
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-card border border-linea bg-blanco p-0 text-asfalto shadow-xl backdrop:bg-asfalto/60"
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="usuario-dialog-title" className="font-display text-h3">
              {editando ? 'Editar usuario' : 'Agregar usuario'}
            </h2>
            <p className="mt-1 text-label text-asfalto-3">
              {rolSoloLectura ? 'Actualiza los datos del conductor. El rol y el correo no se pueden cambiar.'
                : editando ? 'Actualiza los datos y el rol. El correo no se puede cambiar.'
                  : 'Registra una persona con acceso a QuickGo.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            disabled={guardando}
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        {errorServidor && <Alert tone="error" title="No pudimos guardar el usuario">{errorServidor}</Alert>}

        <fieldset disabled={guardando} className="grid gap-4 sm:grid-cols-2">
          <TextField label="Primer nombre" autoFocus autoComplete="given-name" maxLength={60} error={errors.primerNombre?.message} {...register('primerNombre')} />
          <TextField label="Segundo nombre" optional maxLength={60} error={errors.segundoNombre?.message} {...register('segundoNombre')} />
          <TextField label="Primer apellido" autoComplete="family-name" maxLength={60} error={errors.primerApellido?.message} {...register('primerApellido')} />
          <TextField label="Segundo apellido" optional maxLength={60} error={errors.segundoApellido?.message} {...register('segundoApellido')} />
          <TextField label="Teléfono" optional type="tel" autoComplete="tel" maxLength={30} error={errors.telefono?.message} {...register('telefono')} />
          {rolSoloLectura ? (
            <>
              <TextField label="Rol" value="Conductor" readOnly />
              <input type="hidden" {...register('rolId')} />
            </>
          ) : <SelectField
            label="Rol"
            hint={usuario ? undefined : 'Los conductores se registran desde la sección Conductores'}
            error={errors.rolId?.message}
            {...register('rolId')}
          >
            <option value="">Selecciona un rol</option>
            {roles.map((rol) => (
              <option key={rol.id} value={rol.id}>
                {rol.nombre}
              </option>
            ))}
          </SelectField>}
          {usuario ? (
            <TextField label="Email" value={usuario.email} readOnly />
          ) : (
            <>
              <TextField label="Email" type="email" autoComplete="email" maxLength={150} error={errors.email?.message} {...register('email')} />
              <TextField
                label="Contraseña temporal"
                type="password"
                autoComplete="new-password"
                hint="Mínimo 8 caracteres, con al menos una letra y un número."
                error={errors.password?.message}
                {...register('password')}
              />
            </>
          )}
        </fieldset>

        <div className="flex flex-col-reverse gap-3 border-t border-linea pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardando} disabled={!rolSoloLectura && roles.length === 0}>
            {editando ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
