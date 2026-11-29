import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { enviosApi } from '../api/enviosApi';
import { catalogosApi } from '../api/catalogosApi';

// Esquema Zod: Ahora los IDs son strings requeridos
const envioSchema = z.object({
  clienteId: z.string().min(1, "Selecciona un cliente"),
  origenDireccionId: z.string().min(1, "Selecciona el origen"),
  destinoDireccionId: z.string().min(1, "Selecciona el destino"),
  tipoVehiculoId: z.string().min(1, "Selecciona el tipo de vehículo"),
  descripcion: z.string().min(5, "Describe la carga brevemente"),
  pesoKg: z.number().min(1, "El peso debe ser mayor a 0"),
});

type EnvioFormData = z.infer<typeof envioSchema>;

export default function EnvioNuevo() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<EnvioFormData>({
    resolver: zodResolver(envioSchema)
  });

  // Estados para los catálogos
  const [clientes, setClientes] = useState<any[]>([]);
  const [direcciones, setDirecciones] = useState<any[]>([]);
  const [tiposVehiculo, setTiposVehiculo] = useState<any[]>([]);

  // Cargar catálogos al montar el componente
  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [resClientes, resDirecciones, resTipos] = await Promise.all([
          catalogosApi.getClientes(),
          catalogosApi.getDirecciones(),
          catalogosApi.getTiposVehiculo()
        ]);
        setClientes(resClientes);
        setDirecciones(resDirecciones);
        setTiposVehiculo(resTipos);
      } catch (error) {
        console.error("Error cargando catálogos", error);
      }
    };
    cargarCatalogos();
  }, []);

  const onSubmit = async (data: EnvioFormData) => {
    try {
      // Agregamos la fecha de recogida actual
      const payload = {
        ...data,
        fechaRecogida: new Date().toISOString(),
      };
      
      console.log("Enviando:", payload);
      await enviosApi.crearEnvio(payload);
      alert("¡Envío creado exitosamente!");
      navigate('/envios');
    } catch (error: any) {
      console.error(error);
      alert(error.response?.data?.title || "Error al crear el envío");
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => navigate('/envios')} className="inline-flex items-center gap-2 text-gray-500 hover:text-ambar mb-6 transition-colors">
        <ArrowLeft size={20} />
        Volver a envíos
      </button>

      <div className="bg-white dark:bg-asfalto-2 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 md:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold">Publicar nueva carga</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Ingresa los detalles del envío.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          
          {/* Cliente */}
          <div>
            <label className="block text-sm font-medium mb-2">Cliente</label>
            <select {...register('clienteId')} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none">
              <option value="">Seleccione un cliente...</option>
              {clientes.map((c: any) => (
                <option key={c.id} value={c.id}>{c.nombreComercial || c.razonSocial || 'Cliente sin nombre'}</option>
              ))}
            </select>
            {errors.clienteId && <span className="text-alerta text-xs mt-1 block">{errors.clienteId.message}</span>}
          </div>

          {/* Direcciones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Dirección de Origen</label>
              <select {...register('origenDireccionId')} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none">
                <option value="">Seleccione origen...</option>
                {direcciones.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.ciudad} - {d.callePrincipal}</option>
                ))}
              </select>
              {errors.origenDireccionId && <span className="text-alerta text-xs mt-1 block">{errors.origenDireccionId.message}</span>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Dirección de Destino</label>
              <select {...register('destinoDireccionId')} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none">
                <option value="">Seleccione destino...</option>
                {direcciones.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.ciudad} - {d.callePrincipal}</option>
                ))}
              </select>
              {errors.destinoDireccionId && <span className="text-alerta text-xs mt-1 block">{errors.destinoDireccionId.message}</span>}
            </div>
          </div>

          {/* Tipo Vehículo y Peso */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Tipo de Vehículo</label>
              <select {...register('tipoVehiculoId')} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none">
                <option value="">Seleccione tipo...</option>
                {tiposVehiculo.map((t: any) => (
                  <option key={t.id} value={t.id}>{t.nombre}</option>
                ))}
              </select>
              {errors.tipoVehiculoId && <span className="text-alerta text-xs mt-1 block">{errors.tipoVehiculoId.message}</span>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Peso (kg)</label>
              <input type="number" {...register('pesoKg', { valueAsNumber: true })} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none" placeholder="Ej: 22000" />
              {errors.pesoKg && <span className="text-alerta text-xs mt-1 block">{errors.pesoKg.message}</span>}
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-medium mb-2">Descripción de la carga</label>
            <textarea {...register('descripcion')} rows={3} className="w-full px-4 py-2.5 bg-papel dark:bg-asfalto border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-ambar outline-none resize-none" placeholder="Ej: Granos básicos a granel..."></textarea>
            {errors.descripcion && <span className="text-alerta text-xs mt-1 block">{errors.descripcion.message}</span>}
          </div>

          {/* Botones */}
          <div className="flex justify-end gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <button type="button" onClick={() => navigate('/envios')} className="px-6 py-2.5 border border-gray-300 dark:border-gray-700 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-asfalto transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 bg-ambar hover:bg-ambar-hover text-asfalto px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50">
              <Save size={20} />
              {isSubmitting ? 'Guardando...' : 'Guardar Envío'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}