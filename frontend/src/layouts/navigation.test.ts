import { describe, expect, it } from 'vitest'
import { navigationFor } from './navigation'

describe('navigationFor', () => {
  it('shows the client portal to a client company Admin without transportista modules', () => {
    const groups = navigationFor('Admin', 'Contratante')
    const items = groups.flatMap((group) => group.items)
    const operationItems = groups.find((group) => group.label === 'Operación')?.items

    expect(operationItems?.slice(0, 2).map((item) => item.label)).toEqual(['Panel', 'Publicar carga'])
    expect(items.find((item) => item.label === 'Publicar carga')?.path).toBe('/subastas/nueva')
    expect(items.map((item) => item.path)).toContain('/direcciones')
    expect(items.map((item) => item.path)).toContain('/contactos')
    expect(items.map((item) => item.path)).toContain('/mi-empresa')
    expect(items.map((item) => item.path)).not.toContain('/facturas')
    expect(items.map((item) => item.path)).not.toContain('/cotizaciones')
    expect(items.map((item) => item.path)).not.toContain('/vehiculos')
    expect(items.map((item) => item.path)).not.toContain('/conductores')
  })

  it('keeps transportista modules out of the client portal', () => {
    const items = navigationFor('Admin', 'Transportista').flatMap((group) => group.items)

    expect(items.map((item) => item.path)).toContain('/vehiculos')
    expect(items.map((item) => item.path)).toContain('/conductores')
    expect(items.map((item) => item.path)).toContain('/cotizaciones')
    expect(items.map((item) => item.path)).toContain('/facturas')
    expect(items.map((item) => item.path)).not.toContain('/subastas/nueva')
    expect(items.map((item) => item.path)).not.toContain('/direcciones')
    expect(items.map((item) => item.path)).not.toContain('/contactos')
    expect(items.map((item) => item.path)).not.toContain('/mi-empresa')
  })

  it('hides cotizaciones and facturas from a driver', () => {
    const items = navigationFor('Conductor', 'Transportista').flatMap((group) => group.items)

    expect(items.map((item) => item.path)).not.toContain('/cotizaciones')
    expect(items.map((item) => item.path)).not.toContain('/facturas')
  })
})
