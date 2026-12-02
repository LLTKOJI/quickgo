import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/**
 * Tabla densa del DS con desplazamiento horizontal local, también desde el teclado.
 * El contenedor delimita los elementos posicionados en absoluto, como los encabezados sr-only.
 */
export function Table({ className, children, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div
      className="relative w-full min-w-0 max-w-full overflow-x-auto focus-visible:-outline-offset-2"
      tabIndex={0}
      role="region"
      aria-label={props['aria-label'] ?? 'Tabla desplazable'}
      aria-labelledby={props['aria-labelledby']}
    >
      <table className={cn('w-full border-collapse text-left text-label', className)} {...props}>
        {children}
      </table>
    </div>
  )
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-linea bg-papel">
      <tr>{children}</tr>
    </thead>
  )
}

export function TableHeaderCell({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn('whitespace-nowrap px-3 py-3 text-overline uppercase text-asfalto-3 sm:px-4', className)}
      {...props}
    />
  )
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-linea">{children}</tbody>
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('transition-colors hover:bg-papel/60', className)} {...props} />
}

export function TableCell({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-3 py-3 align-middle text-asfalto sm:px-4', className)} {...props} />
}
