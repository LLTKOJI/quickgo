import { Plus } from 'lucide-react'
import { ButtonLink } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { usePermisos } from '@/lib/permisos'
import { ConductorDashboard } from './ConductorDashboard'
import { ContratanteDashboard } from './ContratanteDashboard'
import { TransportistaDashboard } from './TransportistaDashboard'

const fecha = new Intl.DateTimeFormat('es-HN', { weekday: 'long', day: 'numeric', month: 'long' })

export function DashboardPage() {
  const { can } = usePermisos()
  if (!can('panel.ver')) return null

  const esCliente = can('subastas.publicar')
  const esConductor = can('conductor.perfil')
  const puedeCrearEnvio = can('envios.gestionar')
  const hoy = fecha.format(new Date())

  const description = esCliente
    ? 'Resumen de tus cargas publicadas, pujas recibidas y adjudicaciones.'
    : esConductor
      ? 'Tus envíos asignados y el estado de tu turno actual.'
      : 'Vista consolidada de envíos activos, subastas abiertas, flota disponible y documentación.'

  return (
    <>
      <PageHeader
        eyebrow={hoy.charAt(0).toUpperCase() + hoy.slice(1)}
        title="Panel de operaciones"
        description={description}
        actions={
          esCliente ? (
            <ButtonLink to="/subastas/nueva" variant="primary">
              <Plus aria-hidden className="size-5" /> Publicar carga
            </ButtonLink>
          ) : (
            puedeCrearEnvio && (
              <ButtonLink to="/envios/nuevo" variant="primary">
                <Plus aria-hidden className="size-5" /> Nueva carga
              </ButtonLink>
            )
          )
        }
      />
      {esCliente ? (
        <ContratanteDashboard />
      ) : esConductor ? (
        <ConductorDashboard />
      ) : (
        <TransportistaDashboard />
      )}
    </>
  )
}
