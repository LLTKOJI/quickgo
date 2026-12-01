import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { CargaRuta } from './CargaRuta'
import { GuestOnly, RequireRole, RequireSession } from './guards'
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
const CONSTRUIDOS = new Set(['/panel', '/subastas', '/subastas/nueva', '/vehiculos', '/envios', '/conductores', '/usuarios', '/contactos', '/direcciones', '/mi-empresa', '/clientes', '/catalogos', '/facturas', '/cotizaciones', '/seguimiento', '/mi-viaje'])

const moduleRoutes = NAV_ITEMS.filter((item) => !CONSTRUIDOS.has(item.path)).map((item) => ({
  path: item.path,
  element: (
    <RequireRole roles={item.roles} tipoEmpresa={item.tipoEmpresa}>
      <PlaceholderPage item={item} />
    </RequireRole>
  ),
}))

const subastasRoutes = [
  { path: '/subastas', element: <RequireRole roles={['Admin', 'Despachador', 'Contratante']}><SubastasPage /></RequireRole> },
  { path: '/subastas/nueva', element: <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante"><PublicarSubastaPage /></RequireRole> },
  { path: '/subastas/:id', element: <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante"><SubastaDetallePage /></RequireRole> },
  { path: '/subastas/:id/pujar', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><PujarPage /></RequireRole> },
]

const vehiculosRoutes = [
  { path: '/vehiculos', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><VehiculosPage /></RequireRole> },
  { path: '/vehiculos/nuevo', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><VehiculoNuevoPage /></RequireRole> },
  { path: '/vehiculos/:id', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><VehiculoDetallePage /></RequireRole> },
]

const enviosRoutes = [
  { path: '/mi-viaje', element: <RequireRole roles={['Conductor']} tipoEmpresa="Transportista"><MiViajePage /></RequireRole> },
  { path: '/envios', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor', 'Contratante']}><EnviosLista /></RequireRole> },
  { path: '/envios/nuevo', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><EnvioForm /></RequireRole> },
  { path: '/envios/:id', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor', 'Contratante']}><EnvioDetallePage /></RequireRole> },
  { path: '/envios/:id/editar', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><EnvioDetallePage editar /></RequireRole> },
  { path: '/seguimiento', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor', 'Contratante']}><SeguimientoPage /></RequireRole> },
]

const conductoresRoutes = [
  { path: '/conductores', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><ConductoresPage /></RequireRole> },
  { path: '/conductores/nuevo', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><ConductorNuevoPage /></RequireRole> },
  { path: '/conductores/:id', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><ConductorDetallePage /></RequireRole> },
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
        { path: '/catalogos', element: <RequireRole roles={['Admin']}><CatalogosPage /></RequireRole> },
        { path: '/usuarios', element: <RequireRole roles={['Admin']} tipoEmpresa="Transportista"><UsuariosPage /></RequireRole> },
        { path: '/clientes', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><ClientesPage /></RequireRole> },
        { path: '/contactos', element: <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante"><ContactosPage /></RequireRole> },
        { path: '/direcciones', element: <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante"><DireccionesPage /></RequireRole> },
        { path: '/mi-empresa', element: <RequireRole roles={['Admin']} tipoEmpresa="Contratante"><MiEmpresaPage /></RequireRole> },
        { path: '/facturas', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><FacturasPage /></RequireRole> },
        { path: '/cotizaciones', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><CotizacionesPage /></RequireRole> },
        ...moduleRoutes,
      ]},
    ],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])
