import axios from 'axios';

// En producción se define VITE_API_URL; si está vacía, se usa el proxy de Vite (/api).
const apiBaseUrl = import.meta.env.VITE_API_URL?.trim();

export const apiClient = axios.create({
  baseURL: apiBaseUrl || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

