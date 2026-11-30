import { z } from 'zod'

const coordenada = (nombre: string, minimo: number, maximo: number) =>
  z.string().trim()
    .min(1, `${nombre} es obligatoria.`)
    .refine((value) => {
      const number = Number(value)
      return Number.isFinite(number) && number >= minimo && number <= maximo
    }, `${nombre} debe estar entre ${minimo} y ${maximo}.`)

export const direccionSchema = z.object({
  paisId: z.string().min(1, 'Selecciona un país.'),
  departamentoId: z.string().min(1, 'Selecciona un departamento.'),
  ciudadId: z.string().min(1, 'Selecciona una ciudad.'),
  callePrincipal: z.string().trim().min(1, 'La dirección principal es obligatoria.')
    .max(150, 'La dirección principal no puede tener más de 150 caracteres.'),
  numeroExterior: z.string().trim().max(20, 'El número no puede tener más de 20 caracteres.'),
  coloniaSector: z.string().trim().max(100, 'La colonia o sector no puede tener más de 100 caracteres.'),
  referencia: z.string().trim().max(250, 'La referencia no puede tener más de 250 caracteres.'),
  lat: coordenada('La latitud', -90, 90),
  lng: coordenada('La longitud', -180, 180),
})

export type DireccionFormValues = z.infer<typeof direccionSchema>
