import { z } from 'zod'

const nombre = (campo: string) =>
  z.string().trim().min(1, `${campo} es obligatorio.`).max(60, `${campo} no puede tener más de 60 caracteres.`)

const nombreOpcional = z.string().trim().max(60, 'No puede tener más de 60 caracteres.')
const fechaIso = /^\d{4}-\d{2}-\d{2}$/

export const crearConductorSchema = z
  .object({
    primerNombre: nombre('El primer nombre'),
    segundoNombre: nombreOpcional,
    primerApellido: nombre('El primer apellido'),
    segundoApellido: nombreOpcional,
    telefono: z.string().trim().max(30, 'El teléfono no puede tener más de 30 caracteres.'),
    email: z.string().trim().max(150, 'El email no puede tener más de 150 caracteres.'),
    password: z.string(),
    tipoConductor: z.enum(['Interno', 'Externo']),
    licencia: z
      .string()
      .trim()
      .min(1, 'La licencia es obligatoria.')
      .max(50, 'La licencia no puede tener más de 50 caracteres.'),
    venceLicencia: z
      .string()
      .regex(fechaIso, 'La fecha de vencimiento no es válida.')
      .refine((value) => {
        const [year, month, day] = value.split('-').map(Number)
        const date = new Date(Date.UTC(year, month - 1, day))
        return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      }, 'La fecha de vencimiento no es válida.'),
  })
  .superRefine((values, context) => {
    if (values.tipoConductor !== 'Interno') return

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

export type CrearConductorFormValues = z.infer<typeof crearConductorSchema>
