import type { LoginResponse } from '@/features/login/types'

const STORAGE_KEY = 'quickgo.session'

export type Session = LoginResponse

function normalizarTipoEmpresa(tipo: unknown): Session['tipoEmpresa'] | null {
  const valor = String(tipo).toLowerCase()
  if (valor === 'contratante') return 'Contratante'
  if (valor === 'transportista') return 'Transportista'
  return null
}

export function saveSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...session, tipoEmpresa: normalizarTipoEmpresa(session.tipoEmpresa) }))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}

/** Devuelve la sesión vigente o null si no existe o el token ya expiró. */
export function getSession(): Session | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const session = JSON.parse(raw) as Session
    const expiraEn = Date.parse(session.expiraEn)
    const tipoEmpresa = normalizarTipoEmpresa(session.tipoEmpresa)
    if (!session.token || !tipoEmpresa || !Number.isFinite(expiraEn) || expiraEn <= Date.now()) {
      clearSession()
      return null
    }
    return { ...session, tipoEmpresa }
  } catch {
    clearSession()
    return null
  }
}
