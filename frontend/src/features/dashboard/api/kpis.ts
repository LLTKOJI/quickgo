import type { Envio } from '@/features/envios/types'
import type { Subasta, SubastaAbierta } from '@/features/subastas/types'
import type { DocumentoPorVencer, Vehiculo } from '@/features/vehiculos/types'
import { isToday } from '@/lib/format'

/** Cálculos puros de los indicadores del panel (testeables sin red). */

export function resumenEnvios(envios: Envio[], now = Date.now()) {
  const enRuta = envios.filter((e) => e.estado === 'EnCurso').length
  const asignados = envios.filter((e) => e.estado === 'Asignado').length
  const pendientes = envios.filter((e) => e.estado === 'Pendiente').length
  const entregados = envios.filter((e) => e.estado === 'Completado').length
  const retrasados = envios.filter(
    (e) => (e.estado === 'Pendiente' || e.estado === 'Asignado') && new Date(e.fechaProgramada).getTime() < now,
  ).length
  return { enRuta, asignados, pendientes, entregados, retrasados }
}

export function resumenSubastasAbiertas(subastas: Subasta[], now = new Date()) {
  const abiertas = subastas.filter((s) => s.estado === 'Abierta')
  return {
    abiertas: abiertas.length,
    cierranHoy: abiertas.filter((s) => isToday(s.fechaCierre, now)).length,
    pujas: abiertas.reduce((total, s) => total + s.totalPujas, 0),
  }
}

/** Transportista: GET /subastas/abiertas ya trae solo abiertas (sin estado ni totalPujas). */
/** Transportista: GET /subastas/abiertas ya trae solo abiertas (sin estado ni totalPujas). */
export function resumenSubastasDisponibles(subastas: SubastaAbierta[], now = new Date()) {
  return {
    abiertas: subastas.length,
    cierranHoy: subastas.filter((s) => isToday(s.fechaCierre, now)).length,
    sinPujar: subastas.filter((s) => !s.yaPuje).length,
  }
}

export function resumenFlota(vehiculos: Vehiculo[]) {
  const activos = vehiculos.filter((v) => v.estado !== 'Baja')
  return {
    disponibles: activos.filter((v) => v.estado === 'Disponible').length,
    total: activos.length,
  }
}

export function resumenDocumentos(documentos: DocumentoPorVencer[]) {
  return { total: documentos.length, vencidos: documentos.filter((d) => d.vencido).length }
}

export function enviosActivosOrdenados(envios: Envio[], limit = 6): Envio[] {
  return envios
    .filter((e) => e.estado === 'Pendiente' || e.estado === 'Asignado' || e.estado === 'EnCurso')
    .sort((a, b) => new Date(a.fechaProgramada).getTime() - new Date(b.fechaProgramada).getTime())
    .slice(0, limit)
}

/** Prioriza el viaje en curso sobre las próximas asignaciones. */
export function envioActivoConductor(envios: Envio[]): Envio | undefined {
  const activos = enviosActivosOrdenados(envios, envios.length)
  return activos.find((envio) => envio.estado === 'EnCurso')
    ?? activos.find((envio) => envio.estado === 'Asignado')
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

/** "1 cierra hoy" / "3 cierran hoy". */
export function cierranHoy(count: number): string {
  return count === 1 ? '1 cierra hoy' : `${count} cierran hoy`
}
