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
import { tienePermiso, type Permiso } from '@/lib/permisos'
import type { TipoEmpresa } from '@/features/login/types'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  permiso: Permiso
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAVIGATION: NavGroup[] = [
  {
    label: 'Operación',
    items: [
      { label: 'Panel', path: '/panel', icon: LayoutDashboard, permiso: 'panel.ver' },
      { label: 'Mi viaje', path: '/mi-viaje', icon: Navigation, permiso: 'conductor.perfil' },
      { label: 'Publicar carga', path: '/subastas/nueva', icon: Plus, permiso: 'subastas.publicar' },
      { label: 'Envíos', path: '/envios', icon: Package, permiso: 'envios.ver' },
      { label: 'Seguimiento', path: '/seguimiento', icon: Navigation, permiso: 'envios.ver' },
      { label: 'Subastas', path: '/subastas', icon: Gavel, permiso: 'subastas.ver' },
    ],
  },
  {
    label: 'Flota y equipo',
    items: [
      { label: 'Vehículos', path: '/vehiculos', icon: Truck, permiso: 'flota.gestionar' },
      { label: 'Conductores', path: '/conductores', icon: IdCard, permiso: 'flota.gestionar' },
      { label: 'Usuarios', path: '/usuarios', icon: Users, permiso: 'usuarios.gestionar' },
      { label: 'Mi perfil', path: '/mi-perfil', icon: IdCard, permiso: 'conductor.perfil' },
    ],
  },
  {
    label: 'Comercial',
    items: [
      { label: 'Cotizaciones', path: '/cotizaciones', icon: Gavel, permiso: 'cotizaciones.ver' },
      { label: 'Clientes', path: '/clientes', icon: Building2, permiso: 'clientes.gestionar' },
      { label: 'Direcciones', path: '/direcciones', icon: MapPin, permiso: 'direcciones.gestionar' },
      { label: 'Facturas', path: '/facturas', icon: FileText, permiso: 'facturas.ver' },
      { label: 'Contactos', path: '/contactos', icon: Building2, permiso: 'contactos.gestionar' },
    ],
  },
  {
    label: 'Configuración',
    items: [
      { label: 'Catálogos', path: '/catalogos', icon: BookOpen, permiso: 'catalogos.administrar' },
      { label: 'Mi empresa', path: '/mi-empresa', icon: Building2, permiso: 'empresa.administrar' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAVIGATION.flatMap((group) => group.items)

export function navigationFor(rol: string, tipoEmpresa?: TipoEmpresa): NavGroup[] {
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => tienePermiso(item.permiso, rol, tipoEmpresa)),
  })).filter((group) => group.items.length > 0)
}
