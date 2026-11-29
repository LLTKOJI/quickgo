import { z } from 'zod'

// Espejo de las reglas del backend para vehículos. VehiculoController no tiene validador
// de FluentValidation: las reglas salen de los DataAnnotations de los DTOs
// ([Required], [StringLength]) y de los chequeos del controller.
//   CreateVehiculoRequestDTO      -> crearVehiculoSchema
//   ActualizarVehiculoRequestDTO  -> editarVehiculoSchema
//   CrearDocumentoRequestDTO      -> documentoSchema
//   CrearAsignacionRequestDTO     -> asignacionSchema

const PROPIEDADES = ['Propio', 'Externo'] as const
const ESTADOS_EDITABLES = ['Disponible', 'EnServicio', 'Mantenimiento'] as const
const TIPOS_DOCUMENTO = ['Seguro', 'Revision'] as const

/** El backend guarda la placa en mayúsculas y sin espacios a los lados. */
export function normalizarPlaca(value: string): string {
  return value.trim().toUpperCase()
}

const placa = z
  .string()
  .trim()
  .min(1, 'La placa es obligatoria.')
  .max(20, 'La placa no puede tener más de 20 caracteres.')

const vin = z.string().trim().max(50, 'El VIN no puede tener más de 50 caracteres.')

// ---------- Registrar vehículo ----------

export const crearVehiculoSchema = z.object({
  tipoVehiculoId: z.string().min(1, 'El tipo de vehículo es obligatorio.'),
  placa,
  vin,
  propiedad: z.enum(PROPIEDADES, { error: 'Indica si el vehículo es propio o externo.' }),
})

export type CrearVehiculoFormValues = z.infer<typeof crearVehiculoSchema>

// ---------- Editar vehículo ----------

export const editarVehiculoSchema = z.object({
  // El controller rechaza Baja aquí: la baja tiene su propio endpoint.
  estado: z.enum(ESTADOS_EDITABLES, { error: 'Elige un estado válido. Para retirar el vehículo usa "Dar de baja".' }),
  placa,
  vin,
})

export type EditarVehiculoFormValues = z.infer<typeof editarVehiculoSchema>

// ---------- Documento ----------

/** "YYYY-MM-DD" (lo que entrega <input type="date"> y espera DateOnly). */
const fechaIso = /^\d{4}-\d{2}-\d{2}$/

export const documentoSchema = z.object({
  tipo: z.enum(TIPOS_DOCUMENTO, { error: 'Elige el tipo de documento.' }),
  numero: z
    .string()
    .trim()
    .min(1, 'El número del documento es obligatorio.')
    .max(80, 'El número no puede tener más de 80 caracteres.'),
  fechaVencimiento: z
    .string()
    .min(1, 'La fecha de vencimiento es obligatoria.')
    .regex(fechaIso, 'La fecha de vencimiento no es válida.'),
})

export type DocumentoFormValues = z.infer<typeof documentoSchema>

// ---------- Asignar conductor ----------

export const asignacionSchema = z.object({
  conductorId: z.string().min(1, 'Elige el conductor.'),
})

export type AsignacionFormValues = z.infer<typeof asignacionSchema>
