import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Truck, User, Package, Clock, CheckCircle } from 'lucide-react';
import { enviosApi } from '../api/enviosApi';

export default function EnvioDetalle() {
  const { id } = useParams();
  const [envio, setEnvio] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const cargarDetalle = async () => {
      try {
        const data = await enviosApi.getEnvioById(id!);
        setEnvio(data);
      } catch (err: any) {
        console.error(err);
        setError('No se pudo cargar el detalle del envío.');
      } finally {
        setCargando(false);
      }
    };
    if (id) cargarDetalle();
  }, [id]);

  if (cargando) return <div className="p-8 text-center">Cargando detalle...</div>;
  if (error || !envio) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="max-w-6xl mx-auto">
      <Link to="/envios" className="inline-flex items-center gap-2 text-gray-500 hover:text-ambar mb-6 transition-colors">
        <ArrowLeft size={20} /> Volver a envíos
      </Link>

      {/* HEADER OSCURO (Como en el PDF) */}
      <div className="bg-asfalto-2 text-white rounded-xl p-6 md:p-8 mb-6 shadow-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <span className="bg-blue-900/50 text-blue-300 px-3 py-1 rounded-full text-xs font-medium border border-blue-700/50 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                {envio.estado || 'En ruta'}
              </span>
              <span className="text-gray-400 font-mono text-sm">{envio.codigo}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-bold mb-2 flex items-center gap-3 flex-wrap">
              {envio.origen} <span className="text-ambar">→</span> {envio.destino}
            </h1>
            <p className="text-gray-400 text-sm">
              Llegada estimada: <span className="text-ambar font-mono">{envio.fechaLlegadaEstimada ? new Date(envio.fechaLlegadaEstimada).toLocaleString() : 'No definida'}</span>
            </p>
          </div>
          
          <div className="flex gap-3 w-full md:w-auto">
            <button className="flex-1 md:flex-none border border-gray-600 hover:bg-gray-700 text-white px-4 py-2.5 rounded-lg text-sm transition-colors text-center">
              Reportar incidente
            </button>
            <button className="flex-1 md:flex-none bg-ambar hover:bg-ambar-hover text-asfalto px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
              <CheckCircle size={18} /> Marcar entregado
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info Carga */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Package size={18} className="text-ambar" /> Detalle de Carga
          </h3>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs">Descripción</p>
              <p className="font-medium mt-0.5">{envio.descripcionCarga || 'Sin descripción'}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs">Peso Estimado</p>
              <p className="font-mono font-medium mt-0.5">{envio.pesoKg ? `${envio.pesoKg.toLocaleString()} kg` : 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Unidad Asignada */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Truck size={18} className="text-ambar" /> Unidad Asignada
          </h3>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs">Placa / Unidad</p>
              <p className="font-mono font-medium mt-0.5">{envio.unidad || 'Sin asignar'}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1"><User size={14} /> Conductor</p>
              <p className="font-medium mt-0.5">{envio.conductor || 'Sin asignar'}</p>
            </div>
          </div>
        </div>

        {/* Bitácora (Seguimiento) */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            <Clock size={18} className="text-ambar" /> Bitácora de viaje
          </h3>
          <div className="relative border-l-2 border-gray-100 dark:border-gray-700 ml-2 space-y-6 mt-4">
            {/* Aquí iterarías sobre envio.seguimiento si existiera */}
            <div className="ml-5 relative">
              <span className="absolute -left-[27px] top-1 bg-ambar w-3 h-3 rounded-full border-2 border-white dark:border-asfalto-2"></span>
              <p className="text-xs text-gray-500 mb-0.5">Hoy 11:52</p>
              <p className="text-sm font-medium">En ruta</p>
              <p className="text-xs text-gray-500">Pasó por Comayagua CA-5 km 96, sin novedad</p>
            </div>
            <div className="ml-5 relative">
              <span className="absolute -left-[27px] top-1 bg-gray-400 w-3 h-3 rounded-full border-2 border-white dark:border-asfalto-2"></span>
              <p className="text-xs text-gray-500 mb-0.5">Hoy 06:48</p>
              <p className="text-sm font-medium">Carga recolectada</p>
              <p className="text-xs text-gray-500">Bodega de Agro Insumos, San Pedro Sula</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}