import type { StatusTone } from '@/components/ui/StatusChip'
import type { Envio, EstadoEnvio } from './types'

export const ESTADOS_ACTIVOS: EstadoEnvio[] = ['Pendiente', 'Asignado', 'EnCurso']

export const ESTADO_ENVIO: Record<EstadoEnvio, { label: string; tone: StatusTone }> = {
  Pendiente: { label: 'Pendiente', tone: 'neutro' },
  Asignado: { label: 'Asignado', tone: 'pujando' },
  EnCurso: { label: 'En ruta', tone: 'ruta' },
  Completado: { label: 'Entregado', tone: 'entregado' },
  Cancelado: { label: 'Cancelado', tone: 'neutro' },
}

/** El historial de seguimiento puede incluir estados libres en registros anteriores. */
export function etiquetaEstadoEnvio(estado: string): string {
  return Object.hasOwn(ESTADO_ENVIO, estado) ? ESTADO_ENVIO[estado as EstadoEnvio].label : estado
}

/** Estado visible del envío: un Pendiente/Asignado con la fecha programada vencida se muestra como Retrasado. */
export function estadoVisualEnvio(envio: Pick<Envio, 'estado' | 'fechaProgramada'>, now = Date.now()): {
  label: string
  tone: StatusTone
} {
  if (
    (envio.estado === 'Pendiente' || envio.estado === 'Asignado') &&
    new Date(envio.fechaProgramada).getTime() < now
  ) {
    return { label: 'Retrasado', tone: 'alerta' }
  }

  return ESTADO_ENVIO[envio.estado]
}
