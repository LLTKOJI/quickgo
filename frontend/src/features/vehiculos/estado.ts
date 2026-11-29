import type { StatusTone } from '@/components/ui/StatusChip'
import type { DocumentoVehiculo, EstadoVehiculo, PropiedadVehiculo, TipoDocumento } from './types'

export const ESTADO_VEHICULO: Record<EstadoVehiculo, { label: string; tone: StatusTone }> = {
  Disponible: { label: 'Disponible', tone: 'entregado' },
  EnServicio: { label: 'En servicio', tone: 'ruta' },
  Mantenimiento: { label: 'Mantenimiento', tone: 'pujando' },
  Baja: { label: 'De baja', tone: 'neutro' },
}

export const PROPIEDAD_LABEL: Record<PropiedadVehiculo, string> = {
  Propio: 'Propio',
  Externo: 'Externo',
}

export const TIPO_DOCUMENTO_LABEL: Record<TipoDocumento, string> = {
  Seguro: 'Seguro',
  Revision: 'Revisión técnica',
}

const DIA = 86_400_000

/** "2027-06-15" → "15/06/2027" sin desfase de zona horaria (DateOnly no tiene hora). */
export function formatFechaCorta(fecha: string): string {
  const [y, m, d] = fecha.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

/** Días entre hoy (local) y una fecha "YYYY-MM-DD". Negativo si ya pasó. */
export function diasHasta(fecha: string, now = new Date()): number {
  const [y, m, d] = fecha.slice(0, 10).split('-').map(Number)
  const objetivo = new Date(y, m - 1, d).getTime()
  const hoy = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.round((objetivo - hoy) / DIA)
}

/** Chip de vigencia: vencido (rojo), vence en ≤30 días (ámbar) o vigente (verde). */
export function vigenciaDocumento(
  documento: Pick<DocumentoVehiculo, 'fechaVencimiento' | 'vencido'>,
  now = new Date(),
): { label: string; tone: StatusTone } {
  const dias = diasHasta(documento.fechaVencimiento, now)
  if (documento.vencido || dias < 0) {
    const hace = Math.abs(dias)
    return { label: hace === 0 ? 'Vence hoy' : `Vencido hace ${hace} ${hace === 1 ? 'día' : 'días'}`, tone: 'alerta' }
  }
  if (dias === 0) return { label: 'Vence hoy', tone: 'alerta' }
  if (dias <= 30) return { label: `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}`, tone: 'pujando' }
  return { label: 'Vigente', tone: 'entregado' }
}
