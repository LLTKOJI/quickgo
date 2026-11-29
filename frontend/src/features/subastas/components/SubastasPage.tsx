import { getSession } from '@/lib/session'
import { MisSubastasView } from './MisSubastasView'
import { SubastasAbiertasView } from './SubastasAbiertasView'


export function SubastasPage() {
  const session = getSession()
  if (!session) return null
  return session.tipoEmpresa === 'Contratante' ? <MisSubastasView /> : <SubastasAbiertasView />
}
