import { z } from 'zod'

const nombre = (campo: string) =>
  z.string().trim().min(1, `${campo} es obligatorio.`).max(60, `${campo} no puede tener más de 60 caracteres.`)

const opcional = z.string().trim().max(60, 'No puede tener más de 60 caracteres.')

const baseSchema = z.object({
  primerNombre: nombre('El primer nombre'),
  segundoNombre: opcional,
  primerApellido: nombre('El primer apellido'),
  segundoApellido: opcional,
  telefono: z.string().trim().max(30, 'El teléfono no puede tener más de 30 caracteres.'),
  email: z.string().trim().max(150, 'El email no puede tener más de 150 caracteres.'),
  password: z.string(),
  rolId: z.string().min(1, 'Selecciona un rol.'),
})

export const usuarioSchema = (editar: boolean) =>
  baseSchema.superRefine((values, context) => {
    if (editar) return

    if (!z.email().safeParse(values.email).success) {
      context.addIssue({ code: 'custom', path: ['email'], message: 'Ingresa un email válido.' })
    }
    if (values.password.length < 8) {
      context.addIssue({ code: 'custom', path: ['password'], message: 'La contraseña debe tener al menos 8 caracteres.' })
    } else {
      if (!/[A-Za-z]/.test(values.password)) {
        context.addIssue({ code: 'custom', path: ['password'], message: 'La contraseña debe incluir al menos una letra.' })
      }
      if (!/[0-9]/.test(values.password)) {
        context.addIssue({ code: 'custom', path: ['password'], message: 'La contraseña debe incluir al menos un número.' })
      }
    }
  })

export type UsuarioFormValues = z.infer<ReturnType<typeof usuarioSchema>>
