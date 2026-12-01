import { api } from '@/lib/api'

export type EstadoFactura = 'Pendiente' | 'Pagada'
export const METODOS_PAGO = ['Efectivo', 'Transferencia', 'Tarjeta'] as const
export type MetodoPago = (typeof METODOS_PAGO)[number]

export interface Factura {
  id: string
  envioId: string
  monto: number
  monedaCodigo: string
  estado: EstadoFactura
  fechaEmision: string
  totalPagado: number
  saldoPendiente: number
}

interface Pago {
  id: string
  metodo: MetodoPago
  monto: number
  fechaPago: string
}

export interface FacturaDetalle extends Factura {
  pagos: Pago[]
}

interface RegistrarPagoResponse extends Pago {
  facturaId: string
  saldoRestante: number
  estadoFactura: EstadoFactura
}

interface CrearFacturaRequest {
  envioId: string
  monedaCodigo: string | null
}

interface RegistrarPagoRequest {
  metodo: MetodoPago
  monto: number
}

export const facturasKeys = {
  all: ['facturas'] as const,
  lista: ['facturas', 'lista'] as const,
  detalle: (id: string) => ['facturas', 'detalle', id] as const,
}

export const listarFacturas = () => api<Factura[]>('/facturas')
export const obtenerFactura = (id: string) => api<FacturaDetalle>(`/facturas/${id}`)

export function crearFactura(body: CrearFacturaRequest) {
  return api<FacturaDetalle>('/facturas', { method: 'POST', body })
}

export function registrarPago(id: string, body: RegistrarPagoRequest) {
  return api<RegistrarPagoResponse>(`/facturas/${id}/pagos`, { method: 'POST', body })
}
