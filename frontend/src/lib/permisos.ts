import type { TipoEmpresa } from '@/features/login/types'
import type { Rol } from './roles'
import { getSession } from './session'

const transportistaGestion: readonly Rol[] = ['Admin', 'Despachador']
const transportistaAdmin: readonly Rol[] = ['Admin']
const conductor: readonly Rol[] = ['Conductor']
const contratanteGestion: readonly Rol[] = ['Admin', 'Contratante']
const operacion = { Transportista: transportistaGestion, Contratante: contratanteGestion }
const enviosLectura = { ...operacion, Transportista: [...transportistaGestion, ...conductor] }

const permisos = {
  'panel.ver': enviosLectura,
  'envios.ver': enviosLectura,
  'envios.gestionar': { Transportista: transportistaGestion },
  'conductor.perfil': { Transportista: conductor },
  'subastas.ver': operacion,
  'subastas.publicar': { Contratante: contratanteGestion },
  'subastas.pujar': { Transportista: transportistaGestion },
  'flota.gestionar': { Transportista: transportistaGestion },
  'flota.administrar': { Transportista: transportistaAdmin },
  'usuarios.gestionar': { Transportista: transportistaAdmin },
  'clientes.gestionar': { Transportista: transportistaGestion },
  'contactos.gestionar': { Contratante: contratanteGestion },
  'direcciones.gestionar': { Contratante: contratanteGestion },
  'empresa.administrar': { Contratante: ['Admin'] },
  'catalogos.administrar': { Transportista: transportistaAdmin },
  'facturas.ver': { Transportista: transportistaGestion },
  'facturas.administrar': { Transportista: transportistaAdmin },
  'cotizaciones.ver': { Transportista: transportistaGestion },
} satisfies Record<string, Partial<Record<TipoEmpresa, readonly Rol[]>>>

export type Permiso = keyof typeof permisos

export function tienePermiso(permiso: Permiso, rol: string, tipoEmpresa?: TipoEmpresa): boolean {
  if (!tipoEmpresa) return false
  const regla: Partial<Record<TipoEmpresa, readonly string[]>> = permisos[permiso]
  return regla[tipoEmpresa]?.includes(rol) ?? false
}

export function usePermisos() {
  const session = getSession()
  return {
    session,
    can: (permiso: Permiso) => session !== null && tienePermiso(permiso, session.rol, session.tipoEmpresa),
  }
}
