import { Truck } from 'lucide-react'
import { cn } from '@/lib/cn'

interface LogoProps {
  tone?: 'dark' | 'light'
  className?: string
}

export function Logo({ tone = 'dark', className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span aria-hidden className="flex size-8 items-center justify-center rounded-control bg-ambar">
        <Truck className="size-5 text-asfalto" strokeWidth={2.5} />
      </span>
      <span
        className={cn('font-display text-h3 font-extrabold tracking-tight', tone === 'dark' ? 'text-asfalto' : 'text-blanco')}
      >
        QuickGo
      </span>
    </span>
  )
}
