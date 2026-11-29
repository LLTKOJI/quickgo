import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Truck, User, Package, Clock } from 'lucide-react';
import { enviosApi } from '../api/enviosApi';

// Datos mock temporal para que veas el diseño
const mockDetalle = {
  id: '1',
  codigo: 'QG-0412',
  origen: 'San Pedro Sula',
  destino: 'Tegucigalpa',
  unidad: 'HND-4821',
  conductor: 'M. Castillo',
  estado: 'EnCurso',
  fechaLlegadaEstimada: '2026-11-28T23:40:00',
  pesoKg: 22000,
  descripcionCarga: 'Granos básicos a granel',
  seguimiento: [
    { id: '1', estado: 'En ruta', descripcion: 'Pasó por Comayagua CA-5 km 96, sin novedad', fecha: 'Hoy 11:52' },
    { id: '2', estado: 'Carga recolectada', descripcion: 'Bodega de Agro Insumos, San Pedro Sula', fecha: 'Hoy 06:48' },
  ]
};

export default function EnvioDetalle() {
  const { id } = useParams();
  const [envio, setEnvio] = useState<any>(mockDetalle);
  const [cargando, setCargando] = useState(false);


  return (
    <div className="max-w-6xl mx-auto">
      {/* Botón Volver */}
      <Link to="/envios" className="inline-flex items-center gap-2 text-gray-500 hover:text-ambar mb-6 transition-colors">
        <ArrowLeft size={20} />
        Volver a envíos
      </Link>

      {/* Cabecera del Envío (Estilo oscuro como el PDF) */}
      <div className="bg-asfalto-2 text-white rounded-xl p-6 md:p-8 mb-6 shadow-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-900/50 text-blue-300 px-3 py-1 rounded-full text-xs font-medium border border-blue-700/50">
                En ruta
              </span>
              <span className="text-gray-400 font-mono text-sm">{envio.codigo}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-bold mb-2">
              {envio.origen} → {envio.destino}
            </h1>
            <p className="text-gray-300 text-sm">Llegada estimada: <span className="text-ambar font-mono">{envio.fechaLlegadaEstimada}</span></p>
          </div>
          <div className="flex gap-3">
            <button className="bg-transparent border border-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm transition-colors">
              Ver ruta en mapa
            </button>
            <button className="bg-ambar hover:bg-ambar-hover text-asfalto px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              Marcar entregado
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Información de la Carga */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
            <Package size={18} className="text-ambar" /> Detalle de Carga
          </h3>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-gray-500 dark:text-gray-400">Descripción</p>
              <p className="font-medium">{envio.descripcionCarga}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400">Peso</p>
              <p className="font-mono font-medium">{envio.pesoKg.toLocaleString()} kg</p>
            </div>
          </div>
        </div>

        {/* Unidad y Conductor */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
            <Truck size={18} className="text-ambar" /> Unidad Asignada
          </h3>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-gray-500 dark:text-gray-400">Placa / Unidad</p>
              <p className="font-mono font-medium">{envio.unidad}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1"><User size={14} /> Conductor</p>
              <p className="font-medium">{envio.conductor}</p>
            </div>
          </div>
        </div>

        {/* Bitácora (Seguimiento) */}
        <div className="bg-white dark:bg-asfalto-2 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 md:col-span-1">
          <h3 className="font-semibold mb-4 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2">
            <Clock size={18} className="text-ambar" /> Bitácora de viaje
          </h3>
          <div className="relative border-l border-gray-200 dark:border-gray-700 ml-3 space-y-6">
            {envio.seguimiento.map((item: any) => (
              <div key={item.id} className="ml-6 relative">
                <span className="absolute -left-[31px] top-1 bg-ambar w-3 h-3 rounded-full border-2 border-white dark:border-asfalto-2"></span>
                <p className="text-xs text-gray-500 mb-1">{item.fecha}</p>
                <p className="text-sm font-medium">{item.estado}</p>
                <p className="text-xs text-gray-500">{item.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}