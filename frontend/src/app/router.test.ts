import { describe, expect, it } from 'vitest'
import type { RouteObject } from 'react-router'
import { router } from './router'

// Prueba de regresión del merge: ninguna ruta puede perderse ni duplicarse,
// y cada página debe seguir cargándose con React.lazy (code-splitting).

const LAZY = Symbol.for('react.lazy')

/** Rutas con pantalla propia que deben existir siempre. */
const ESPERADAS = [
  '/login',
  '/registro',
  '/panel',
  '/subastas',
  '/subastas/nueva',
  '/subastas/:id',
  '/subastas/:id/pujar',
  '/vehiculos',
  '/vehiculos/nuevo',
  '/vehiculos/:id',
  '/mi-viaje',
  '/envios',
  '/envios/nuevo',
  '/envios/:id',
  '/envios/:id/editar',
  '/seguimiento',
  '/conductores',
  '/conductores/nuevo',
  '/conductores/:id',
  '/catalogos',
  '/usuarios',
  '/clientes',
  '/contactos',
  '/direcciones',
  '/mi-empresa',
  '/facturas',
]

/** Rutas del menú aún sin pantalla propia: usan PlaceholderPage. */
const PLACEHOLDERS = ['/cotizaciones']

function recolectar(rutas: RouteObject[], acc: RouteObject[] = []): RouteObject[] {
  for (const ruta of rutas) {
    acc.push(ruta)
    if (ruta.children) recolectar(ruta.children, acc)
  }
  return acc
}

interface Elemento {
  type?: { $$typeof?: symbol }
  props?: { children?: unknown }
}

/** Busca en el árbol del elemento un componente creado con React.lazy. */
function tieneComponenteDiferido(elemento: unknown): boolean {
  if (!elemento || typeof elemento !== 'object') return false
  const el = elemento as Elemento
  if (el.type?.$$typeof === LAZY) return true
  const hijos = el.props?.children
  if (Array.isArray(hijos)) return hijos.some(tieneComponenteDiferido)
  return tieneComponenteDiferido(hijos)
}

const conPath = recolectar(router.routes as RouteObject[]).filter((ruta) => ruta.path)

describe('router', () => {
  it('define todas las rutas esperadas sin duplicados', () => {
    const paths = conPath.map((ruta) => ruta.path)

    // Un path repetido significa que dos definiciones compiten por la misma URL.
    expect(new Set(paths).size).toBe(paths.length)

    const esperados = [...ESPERADAS, ...PLACEHOLDERS, '/', '*']
    expect([...paths].sort()).toEqual(esperados.sort())
  })

  it('carga cada página con React.lazy', () => {
    for (const ruta of conPath) {
      if (!ruta.path || ruta.path === '/' || ruta.path === '*') continue
      if (PLACEHOLDERS.includes(ruta.path)) continue
      expect(tieneComponenteDiferido(ruta.element), `la ruta ${ruta.path} no es diferida`).toBe(true)
    }
  })
})
