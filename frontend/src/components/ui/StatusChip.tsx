import { cn } from '@/lib/cn'

export type StatusTone = 'ruta' | 'entregado' | 'pujando' | 'alerta' | 'neutro'

const tones: Record<StatusTone, { chip: string; dot: string }> = {
  ruta: {
    chip: 'bg-chip-info text-info dark:bg-chip-info-oscuro dark:text-info-claro',
    dot: 'bg-info dark:bg-info-claro',
  },
  entregado: {
    chip: 'bg-chip-ruta text-ruta dark:bg-chip-ruta-oscuro dark:text-ruta-claro',
    dot: 'bg-ruta dark:bg-ruta-claro',
  },
  pujando: {
    chip: 'bg-ambar-claro text-ambar-texto dark:bg-chip-ambar-oscuro dark:text-ambar',
    dot: 'bg-ambar-texto dark:bg-ambar',
  },
  alerta: {
    chip: 'bg-chip-alerta text-alerta dark:bg-chip-alerta-oscuro dark:text-alerta-claro',
    dot: 'bg-alerta dark:bg-alerta-claro',
  },
  neutro: {
    chip: 'bg-linea text-asfalto-2 dark:bg-asfalto-3 dark:text-blanco',
    dot: 'bg-asfalto-3 dark:bg-linea',
  },
}

interface StatusChipProps {
  tone: StatusTone
  label: string
  className?: string
}

/** Chip de estado: color + punto + texto, nunca solo color. Radio 999 px. */
export function StatusChip({ tone, label, className }: StatusChipProps) {
  const { chip, dot } = tones[tone]
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-label font-semibold', chip, className)}>
      <span aria-hidden className={cn('size-2 shrink-0 rounded-full', dot)} />
      {label}
    </span>
  )
}
