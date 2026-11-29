import { apiClient } from '@/shared/api/axiosClient';

export const catalogosApi = {
  // Asumiendo que tus endpoints son estos (ajusta si es necesario)
  getClientes: async () => {
    const { data } = await apiClient.get('/clientes');
    return data;
  },
  getDirecciones: async () => {
    const { data } = await apiClient.get('/direcciones');
    return data;
  },
  getTiposVehiculo: async () => {
    const { data } = await apiClient.get('/catalogos/tipos-vehiculo'); 
    return data;
  }
};