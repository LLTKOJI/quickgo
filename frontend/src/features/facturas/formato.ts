import { formatMoney } from '@/lib/format'

export const fechaFactura = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium' })
const decimales = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 20 })

export function formatoMonto(valor: number, moneda: string): string {
  // El API admite pagos con más de dos decimales; el saldo debe conservarlos.
  if (valor === Number(valor.toFixed(2))) return formatMoney(valor, moneda)
  const prefijo = formatMoney(0, moneda).split(' ')[0]
  return `${prefijo} ${decimales.format(valor)}`
}
