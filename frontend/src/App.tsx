<<<<<<< HEAD
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './shared/components/MainLayout';
import EnviosLista from './features/envios/components/EnviosLista';
import EnvioDetalle from './features/envios/components/EnvioDetalle';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Redirigimos la raíz a /envios por ahora */}
        <Route path="/" element={<Navigate to="/envios" replace />} />

        {/* Rutas con Layout (Sidebar) */}
        <Route element={<MainLayout />}>
          <Route path="/envios" element={<EnviosLista />} />
          <Route path="/envios/:id" element={<EnvioDetalle />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
=======
import { RouterProvider } from 'react-router'
import { router } from '@/app/router'

export default function App() {
  return <RouterProvider router={router} />
>>>>>>> 58a1f55d3874392430b44b8d9ba8baf62725e986
}
