import { createBrowserRouter, Navigate } from 'react-router'
import { DashboardPage } from '@/features/dashboard'
import { LoginPage } from '@/features/login'
import { RegistroPage } from '@/features/registro'
import { PublicarSubastaPage, PujarPage, SubastaDetallePage, SubastasPage } from '@/features/subastas'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NAV_ITEMS } from '@/layouts/navigation'
import { PlaceholderPage } from '@/layouts/PlaceholderPage'
import { GuestOnly, RequireRole, RequireSession } from './guards'

// Módulos con pantalla propia; el resto del menú usa PlaceholderPage hasta construirse.
const CONSTRUIDOS = new Set(['/panel', '/subastas'])

const moduleRoutes = NAV_ITEMS.filter((item) => !CONSTRUIDOS.has(item.path)).map((item) => ({
  path: item.path,
  element: (
    <RequireRole roles={item.roles}>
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
    children: [{ path: '/panel', element: <DashboardPage /> }, ...subastasRoutes, ...moduleRoutes],
  },
  { path: '*', element: <Navigate to="/panel" replace /> },
])
