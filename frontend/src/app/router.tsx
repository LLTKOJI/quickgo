import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { CargaRuta } from './CargaRuta'
import { GuestOnly, RequirePermission, RequireSession } from './guards'
import {
  CatalogosPage,
  ClientesPage,
  ConductoresPage,
  ConductorDetallePage,
  ConductorNuevoPage,
  ContactosPage,
  CotizacionesPage,
  DashboardPage,
  DireccionesPage,
  EnvioDetallePage,
  EnvioForm,
  EnviosLista,
  FacturasPage,
  LoginPage,
  MiEmpresaPage,
  MiPerfilPage,
  MiViajePage,
  PublicarSubastaPage,
  PujarPage,
  RegistroPage,
  SeguimientoPage,
  SubastaDetallePage,
  SubastasPage,
  UsuariosPage,
  VehiculoDetallePage,
  VehiculoNuevoPage,
  VehiculosPage,
} from './lazyPages'

// Rutas con pantalla propia; NAV_ITEMS que no estén aquí caen en PlaceholderPage.
const CONSTRUIDOS = new Set(['/panel', '/subastas', '/subastas/nueva', '/vehiculos', '/envios', '/conductores', '/usuarios', '/contactos', '/direcciones', '/mi-empresa', '/clientes', '/catalogos', '/facturas', '/cotizaciones', '/seguimiento', '/mi-viaje', '/mi-perfil'])

const moduleRoutes = NAV_ITEMS.filter((item) => !CONSTRUIDOS.has(item.path)).map((item) => ({
  path: item.path,
  element: (
    <RequirePermission permiso={item.permiso}>
      <PlaceholderPage item={item} />
    </RequirePermission>
  ),
}))

const subastasRoutes = [
  { path: '/subastas', element: <RequirePermission permiso="subastas.ver"><SubastasPage /></RequirePermission> },
  { path: '/subastas/nueva', element: <RequirePermission permiso="subastas.publicar"><PublicarSubastaPage /></RequirePermission> },
  { path: '/subastas/:id', element: <RequirePermission permiso="subastas.publicar"><SubastaDetallePage /></RequirePermission> },
  { path: '/subastas/:id/pujar', element: <RequirePermission permiso="subastas.pujar"><PujarPage /></RequirePermission> },
]

const vehiculosRoutes = [
  { path: '/vehiculos', element: <RequirePermission permiso="flota.gestionar"><VehiculosPage /></RequirePermission> },
  { path: '/vehiculos/nuevo', element: <RequirePermission permiso="flota.gestionar"><VehiculoNuevoPage /></RequirePermission> },
  { path: '/vehiculos/:id', element: <RequirePermission permiso="flota.gestionar"><VehiculoDetallePage /></RequirePermission> },
]

const enviosRoutes = [
  { path: '/mi-viaje', element: <RequirePermission permiso="conductor.perfil"><MiViajePage /></RequirePermission> },
  { path: '/envios', element: <RequirePermission permiso="envios.ver"><EnviosLista /></RequirePermission> },
  { path: '/envios/nuevo', element: <RequirePermission permiso="envios.gestionar"><EnvioForm /></RequirePermission> },
  { path: '/envios/:id', element: <RequirePermission permiso="envios.ver"><EnvioDetallePage /></RequirePermission> },
  { path: '/envios/:id/editar', element: <RequirePermission permiso="envios.gestionar"><EnvioDetallePage editar /></RequirePermission> },
  { path: '/seguimiento', element: <RequirePermission permiso="envios.ver"><SeguimientoPage /></RequirePermission> },
]

const conductoresRoutes = [
  { path: '/conductores', element: <RequirePermission permiso="flota.gestionar"><ConductoresPage /></RequirePermission> },
  { path: '/conductores/nuevo', element: <RequirePermission permiso="flota.gestionar"><ConductorNuevoPage /></RequirePermission> },
  { path: '/conductores/:id', element: <RequirePermission permiso="flota.gestionar"><ConductorDetallePage /></RequirePermission> },
  { path: '/mi-perfil', element: <RequirePermission permiso="conductor.perfil"><MiPerfilPage /></RequirePermission> },
]

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/panel" replace /> },
  {
    element: (
      <GuestOnly>
        <AuthLayout />
      </GuestOnly>
    ),
    children: [{ element: <CargaRuta />, children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/registro', element: <RegistroPage /> },
    ] }],
  },
  {
    element: (
      <RequireSession>
        <AppLayout />
      </RequireSession>
    ),
    children: [
      { element: <CargaRuta />, children: [
        { path: '/panel', element: <DashboardPage /> },
        ...subastasRoutes,
        ...vehiculosRoutes,
        ...enviosRoutes,
        ...conductoresRoutes,
        { path: '/catalogos', element: <RequirePermission permiso="catalogos.administrar"><CatalogosPage /></RequirePermission> },
        { path: '/usuarios', element: <RequirePermission permiso="usuarios.gestionar"><UsuariosPage /></RequirePermission> },
        { path: '/clientes', element: <RequirePermission permiso="clientes.gestionar"><ClientesPage /></RequirePermission> },
        { path: '/contactos', element: <RequirePermission permiso="contactos.gestionar"><ContactosPage /></RequirePermission> },
        { path: '/direcciones', element: <RequirePermission permiso="direcciones.gestionar"><DireccionesPage /></RequirePermission> },
        { path: '/mi-empresa', element: <RequirePermission permiso="empresa.administrar"><MiEmpresaPage /></RequirePermission> },
        { path: '/facturas', element: <RequirePermission permiso="facturas.ver"><FacturasPage /></RequirePermission> },
        { path: '/cotizaciones', element: <RequirePermission permiso="cotizaciones.ver"><CotizacionesPage /></RequirePermission> },
        ...moduleRoutes,
      ]},
    ],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])
