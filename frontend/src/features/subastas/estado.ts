import type { StatusTone } from '@/components/ui/StatusChip'
import type { EstadoPuja, EstadoSubasta } from './types'

export const ESTADO_SUBASTA: Record<EstadoSubasta, { label: string; tone: StatusTone }> = {
  Abierta: { label: 'Pujando', tone: 'pujando' },
  Adjudicada: { label: 'Adjudicada', tone: 'entregado' },
  Cancelada: { label: 'Cancelada', tone: 'neutro' },
  Vencida: { label: 'Vencida', tone: 'alerta' },
}

export const ESTADO_PUJA: Record<EstadoPuja, { label: string; tone: StatusTone }> = {
  Activa: { label: 'Activa', tone: 'pujando' },
  Retirada: { label: 'Retirada', tone: 'neutro' },
  Ganadora: { label: 'Ganadora', tone: 'entregado' },
  Perdedora: { label: 'Perdedora', tone: 'neutro' },
}

/** Pujas activas primero y de menor a mayor monto (subasta inversa: gana la más baja). */
export function ordenarPujas<T extends { estado: EstadoPuja; monto: number }>(pujas: T[]): T[] {
  const peso = (estado: EstadoPuja) => (estado === 'Ganadora' ? 0 : estado === 'Activa' ? 1 : 2)
  return [...pujas].sort((a, b) => peso(a.estado) - peso(b.estado) || a.monto - b.monto)
}

/** Texto de una dirección para listas y resúmenes. */
export function textoDireccion(direccion: {
  callePrincipal: string
  coloniaSector: string | null
  ciudadNombre: string
}): string {
  return [direccion.callePrincipal, direccion.coloniaSector, direccion.ciudadNombre].filter(Boolean).join(', ')
}
