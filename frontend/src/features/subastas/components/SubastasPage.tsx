import { usePermisos } from '@/lib/permisos'
import { MisSubastasView } from './MisSubastasView'
import { SubastasAbiertasView } from './SubastasAbiertasView'


export function SubastasPage() {
  const { can } = usePermisos()
  if (can('subastas.publicar')) return <MisSubastasView />
  return can('subastas.pujar') ? <SubastasAbiertasView /> : null
}
