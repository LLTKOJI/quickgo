import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { enviosApi } from '../api/enviosApi';
import type { EnvioListado } from '../types';
import { useState } from 'react'
import { Link } from 'react-router'
import { Plus, Search } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { ApiError } from '@/lib/http'
import { estadoVisualEnvio } from '../estado'
import { useEnvios, useEnviosDetalle } from '../api/envios.queries'
import type { EstadoEnvio } from '../types'

const tonos: Record<string, string> = {
  ruta: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  alerta: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  neutro: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
  pujando: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  entregado: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
}

function mensajeError(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'No se pudieron cargar los envíos. Inténtalo de nuevo.'
}

function codigoEnvio(id: string): string {
  return id.slice(0, 8).toUpperCase()
}

export default function EnviosLista() {
  const [busqueda, setBusqueda] = useState('')
  const consulta = useEnvios()
  const envios = consulta.data ?? []
  const detalles = useEnviosDetalle(envios.map((envio) => envio.id))
  const termino = busqueda.trim().toLocaleLowerCase()

  const filas = envios.map((envio, index) => {
    const consultaDetalle = detalles[index]
    const detalle = consultaDetalle?.data
    return {
      envio,
      detalle,
      errorDetalle: consultaDetalle?.isError ? mensajeError(consultaDetalle.error) : null,
      codigo: codigoEnvio(envio.id),
      estado: estadoVisualEnvio(envio),
    }
  }).filter(({ envio, detalle, codigo }) =>
    !termino ||
    codigo.toLocaleLowerCase().includes(termino) ||
    envio.clienteNombre.toLocaleLowerCase().includes(termino) ||
    (detalle?.conductorNombre ?? '').toLocaleLowerCase().includes(termino) ||
    (detalle?.origen.texto ?? '').toLocaleLowerCase().includes(termino) ||
    (detalle?.destino.texto ?? '').toLocaleLowerCase().includes(termino),
  )

  if (consulta.isPending) return <div className="p-8 text-center" role="status">Cargando envíos...</div>
  if (consulta.isError) {
    return <Alert tone="error" title="No se pudieron cargar los envíos">{mensajeError(consulta.error)}</Alert>
  }

  const contar = (estados: EstadoEnvio[]) => envios.filter((envio) => estados.includes(envio.estado)).length

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Envíos</h1>
          <p className="text-gray-500 dark:text-gray-400">Gestiona los envíos de tu empresa</p>
        </div>
        <Link
          to="/envios/nuevo"
          className="flex items-center gap-2 bg-ambar hover:bg-ambar-hover text-asfalto px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus size={20} aria-hidden />
          Nuevo envío
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-asfalto-2 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Envíos en ruta</p>
          <p className="text-3xl font-display font-bold">{contar(['EnCurso'])}</p>
        </div>
        <div className="bg-white dark:bg-asfalto-2 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Pendientes / asignados</p>
          <p className="text-3xl font-display font-bold">{contar(['Pendiente', 'Asignado'])}</p>
        </div>
        <div className="bg-white dark:bg-asfalto-2 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Completados</p>
          <p className="text-3xl font-display font-bold">{contar(['Completado'])}</p>
        </div>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} aria-hidden />
        <input
          type="search"
          aria-label="Buscar envíos"
          placeholder="Buscar por código, cliente, conductor u origen/destino..."
          className="w-full pl-10 pr-4 py-3 bg-white dark:bg-asfalto-2 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>

      <div className="bg-white dark:bg-asfalto-2 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                <th className="p-4 font-medium">Código</th>
                <th className="p-4 font-medium">Origen → Destino</th>
                <th className="p-4 font-medium">Unidad / conductor</th>
                <th className="p-4 font-medium">Estado</th>
                <th className="p-4 font-medium">Fecha programada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">
                    {termino ? 'No hay envíos que coincidan con la búsqueda.' : 'No hay envíos registrados.'}
                  </td>
                </tr>
              ) : filas.map(({ envio, detalle, errorDetalle, codigo, estado }) => (
                <tr key={envio.id} className="hover:bg-gray-50 dark:hover:bg-asfalto/50 transition-colors">
                  <td className="p-4 font-mono font-medium text-sm">
                    <Link to={`/envios/${envio.id}`} className="hover:text-ambar">{codigo}</Link>
                    <div className="text-xs text-gray-500">{envio.clienteNombre}</div>
                  </td>
                  <td className="p-4 text-sm">
                    {detalle
                      ? `${detalle.origen.texto} → ${detalle.destino.texto}`
                      : errorDetalle ?? 'Cargando ruta...'}
                  </td>
                  <td className="p-4 text-sm">
                    <div className="font-mono">{detalle?.vehiculoPlaca || 'Sin asignar'}</div>
                    <div className="text-gray-500 text-xs">{detalle?.conductorNombre || 'Sin asignar'}</div>
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${tonos[estado.tone]}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden />
                      {estado.label}
                    </span>
                  </td>
                  <td className="p-4 text-sm whitespace-nowrap">
                    {new Date(envio.fechaProgramada).toLocaleString('es-HN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
