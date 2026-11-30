import { z } from 'zod'

export const contactoSchema = z.object({
  nombreCompleto: z.string().trim()
    .min(1, 'El nombre es obligatorio.')
    .max(120, 'El nombre no puede tener más de 120 caracteres.'),
  cargo: z.string().trim().max(80, 'El cargo no puede tener más de 80 caracteres.'),
  telefono: z.string().trim()
    .min(1, 'El teléfono es obligatorio.')
    .max(30, 'El teléfono no puede tener más de 30 caracteres.'),
  email: z.string().trim().max(150, 'El correo no puede tener más de 150 caracteres.')
    .refine((value) => z.email().safeParse(value).success, 'Ingresa un correo electrónico válido.'),
})

export type ContactoFormValues = z.infer<typeof contactoSchema>
