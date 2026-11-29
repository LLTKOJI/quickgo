import { useEffect, useState } from 'react'
import { StatusChip } from '@/components/ui/StatusChip'
import { cn } from '@/lib/cn'
import { formatCountdown } from '@/lib/format'

const TRES_HORAS = 3 * 3_600_000

/** Reloj compartido: se actualiza cada 30 s mientras la vista está montada. */
function useAhora(intervalo = 30_000): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervalo)
    return () => window.clearInterval(id)
  }, [intervalo])
  return ahora
}

interface CuentaRegresivaProps {
  fechaCierre: string
  /** chip: dentro de tarjetas y tablas. panel: bloque oscuro "Cierra en" del encabezado. */
  variante?: 'chip' | 'panel'
  className?: string
}

export function CuentaRegresiva({ fechaCierre, variante = 'chip', className }: CuentaRegresivaProps) {
  const ahora = useAhora()
  const restante = new Date(fechaCierre).getTime() - ahora
  const texto = formatCountdown(fechaCierre, ahora)
  const urgente = restante > 0 && restante < TRES_HORAS

  if (variante === 'panel') {
    return (
      <div className={cn('flex flex-col gap-1 rounded-card bg-asfalto px-5 py-4 text-blanco', className)}>
        <span className="text-overline uppercase text-linea/70">{restante > 0 ? 'Cierra en' : 'Estado'}</span>
        <span className={cn('font-mono text-h2 font-medium', urgente ? 'text-ambar' : 'text-blanco')}>{texto}</span>
      </div>
    )
  }

  return (
    <StatusChip
      tone={restante <= 0 ? 'neutro' : urgente ? 'alerta' : 'pujando'}
      label={restante <= 0 ? 'Cerrada' : `Cierra en ${texto}`}
      className={cn('shrink-0 font-mono font-medium', className)}
    />
  )
}
