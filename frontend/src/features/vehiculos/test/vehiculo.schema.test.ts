import { describe, expect, it } from 'vitest'
import { toActualizarVehiculoRequest, toCrearDocumentoRequest, toCrearVehiculoRequest } from '../api/vehiculos.api'
import { diasHasta, vigenciaDocumento } from '../estado'
import { asignacionSchema, crearVehiculoSchema, documentoSchema, editarVehiculoSchema } from '../schema/vehiculo.schema'

const messages = (result: { error?: { issues: Array<{ message: string }> } }) =>
  result.error?.issues.map((issue) => issue.message) ?? []

describe('crearVehiculoSchema (espejo de CreateVehiculoRequestDTO)', () => {
  const valido = { tipoVehiculoId: 'tv-1', placa: 'hnd-4821 ', vin: '', propiedad: 'Propio' as const }

  it('acepta un vehículo válido y normaliza la placa', () => {
    const values = crearVehiculoSchema.parse(valido)
    expect(toCrearVehiculoRequest(values)).toEqual({
      tipoVehiculoId: 'tv-1',
      placa: 'HND-4821',
      vin: null,
      propiedad: 'Propio',
    })
  })

  it('exige tipo, placa y propiedad', () => {
    const result = crearVehiculoSchema.safeParse({ tipoVehiculoId: '', placa: '  ', vin: '', propiedad: null })
    expect(messages(result)).toEqual(
      expect.arrayContaining([
        'El tipo de vehículo es obligatorio.',
        'La placa es obligatoria.',
        'Indica si el vehículo es propio o externo.',
      ]),
    )
  })

  it('respeta los StringLength de placa (20) y VIN (50)', () => {
    const result = crearVehiculoSchema.safeParse({ ...valido, placa: 'X'.repeat(21), vin: 'V'.repeat(51) })
    expect(messages(result)).toEqual(
      expect.arrayContaining([
        'La placa no puede tener más de 20 caracteres.',
        'El VIN no puede tener más de 50 caracteres.',
      ]),
    )
  })
})

describe('editarVehiculoSchema (espejo de ActualizarVehiculoRequestDTO)', () => {
  it('no permite el estado Baja', () => {
    const result = editarVehiculoSchema.safeParse({ estado: 'Baja', placa: 'HND-1', vin: '' })
    expect(result.success).toBe(false)
  })

  it('solo envía placa y VIN cuando cambian', () => {
    const actual = { placa: 'HND-4821', vin: null }
    expect(toActualizarVehiculoRequest({ estado: 'Mantenimiento', placa: 'hnd-4821', vin: '' }, actual)).toEqual({
      estado: 'Mantenimiento',
      placa: null,
      vin: null,
    })
    expect(toActualizarVehiculoRequest({ estado: 'Disponible', placa: 'HND-9999', vin: '1FUJ' }, actual)).toEqual({
      estado: 'Disponible',
      placa: 'HND-9999',
      vin: '1FUJ',
    })
  })
})

describe('documentoSchema (espejo de CrearDocumentoRequestDTO)', () => {
  it('exige tipo, número y fecha', () => {
    const result = documentoSchema.safeParse({ tipo: undefined, numero: '', fechaVencimiento: '' })
    expect(messages(result)).toEqual(
      expect.arrayContaining([
        'Elige el tipo de documento.',
        'El número del documento es obligatorio.',
        'La fecha de vencimiento es obligatoria.',
      ]),
    )
  })

  it('envía la fecha como DateOnly', () => {
    const values = documentoSchema.parse({ tipo: 'Seguro', numero: ' 88-4392 ', fechaVencimiento: '2027-06-15' })
    expect(toCrearDocumentoRequest(values)).toEqual({
      tipo: 'Seguro',
      numero: '88-4392',
      fechaVencimiento: '2027-06-15',
    })
  })
})

describe('asignacionSchema', () => {
  it('exige conductor', () => {
    expect(messages(asignacionSchema.safeParse({ conductorId: '' }))).toContain('Elige el conductor.')
  })
})

describe('vigencia de documentos', () => {
  const hoy = new Date(2026, 10, 27) // 27 nov 2026, hora local

  it('cuenta días sin desfase de zona horaria', () => {
    expect(diasHasta('2026-11-27', hoy)).toBe(0)
    expect(diasHasta('2026-12-03', hoy)).toBe(6)
    expect(diasHasta('2026-11-24', hoy)).toBe(-3)
  })

  it('clasifica vigente, por vencer y vencido', () => {
    expect(vigenciaDocumento({ fechaVencimiento: '2027-06-15', vencido: false }, hoy).label).toBe('Vigente')
    expect(vigenciaDocumento({ fechaVencimiento: '2026-12-03', vencido: false }, hoy)).toEqual({
      label: 'Vence en 6 días',
      tone: 'pujando',
    })
    expect(vigenciaDocumento({ fechaVencimiento: '2026-11-24', vencido: true }, hoy)).toEqual({
      label: 'Vencido hace 3 días',
      tone: 'alerta',
    })
  })
})
