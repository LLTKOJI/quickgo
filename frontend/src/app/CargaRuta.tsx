import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { Skeleton } from '@/components/ui/Skeleton'

/** Envuelve las páginas perezosas con un fallback de carga. */
export function CargaRuta() {
  return (
    <Suspense fallback={
      <div role="status" aria-label="Cargando página" className="grid w-full gap-4 p-4">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    }>
      <Outlet />
    </Suspense>
  )
}
