import { createBrowserRouter, Navigate } from 'react-router'
import { DashboardPage } from '@/features/dashboard'
import { MiViajePage } from '@/features/dashboard/components/MiViajePage'
import EnviosLista from '@/features/envios/components/EnviosLista'
import { EnvioForm } from '@/features/envios/components/EnvioForm'
import { EnvioDetallePage } from '@/features/envios/components/EnvioDetallePage'
import { SeguimientoPage } from '@/features/seguimiento/SeguimientoPage'
import { ClientesPage } from '@/features/clientes'
import { DireccionesPage } from '@/features/direcciones'
import { CatalogosPage } from '@/features/catalogos'
import { UsuariosPage } from '@/features/usuarios/components/UsuariosPage'
import { ConductorDetallePage, ConductorNuevoPage, ConductoresPage } from '@/features/conductores'
import { FacturasPage } from '@/features/facturas/components/FacturasPage'
import { LoginPage } from '@/features/login'
import { RegistroPage } from '@/features/registro'
import { PublicarSubastaPage, PujarPage, SubastaDetallePage, SubastasPage } from '@/features/subastas'
import { VehiculoDetallePage, VehiculoNuevoPage, VehiculosPage } from '@/features/vehiculos'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { GuestOnly, RequireRole, RequireSession } from './guards'

const modulos = {
  '/clientes': ClientesPage,
  '/direcciones': DireccionesPage,
  '/catalogos': CatalogosPage,
  '/usuarios': UsuariosPage,
  '/conductores': ConductoresPage,
  '/facturas': FacturasPage,
}

const moduleRoutes = NAV_ITEMS.flatMap(({ path, roles, tipoEmpresa }) => {
  const Page = modulos[path as keyof typeof modulos]
  return Page ? [{ path, element: <RequireRole roles={roles} tipoEmpresa={tipoEmpresa}><Page /></RequireRole> }] : []
})

// Mismas reglas que las políticas EmpresaContratante / EmpresaTransportista de SubastasController.
const subastasRoutes = [
  {
    path: '/subastas',
    element: (
      <RequireRole roles={['Admin', 'Despachador', 'Contratante']}>
        <SubastasPage />
      </RequireRole>
    ),
  },
  {
    path: '/subastas/nueva',
    element: (
      <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante">
        <PublicarSubastaPage />
      </RequireRole>
    ),
  },
  {
    path: '/subastas/:id',
    element: (
      <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante">
        <SubastaDetallePage />
      </RequireRole>
    ),
  },
  {
    path: '/subastas/:id/pujar',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <PujarPage />
      </RequireRole>
    ),
  },
]

// Mismos roles que los HasAnyRole de VehiculoController (solo empresas transportistas tienen flota).
const vehiculosRoutes = [
  {
    path: '/vehiculos',
    element: (
      <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista">
        <VehiculosPage />
      </RequireRole>
    ),
  },
  {
    path: '/vehiculos/nuevo',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <VehiculoNuevoPage />
      </RequireRole>
    ),
  },
  {
    path: '/vehiculos/:id',
    element: (
      <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista">
        <VehiculoDetallePage />
      </RequireRole>
    ),
  },
]

const enviosRoutes = [
  { path: '/mi-viaje', element: <RequireRole roles={['Conductor']} tipoEmpresa="Transportista"><MiViajePage /></RequireRole> },
  { path: '/envios', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><EnviosLista /></RequireRole> },
  { path: '/envios/nuevo', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><EnvioForm /></RequireRole> },
  { path: '/envios/:id', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><EnvioDetallePage /></RequireRole> },
  { path: '/envios/:id/editar', element: <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista"><EnvioDetallePage editar /></RequireRole> },
  { path: '/seguimiento', element: <RequireRole roles={['Admin', 'Despachador', 'Conductor']} tipoEmpresa="Transportista"><SeguimientoPage /></RequireRole> },
]

const conductoresRoutes = [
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
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/registro', element: <RegistroPage /> },
    ],
  },
  {
    element: (
      <RequireSession>
        <AppLayout />
      </RequireSession>
    ),
    children: [{ path: '/panel', element: <DashboardPage /> }, ...subastasRoutes, ...vehiculosRoutes, ...enviosRoutes, ...conductoresRoutes, ...moduleRoutes],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])
