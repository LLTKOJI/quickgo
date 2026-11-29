import { z } from 'zod'
import { cuentaStepSchema } from '@/features/registro/schema/registro.schema'

export const editarConductorSchema = cuentaStepSchema
  .omit({ email: true, password: true, confirmPassword: true })
  .extend({
    licencia: z.string().trim().min(1, 'Ingresa la licencia.').max(50, 'Usa hasta 50 caracteres.'),
    venceLicencia: z.iso.date('Ingresa una fecha válida.').refine((date) => date !== '0001-01-01', 'Ingresa la fecha de vencimiento.'),
    estado: z.enum(['Activo', 'Inactivo']),
    tipoConductor: z.enum(['Interno', 'Externo']),
    email: z.string().trim(),
    password: z.string(),
  })

const credencialesSchema = cuentaStepSchema.pick({ email: true, password: true })

export const crearConductorSchema = editarConductorSchema.superRefine((values, ctx) => {
  if (values.tipoConductor === 'Externo') return
  const result = credencialesSchema.safeParse(values)
  if (!result.success) {
    for (const { path, message } of result.error.issues) ctx.addIssue({ code: 'custom', path, message })
  }
})

export type CamposConductor = z.infer<typeof editarConductorSchema>
