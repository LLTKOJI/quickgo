import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { extraerMensajeError } from '../api/contactos.api'
import { useActualizarContacto, useCrearContacto } from '../api/contactos.queries'
import { contactoSchema, type ContactoFormValues } from '../schema/contacto.schema'
import type { Contacto, ContactoRequest } from '../types'

interface ContactoFormDialogProps {
  contacto: Contacto | null
  onClose: () => void
}

const CAMPOS = new Set<keyof ContactoFormValues>(['nombreCompleto', 'cargo', 'telefono', 'email'])

export function ContactoFormDialog({ contacto, onClose }: ContactoFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const crear = useCrearContacto()
  const actualizar = useActualizarContacto()
  const editando = contacto !== null
  const guardando = crear.isPending || actualizar.isPending
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ContactoFormValues>({
    resolver: zodResolver(contactoSchema),
    mode: 'onChange',
    defaultValues: {
      nombreCompleto: contacto?.nombreCompleto ?? '',
      cargo: contacto?.cargo ?? '',
      telefono: contacto?.telefono ?? '',
      email: contacto?.email ?? '',
    },
  })

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    const request: ContactoRequest = {
      nombreCompleto: values.nombreCompleto.trim(),
      cargo: values.cargo.trim() || null,
      telefono: values.telefono.trim(),
      email: values.email.trim().toLowerCase(),
    }

    try {
      if (contacto) {
        await actualizar.mutateAsync({ id: contacto.id, request })
      } else {
        await crear.mutateAsync(request)
      }
      onClose()
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          const nombreCampo = field.charAt(0).toLowerCase() + field.slice(1)
          if (CAMPOS.has(nombreCampo as keyof ContactoFormValues)) {
            setError(nombreCampo as keyof ContactoFormValues, { message: messages[0] })
          }
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="contacto-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!guardando) onClose()
      }}
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-card border border-linea bg-blanco p-0 text-asfalto shadow-xl backdrop:bg-asfalto/60"
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="contacto-dialog-title" className="font-display text-h3">
              {editando ? 'Editar contacto' : 'Agregar contacto'}
            </h2>
            <p className="mt-1 text-label text-asfalto-3">
              Registra a una persona de contacto de tu empresa.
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

        {errorServidor && <Alert tone="error" title="No pudimos guardar el contacto">{errorServidor}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nombre completo" autoComplete="name" maxLength={120} error={errors.nombreCompleto?.message} {...register('nombreCompleto')} />
          <TextField label="Cargo" optional maxLength={80} error={errors.cargo?.message} {...register('cargo')} />
          <TextField label="Teléfono" type="tel" autoComplete="tel" maxLength={30} error={errors.telefono?.message} {...register('telefono')} />
          <TextField label="Correo electrónico" type="email" autoComplete="email" maxLength={150} error={errors.email?.message} {...register('email')} />
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-linea pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardando}>
            {editando ? 'Guardar cambios' : 'Agregar contacto'}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
