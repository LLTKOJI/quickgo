import { RouterProvider } from 'react-router';
import { router } from '@/app/router'; // Asegúrate de que esta ruta sea la correcta

export default function App() {
  return <RouterProvider router={router} />;
}