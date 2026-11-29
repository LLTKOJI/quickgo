import { describe, expect, it } from 'vitest'
import { toCrearPujaRequest, toCrearSubastaRequest } from '../api/subastas.api'
import { crearPujaSchema, crearSubastaSchema, parseMonto } from '../schema/subasta.schema'


function localInput(offsetHours: number): string {
  const date = new Date(Date.now() + offsetHours * 3_600_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const subastaValida = {
  descripcion: 'Granos básicos, a granel',
  tipoVehiculoId: 'tv-1',
  origenDireccionId: 'd-1',
  destinoDireccionId: 'd-2',
  pesoKg: '22,000',
  volumenM3: '',
  precioMaximo: '38,000.00',
  monedaCodigo: 'HNL',
  fechaCierre: localInput(24),
}

const messages = (result: { error?: { issues: Array<{ message: string }> } }) =>
  result.error?.issues.map((issue) => issue.message) ?? []

describe('parseMonto', () => {
  it('acepta separadores de miles', () => {
    expect(parseMonto('38,000.50')).toBe(38000.5)
    expect(parseMonto('')).toBeNaN()
    expect(parseMonto('abc')).toBeNaN()
  })
})

describe('crearSubastaSchema (espejo de CrearSubastaValidator)', () => {
  it('acepta una subasta válida', () => {
    expect(crearSubastaSchema.safeParse(subastaValida).success).toBe(true)
  })

  it('exige tipo de vehículo, origen, destino, peso y precio', () => {
    const result = crearSubastaSchema.safeParse({
      ...subastaValida,
      tipoVehiculoId: '',
      origenDireccionId: '',
      destinoDireccionId: '',
      pesoKg: '0',
      precioMaximo: '',
    })
    expect(messages(result)).toEqual(
      expect.arrayContaining([
        'El tipo de vehículo es obligatorio.',
        'La dirección de origen es obligatoria.',
        'La dirección de destino es obligatoria.',
        'El peso debe ser mayor a 0.',
        'El precio máximo debe ser mayor a 0.',
      ]),
    )
  })

  it('rechaza origen y destino iguales aunque haya otros errores', () => {
    const result = crearSubastaSchema.safeParse({ ...subastaValida, destinoDireccionId: 'd-1', pesoKg: '' })
    expect(messages(result)).toContain('El origen y el destino deben ser distintos.')
  })

  it('exige una fecha de cierre futura', () => {
    const result = crearSubastaSchema.safeParse({ ...subastaValida, fechaCierre: localInput(-1) })
    expect(messages(result)).toContain('La fecha de cierre debe estar en el futuro.')
  })

  it('el volumen es opcional pero, si viene, debe ser positivo', () => {
    expect(crearSubastaSchema.safeParse({ ...subastaValida, volumenM3: '68' }).success).toBe(true)
    expect(messages(crearSubastaSchema.safeParse({ ...subastaValida, volumenM3: '-2' }))).toContain(
      'El volumen debe ser mayor a 0.',
    )
  })

  it('convierte el formulario al DTO del backend', () => {
    const request = toCrearSubastaRequest(crearSubastaSchema.parse(subastaValida))
    expect(request).toMatchObject({ pesoKg: 22000, precioMaximo: 38000, volumenM3: null, monedaCodigo: 'HNL' })
    expect(request.fechaCierre).toMatch(/Z$/)
  })
})

describe('crearPujaSchema (espejo de CrearPujaValidator)', () => {
  const schema = crearPujaSchema(38000)

  it('acepta una puja dentro del precio máximo', () => {
    expect(schema.safeParse({ conductorId: 'k-1', monto: '33,500', mensaje: '' }).success).toBe(true)
  })

  it('exige conductor y monto positivo', () => {
    const result = schema.safeParse({ conductorId: '', monto: '0', mensaje: '' })
    expect(messages(result)).toEqual(
      expect.arrayContaining(['Elige el conductor que hará el viaje.', 'El monto debe ser mayor a 0.']),
    )
  })

  it('rechaza montos por encima del precio máximo', () => {
    const result = schema.safeParse({ conductorId: 'k-1', monto: '38,000.01', mensaje: '' })
    expect(messages(result)).toContain('El monto no puede ser mayor al precio máximo.')
  })

  it('envía el mensaje vacío como null', () => {
    expect(toCrearPujaRequest({ conductorId: 'k-1', monto: '33,500', mensaje: '  ' })).toEqual({
      conductorId: 'k-1',
      monto: 33500,
      mensaje: null,
    })
  })
})
