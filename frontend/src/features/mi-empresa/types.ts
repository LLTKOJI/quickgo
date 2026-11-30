import type { TipoEmpresa } from '@/features/login/types'
import type { PlanEmpresa } from '@/features/registro/types'

export interface EmpresaPerfil {
  id: string
  nombreComercial: string
  razonSocial: string
  slug: string
  rtn: string
  tipo: TipoEmpresa
  plan: PlanEmpresa | null
  activa: boolean
}
