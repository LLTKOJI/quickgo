import { createBrowserRouter, Navigate } from 'react-router'
import { DashboardPage } from '@/features/dashboard'
import { CatalogosPage } from '@/features/catalogos/components/CatalogosPage'
import { ConductorDetallePage, ConductorNuevoPage, ConductoresPage } from '@/features/conductores'
import { UsuariosPage } from '@/features/usuarios'
import { ContactosPage } from '@/features/contactos'
import { DireccionesPage } from '@/features/direcciones'
import { MiEmpresaPage } from '@/features/mi-empresa'
import { LoginPage } from '@/features/login'
import { RegistroPage } from '@/features/registro'
import { PublicarSubastaPage, PujarPage, SubastaDetallePage, SubastasPage } from '@/features/subastas'
import { VehiculoDetallePage, VehiculoNuevoPage, VehiculosPage } from '@/features/vehiculos'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { GuestOnly, RequireRole, RequireSession } from './guards'

// --- NUESTROS IMPORTS DE ENVIOS ---
import EnviosLista from '@/features/envios/components/EnviosLista' // Ajustado a la ruta con @
import EnvioDetalle from '@/features/envios/components/EnvioDetalle'
import EnvioNuevo from '@/features/envios/components/EnvioNuevo'

// Módulos con pantalla propia; el resto del menú usa PlaceholderPage hasta construirse.
const CONSTRUIDOS = new Set(['/panel', '/subastas', '/vehiculos', '/envios', '/conductores', '/usuarios', '/contactos', '/direcciones', '/mi-empresa'])

const moduleRoutes = NAV_ITEMS.filter((item) => !CONSTRUIDOS.has(item.path)).map((item) => ({
  path: item.path,
  element: (
    <RequireRole roles={item.roles} tipoEmpresa={item.tipoEmpresa}>
      <PlaceholderPage item={item} />
    </RequireRole>
  ),
}))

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

// Mismos roles que el endpoint GET de EnviosController.
const enviosRoutes = [
  {
    path: '/envios',
    element: (
      <RequireRole roles={['Admin', 'Despachador', 'Conductor', 'Contratante']}>
        <EnviosLista />
      </RequireRole>
    ),
  },
  // --- NUEVAS RUTAS DE ENVIOS ---
  {
    path: '/envios/nuevo',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <EnvioNuevo />
      </RequireRole>
    ),
  },
  {
    path: '/envios/:id',
    element: (
      <RequireRole roles={['Admin', 'Despachador', 'Conductor', 'Contratante']}>
        <EnvioDetalle />
      </RequireRole>
    ),
  },
]

const conductoresRoutes = [
  {
    path: '/conductores',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <ConductoresPage />
      </RequireRole>
    ),
  },
  {
    path: '/conductores/nuevo',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <ConductorNuevoPage />
      </RequireRole>
    ),
  },
  {
    path: '/conductores/:id',
    element: (
      <RequireRole roles={['Admin', 'Despachador']} tipoEmpresa="Transportista">
        <ConductorDetallePage />
      </RequireRole>
    ),
  },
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
    children: [
      { path: '/panel', element: <DashboardPage /> },
      {
        path: '/catalogos',
        element: (
          <RequireRole roles={['Admin']}>
            <CatalogosPage />
          </RequireRole>
        ),
      },
      ...subastasRoutes,
      ...vehiculosRoutes,
      ...conductoresRoutes,
      ...enviosRoutes, // <-- Aquí se cargan tus 3 rutas de envíos
      {
        path: '/usuarios',
        element: (
          <RequireRole roles={['Admin']}>
            <UsuariosPage />
          </RequireRole>
        ),
      },
      {
        path: '/contactos',
        element: (
          <RequireRole roles={['Admin', 'Contratante']} tipoEmpresa="Contratante">
            <ContactosPage />
          </RequireRole>
        ),
      },
      {
        path: '/direcciones',
        element: (
          <RequireRole roles={['Admin', 'Despachador', 'Contratante']}>
            <DireccionesPage />
          </RequireRole>
        ),
      },
      {
        path: '/mi-empresa',
        element: (
          <RequireRole roles={['Admin']} tipoEmpresa="Contratante">
            <MiEmpresaPage />
          </RequireRole>
        ),
      },
      ...moduleRoutes,
    ],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])