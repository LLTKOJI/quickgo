import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, Outlet } from 'react-router'
import { Skeleton } from '@/components/ui/Skeleton'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { GuestOnly, RequireRole, RequireSession } from './guards'

const DashboardPage = lazy(() => import('@/features/dashboard/components/DashboardPage').then(m => ({ default: m.DashboardPage })))
const MiViajePage = lazy(() => import('@/features/dashboard/components/MiViajePage').then(m => ({ default: m.MiViajePage })))
const EnviosLista = lazy(() => import('@/features/envios/components/EnviosLista'))
const EnvioForm = lazy(() => import('@/features/envios/components/EnvioForm').then(m => ({ default: m.EnvioForm })))
const EnvioDetallePage = lazy(() => import('@/features/envios/components/EnvioDetallePage').then(m => ({ default: m.EnvioDetallePage })))
const SeguimientoPage = lazy(() => import('@/features/seguimiento/SeguimientoPage').then(m => ({ default: m.SeguimientoPage })))
const ClientesPage = lazy(() => import('@/features/clientes/components/ClientesPage').then(m => ({ default: m.ClientesPage })))
const DireccionesPage = lazy(() => import('@/features/direcciones/components/DireccionesPage').then(m => ({ default: m.DireccionesPage })))
const CatalogosPage = lazy(() => import('@/features/catalogos/components/CatalogosPage').then(m => ({ default: m.CatalogosPage })))
const UsuariosPage = lazy(() => import('@/features/usuarios/components/UsuariosPage').then(m => ({ default: m.UsuariosPage })))
// eslint-disable-next-line react-refresh/only-export-components
const ContactosPage = lazy(() => import('@/features/contactos/components/ContactosPage').then(m => ({ default: m.ContactosPage })))
// eslint-disable-next-line react-refresh/only-export-components
const MiEmpresaPage = lazy(() => import('@/features/mi-empresa/components/MiEmpresaPage').then(m => ({ default: m.MiEmpresaPage })))
const ConductorDetallePage = lazy(() => import('@/features/conductores/components/ConductorDetallePage').then(m => ({ default: m.ConductorDetallePage })))
const ConductorNuevoPage = lazy(() => import('@/features/conductores/components/ConductorNuevoPage').then(m => ({ default: m.ConductorNuevoPage })))
const ConductoresPage = lazy(() => import('@/features/conductores/components/ConductoresPage').then(m => ({ default: m.ConductoresPage })))
const FacturasPage = lazy(() => import('@/features/facturas/components/FacturasPage').then(m => ({ default: m.FacturasPage })))
const LoginPage = lazy(() => import('@/features/login/components/LoginPage').then(m => ({ default: m.LoginPage })))
const RegistroPage = lazy(() => import('@/features/registro/components/RegistroPage').then(m => ({ default: m.RegistroPage })))
const PublicarSubastaPage = lazy(() => import('@/features/subastas/components/PublicarSubastaPage').then(m => ({ default: m.PublicarSubastaPage })))
const PujarPage = lazy(() => import('@/features/subastas/components/PujarPage').then(m => ({ default: m.PujarPage })))
const SubastaDetallePage = lazy(() => import('@/features/subastas/components/SubastaDetallePage').then(m => ({ default: m.SubastaDetallePage })))
const SubastasPage = lazy(() => import('@/features/subastas/components/SubastasPage').then(m => ({ default: m.SubastasPage })))
const VehiculoDetallePage = lazy(() => import('@/features/vehiculos/components/VehiculoDetallePage').then(m => ({ default: m.VehiculoDetallePage })))
const VehiculoNuevoPage = lazy(() => import('@/features/vehiculos/components/VehiculoNuevoPage').then(m => ({ default: m.VehiculoNuevoPage })))
const VehiculosPage = lazy(() => import('@/features/vehiculos/components/VehiculosPage').then(m => ({ default: m.VehiculosPage })))

function CargaRuta() {
  return (
    <Suspense fallback={
      <div role="status" aria-label="Cargando página" className="grid w-full gap-4 p-4">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    }>
      <Outlet />
    </Suspense>
  )
}

// Rutas con pantalla propia; NAV_ITEMS que no estén aquí caen en PlaceholderPage.
const CONSTRUIDOS = new Set(['/panel', '/subastas', '/subastas/nueva', '/vehiculos', '/envios', '/conductores', '/usuarios', '/contactos', '/direcciones', '/mi-empresa', '/clientes', '/catalogos', '/facturas', '/seguimiento', '/mi-viaje'])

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
        { path: '/usuarios', element: <RequireRole roles={['Admin']}><UsuariosPage /></RequireRole> },
        { path: '/clientes', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><ClientesPage /></RequireRole> },
        { path: '/contactos', element: <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante"><ContactosPage /></RequireRole> },
        { path: '/direcciones', element: <RequireRole roles={['Admin', 'Despachador', 'Contratante']}><DireccionesPage /></RequireRole> },
        { path: '/mi-empresa', element: <RequireRole roles={['Admin']} tipoEmpresa="Contratante"><MiEmpresaPage /></RequireRole> },
        { path: '/facturas', element: <RequireRole roles={['Admin', 'Despachador', 'Contratante']}><FacturasPage /></RequireRole> },
        ...moduleRoutes,
      ]},
    ],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])
