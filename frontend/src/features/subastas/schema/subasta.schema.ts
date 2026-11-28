import { z } from 'zod'


export function parseMonto(value: string | undefined): number {
  const limpio = (value ?? '').replace(/,/g, '').trim()
  return limpio === '' ? Number.NaN : Number(limpio)
}

const numeroPositivo = (mensaje: string) =>
  z
    .string()
    .trim()
    .min(1, mensaje)
    .refine((value) => parseMonto(value) > 0, mensaje)


export function fechaLocal(value: string): Date {
  return new Date(value)
}


const crearSubastaCampos = z.object({
  descripcion: z.string().trim().max(500, 'La descripción no puede tener más de 500 caracteres.'),
  tipoVehiculoId: z.string().min(1, 'El tipo de vehículo es obligatorio.'),
  origenDireccionId: z.string().min(1, 'La dirección de origen es obligatoria.'),
  destinoDireccionId: z.string().min(1, 'La dirección de destino es obligatoria.'),
  pesoKg: numeroPositivo('El peso debe ser mayor a 0.'),
  volumenM3: z
    .string()
    .trim()
    .refine((value) => value === '' || parseMonto(value) > 0, 'El volumen debe ser mayor a 0.'),
  precioMaximo: numeroPositivo('El precio máximo debe ser mayor a 0.'),
  monedaCodigo: z.string().trim().length(3, 'La moneda debe tener 3 letras.'),
  fechaCierre: z
    .string()
    .min(1, 'La fecha de cierre es obligatoria.')
    .refine((value) => fechaLocal(value).getTime() > Date.now(), 'La fecha de cierre debe estar en el futuro.'),
})

/** Nombres de campo del formulario (para mapear errores del servidor). */
export const CAMPOS_SUBASTA = Object.keys(crearSubastaCampos.shape)

export const crearSubastaSchema = crearSubastaCampos.refine(
  (data) => data.destinoDireccionId !== data.origenDireccionId,
  {
    path: ['destinoDireccionId'],
    message: 'El origen y el destino deben ser distintos.',
    
    when: (payload) => {
      const value = payload.value as { origenDireccionId?: unknown; destinoDireccionId?: unknown }
      return Boolean(value.origenDireccionId) && Boolean(value.destinoDireccionId)
    },
  },
)

export type CrearSubastaFormValues = z.infer<typeof crearSubastaSchema>


export function crearPujaSchema(precioMaximo: number) {
  return z.object({
    conductorId: z.string().min(1, 'Elige el conductor que hará el viaje.'),
    monto: numeroPositivo('El monto debe ser mayor a 0.').refine(
      (value) => parseMonto(value) <= precioMaximo,
      'El monto no puede ser mayor al precio máximo.',
    ),
    mensaje: z.string().trim().max(500, 'El mensaje no puede tener más de 500 caracteres.'),
  })
}

export type CrearPujaFormValues = z.infer<ReturnType<typeof crearPujaSchema>>
