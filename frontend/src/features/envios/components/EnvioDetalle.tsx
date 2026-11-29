import { Link, useParams } from 'react-router'
import { ArrowLeft, CheckCircle, Clock, Package, Truck, User } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { ApiError } from '@/lib/http'
import { estadoVisualEnvio } from '../estado'
import { useCambiarEstadoEnvio, useEnvio, useSeguimientoEnvio } from '../api/envios.queries'

function mensajeError(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export default function EnvioDetalle() {
  const { id = '' } = useParams()
  const consulta = useEnvio(id)
  const seguimiento = useSeguimientoEnvio(id, consulta.isSuccess)
  const cambiarEstado = useCambiarEstadoEnvio(id)

  if (consulta.isPending) return <div className="p-8 text-center" role="status">Cargando detalle...</div>
  if (consulta.isError) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <Link to="/envios" className="inline-flex items-center gap-2 text-gray-500 hover:text-ambar">
          <ArrowLeft size={20} aria-hidden /> Volver a envíos
        </Link>
        <Alert tone="error" title="No se pudo cargar el envío">{mensajeError(consulta.error)}</Alert>
      </div>
    )
  }

  const envio = consulta.data
  const estado = estadoVisualEnvio(envio)
  const puedeCompletar = envio.estado === 'EnCurso'

  return (
    <div className="max-w-6xl mx-auto">
      <Link to="/envios" className="inline-flex items-center gap-2 text-gray-500 hover:text-ambar mb-6 transition-colors">
        <ArrowLeft size={20} aria-hidden /> Volver a envíos
      </Link>

      <div className="bg-asfalto-2 text-white rounded-xl p-6 md:p-8 mb-6 shadow-md">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <span className="bg-blue-900/50 text-blue-300 px-3 py-1 rounded-full text-xs font-medium border border-blue-700/50">
                {estado.label}
              </span>
              <span className="text-gray-400 font-mono text-sm">{envio.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-bold mb-2">
              {envio.origen.texto} <span className="text-ambar">→</span> {envio.destino.texto}
            </h1>
            <p className="text-gray-400 text-sm">
              Fecha programada: <span className="text-ambar font-mono">{new Date(envio.fechaProgramada).toLocaleString('es-HN')}</span>
            </p>
          </div>
          {puedeCompletar && (
            <button
              type="button"
              onClick={() => cambiarEstado.mutate('Completado')}
              disabled={cambiarEstado.isPending}
              className="bg-ambar hover:bg-ambar-hover text-asfalto px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle size={18} aria-hidden />
              {cambiarEstado.isPending ? 'Actualizando...' : 'Marcar entregado'}
            </button>
          )}
        </div>
      </div>

      {cambiarEstado.isError && (
        <Alert tone="error" title="No se pudo actualizar el envío" className="mb-6">
          {mensajeError(cambiarEstado.error)}
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h2 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Package size={18} className="text-ambar" aria-hidden /> Detalle de carga
          </h2>
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs">Cliente</dt>
              <dd className="font-medium mt-0.5">{envio.clienteNombre}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs">Tipo de servicio</dt>
              <dd className="font-medium mt-0.5">{envio.tipoServicio ?? 'No especificado'}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs">Peso</dt>
              <dd className="font-mono font-medium mt-0.5">{envio.pesoKg == null ? 'No especificado' : `${envio.pesoKg.toLocaleString('es-HN')} kg`}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs">Tarifa</dt>
              <dd className="font-mono font-medium mt-0.5">{envio.tarifa.toLocaleString('es-HN', { style: 'currency', currency: 'HNL' })}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h2 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Truck size={18} className="text-ambar" aria-hidden /> Unidad asignada
          </h2>
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs">Placa / unidad</dt>
              <dd className="font-mono font-medium mt-0.5">{envio.vehiculoPlaca || 'Sin asignar'}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1"><User size={14} aria-hidden /> Conductor</dt>
              <dd className="font-medium mt-0.5">{envio.conductorNombre || 'Sin asignar'}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h2 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Clock size={18} className="text-ambar" aria-hidden /> Seguimiento
          </h2>
          {seguimiento.isPending ? (
            <p className="text-sm text-gray-500">Cargando seguimiento...</p>
          ) : seguimiento.isError ? (
            <Alert tone="error">{mensajeError(seguimiento.error)}</Alert>
          ) : seguimiento.data.length === 0 ? (
            <p className="text-sm text-gray-500">Aún no hay actualizaciones de seguimiento.</p>
          ) : (
            <ol className="relative border-l-2 border-gray-100 dark:border-gray-700 ml-2 space-y-6 mt-4">
              {seguimiento.data.map((item) => (
                <li key={item.id} className="ml-5 relative">
                  <span className="absolute -left-[27px] top-1 bg-ambar w-3 h-3 rounded-full border-2 border-white dark:border-asfalto-2" aria-hidden />
                  <p className="text-xs text-gray-500 mb-0.5">{new Date(item.momento).toLocaleString('es-HN')}</p>
                  <p className="text-sm font-medium">{item.estado}</p>
                  {item.lat != null && item.lng != null && (
                    <p className="text-xs text-gray-500">{item.lat}, {item.lng}</p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
