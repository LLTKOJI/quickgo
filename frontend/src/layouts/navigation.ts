import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  Building2,
  FileText,
  Gavel,
  IdCard,
  LayoutDashboard,
  MapPin,
  Navigation,
  Package,
  Plus,
  Truck,
  Users,
} from 'lucide-react'
import type { Rol } from '@/lib/roles'
import type { TipoEmpresa } from '@/features/login/types'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  /** Roles con acceso, según los [Authorize] del backend. */
  roles: readonly Rol[]
  tipoEmpresa?: readonly TipoEmpresa[]
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

const TODOS: Rol[] = ['Admin', 'Despachador', 'Conductor', 'Contratante']
const OPERACION: Rol[] = ['Admin', 'Despachador', 'Conductor']
const GESTION: Rol[] = ['Admin', 'Despachador']

const CLIENTE: TipoEmpresa[] = ['Contratante']
const TRANSPORTISTA: TipoEmpresa[] = ['Transportista']

export const NAVIGATION: NavGroup[] = [
  {
    label: 'Operación',
    items: [
      { label: 'Panel', path: '/panel', icon: LayoutDashboard, roles: TODOS },
      { label: 'Mi viaje', path: '/mi-viaje', icon: Navigation, roles: ['Conductor'], tipoEmpresa: TRANSPORTISTA },
      { label: 'Publicar carga', path: '/subastas/nueva', icon: Plus, roles: ['Admin', 'Contratante'], tipoEmpresa: CLIENTE },
      { label: 'Envíos', path: '/envios', icon: Package, roles: ['Admin', 'Despachador', 'Conductor', 'Contratante'] },
      { label: 'Seguimiento', path: '/seguimiento', icon: Navigation, roles: ['Admin', 'Despachador', 'Conductor', 'Contratante'] },
      { label: 'Subastas', path: '/subastas', icon: Gavel, roles: ['Admin', 'Despachador', 'Contratante'] },
    ],
  },
  {
    label: 'Flota y equipo',
    items: [
      { label: 'Vehículos', path: '/vehiculos', icon: Truck, roles: OPERACION, tipoEmpresa: TRANSPORTISTA },
      { label: 'Conductores', path: '/conductores', icon: IdCard, roles: GESTION, tipoEmpresa: TRANSPORTISTA },
      { label: 'Usuarios', path: '/usuarios', icon: Users, roles: ['Admin'] },
    ],
  },
  {
    label: 'Comercial',
    items: [
      { label: 'Cotizaciones', path: '/cotizaciones', icon: Gavel, roles: ['Admin', 'Despachador', 'Contratante'], tipoEmpresa: CLIENTE },
      { label: 'Clientes', path: '/clientes', icon: Building2, roles: GESTION, tipoEmpresa: TRANSPORTISTA },
      { label: 'Direcciones', path: '/direcciones', icon: MapPin, roles: ['Admin', 'Despachador', 'Contratante'] },
      // El portal del Contratante lo ve como "Facturas y pagos" (ver navigationFor).
      { label: 'Facturas', path: '/facturas', icon: FileText, roles: ['Admin', 'Despachador', 'Contratante'] },
      { label: 'Contactos', path: '/contactos', icon: Building2, roles: ['Admin', 'Contratante'], tipoEmpresa: CLIENTE },
    ],
  },
  {
    label: 'Configuración',
    items: [
      { label: 'Catálogos', path: '/catalogos', icon: BookOpen, roles: ['Admin'], tipoEmpresa: TRANSPORTISTA },
      { label: 'Mi empresa', path: '/mi-empresa', icon: Building2, roles: ['Admin'], tipoEmpresa: CLIENTE },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAVIGATION.flatMap((group) => group.items)

export function navigationFor(rol: string, tipoEmpresa?: TipoEmpresa): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      (item.roles as readonly string[]).includes(rol) &&
      (!item.tipoEmpresa || !tipoEmpresa || item.tipoEmpresa.includes(tipoEmpresa)),
    ).map((item) =>
      item.path === '/facturas' && tipoEmpresa === 'Contratante'
        ? { ...item, label: 'Facturas y pagos' }
        : item,
    ),
  })).filter((group) => group.items.length > 0)
}
