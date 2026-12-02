import { createElement, isValidElement } from 'react'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { RouteObject } from 'react-router'
import { clearSession, saveSession } from '@/lib/session'
import { tienePermiso, type Permiso } from '@/lib/permisos'
import { RequirePermission } from './guards'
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
  '/mi-perfil',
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
  '/cotizaciones',
]

/** Rutas del menú aún sin pantalla propia: usan PlaceholderPage. */
const PLACEHOLDERS: string[] = []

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

const perfiles = [
  ['Admin', 'Transportista'],
  ['Despachador', 'Transportista'],
  ['Conductor', 'Transportista'],
  ['Admin', 'Contratante'],
  ['Contratante', 'Contratante'],
  ['Contratante', 'Transportista'],
  ['Despachador', 'Contratante'],
  ['Conductor', 'Contratante'],
] as const

const matriz: Record<string, string> = {
  '/subastas': '0134',
  '/subastas/nueva': '34',
  '/subastas/:id': '34',
  '/subastas/:id/pujar': '01',
  '/vehiculos': '01',
  '/vehiculos/nuevo': '01',
  '/vehiculos/:id': '01',
  '/mi-viaje': '2',
  '/mi-perfil': '2',
  '/envios': '01234',
  '/envios/nuevo': '01',
  '/envios/:id': '01234',
  '/envios/:id/editar': '01',
  '/seguimiento': '01234',
  '/conductores': '01',
  '/conductores/nuevo': '01',
  '/conductores/:id': '01',
  '/catalogos': '0',
  '/usuarios': '0',
  '/clientes': '01',
  '/contactos': '34',
  '/direcciones': '34',
  '/mi-empresa': '3',
  '/facturas': '01',
  '/cotizaciones': '01',
}

afterEach(() => {
  clearSession()
})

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

  it('aplica la matriz de rol y empresa en todas las rutas privadas', () => {
    const privadas = ESPERADAS.filter((ruta) => !['/login', '/registro', '/panel'].includes(ruta))
    expect(Object.keys(matriz).sort()).toEqual(privadas.sort())
    for (const [ruta, permitidos] of Object.entries(matriz)) {
      const elemento = conPath.find(({ path }) => path === ruta)?.element
      if (!isValidElement<{ permiso: Permiso }>(elemento)) throw new Error(`Falta la ruta ${ruta}`)
      expect(elemento.type, ruta).toBe(RequirePermission)
      perfiles.forEach(([rol, tipo], indice) => {
        expect(tienePermiso(elemento.props.permiso, rol, tipo), `${rol}/${tipo}: ${ruta}`)
          .toBe(permitidos.includes(String(indice)))
      })
    }
    expect(perfiles.map(([rol, tipo]) => tienePermiso('panel.ver', rol, tipo)))
      .toEqual([true, true, true, true, true, false, false, false])
  })

  it.each(['/conductores', '/conductores/nuevo', '/conductores/:id', '/vehiculos', '/vehiculos/nuevo', '/vehiculos/:id'])(
    'redirige un conductor que intenta entrar a %s por URL directa',
    async (path) => {
      saveSession({
        token: 't', expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
        nombreCompleto: 'Conductor', rol: 'Conductor', tipoEmpresa: 'Transportista',
      })
      const ruta = conPath.find((item) => item.path === path)!
      const memoria = createMemoryRouter([
        ruta,
        { path: '/panel', element: createElement('div', null, 'Panel de prueba') },
      ], { initialEntries: [path.replace(':id', 'otro')] })
      render(createElement(RouterProvider, { router: memoria }))
      expect(await screen.findByText('Panel de prueba')).toBeVisible()
      expect(memoria.state.location.pathname).toBe('/panel')
    },
  )

  it('redirige a /panel a un Admin de empresa Contratante que entra directo a /facturas', async () => {
    saveSession({
      token: 't',
      expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
      nombreCompleto: 'Admin Contratante',
      rol: 'Admin',
      tipoEmpresa: 'Contratante',
    })
    const facturas = conPath.find((ruta) => ruta.path === '/facturas')
    expect(facturas).toBeDefined()
    const memoria = createMemoryRouter([
      facturas!,
      { path: '/panel', element: createElement('div', null, 'Panel de prueba') },
    ], { initialEntries: ['/facturas'] })

    render(createElement(RouterProvider, { router: memoria }))

    expect(await screen.findByText('Panel de prueba')).toBeInTheDocument()
    expect(memoria.state.location.pathname).toBe('/panel')
  })
})
