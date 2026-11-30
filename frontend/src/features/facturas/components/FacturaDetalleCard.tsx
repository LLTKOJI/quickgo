import { useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { TextField } from '@/components/ui/TextField'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { shortCode } from '@/lib/format'
import { ApiError } from '@/lib/http'
import { facturasKeys, METODOS_PAGO, obtenerFactura, registrarPago } from '../api/facturas.api'
import { fechaFactura, formatoMonto } from '../formato'

const schema = z.object({
  metodo: z.enum(METODOS_PAGO, 'Selecciona un método de pago.'),
  monto: z
    .string()
    .trim()
    .regex(/^\d+(?:[.,]\d+)?$/, 'Ingresa un monto válido.')
    .refine((value) => {
      const monto = Number(value.replace(',', '.'))
      return Number.isFinite(monto) && monto > 0
    }, 'El monto debe ser mayor que cero.'),
})
type Campos = z.infer<typeof schema>

interface FacturaDetalleCardProps {
  id: string
  puedeCobrar: boolean
  onClose: () => void
}

export function FacturaDetalleCard({ id, puedeCobrar, onClose }: FacturaDetalleCardProps) {
  const client = useQueryClient()
  const detalle = useQuery({ queryKey: facturasKeys.detalle(id), queryFn: () => obtenerFactura(id) })
  const factura = detalle.data
  const [mensaje, setMensaje] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => panel.current?.focus(), [])
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<Campos>({
    resolver: zodResolver(schema),
    defaultValues: { monto: '' },
  })
  const pago = useMutation({
    mutationFn: ({ metodo, monto }: Campos) => registrarPago(id, { metodo, monto: Number(monto.replace(',', '.')) }),
    onSuccess: async ({ estadoFactura }) => {
      await client.invalidateQueries({ queryKey: facturasKeys.all })
      reset()
      setMensaje(estadoFactura === 'Pagada' ? 'Pago registrado. La factura quedó pagada.' : 'Pago registrado.')
    },
    onError: async (error) => {
      if (error instanceof ApiError && (error.status === 400 || error.status === 409)) {
        await client.invalidateQueries({ queryKey: facturasKeys.all })
      }
    },
  })

  const onSubmit = handleSubmit((values) => {
    setMensaje(null)
    pago.reset()
    if (!factura || factura.estado !== 'Pendiente') return
    if (Number(values.monto.replace(',', '.')) > factura.saldoPendiente) {
      setError('monto', { message: 'El monto no puede exceder el saldo pendiente.' }, { shouldFocus: true })
      return
    }
    pago.mutate(values)
  })
  const puedeRegistrar = puedeCobrar && detalle.isSuccess && factura?.estado === 'Pendiente' && factura.saldoPendiente > 0

  return (
    <Card>
      <CardHeader id="factura-detalle-titulo" title={`Factura ${shortCode(id, 'FAC')}`} />
      <div ref={panel} tabIndex={-1} role="region" aria-labelledby="factura-detalle-titulo" className="flex scroll-mt-32 flex-col gap-4 p-6">
        {detalle.isPending && (
          <div role="status"><span className="sr-only">Cargando factura…</span><Skeleton className="h-12 w-full" /></div>
        )}
        {detalle.isError && (
          <Alert tone="error" title="No pudimos cargar la factura">
            {detalle.error.message}{' '}
            <button type="button" className="underline" onClick={() => void detalle.refetch()}>Reintentar</button>
          </Alert>
        )}
        {mensaje && <Alert tone="success">{mensaje}</Alert>}
        {factura && (
          <>
            <dl className="grid gap-4 rounded-control bg-papel p-4 text-label sm:grid-cols-4">
              <div><dt className="text-asfalto-3">Estado</dt><dd className="font-semibold">{factura.estado}</dd></div>
              <div><dt className="text-asfalto-3">Total</dt><dd className="font-semibold">{formatoMonto(factura.monto, factura.monedaCodigo)}</dd></div>
              <div><dt className="text-asfalto-3">Pagado</dt><dd className="font-semibold">{formatoMonto(factura.totalPagado, factura.monedaCodigo)}</dd></div>
              <div><dt className="text-asfalto-3">Saldo pendiente</dt><dd className="font-semibold">{formatoMonto(factura.saldoPendiente, factura.monedaCodigo)}</dd></div>
            </dl>
            <h3 className="font-semibold text-asfalto">Historial de pagos</h3>
            {factura.pagos.length === 0 ? (
              <p className="text-label text-asfalto-3">Aún no hay pagos registrados.</p>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell>Método</TableHeaderCell>
                  <TableHeaderCell>Monto</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {factura.pagos.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell><time dateTime={item.fechaPago}>{fechaFactura.format(new Date(item.fechaPago))}</time></TableCell>
                      <TableCell>{item.metodo}</TableCell>
                      <TableCell>{formatoMonto(item.monto, factura.monedaCodigo)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </>
        )}
        {pago.isError && <Alert tone="error" title="No pudimos registrar el pago">{pago.error.message}</Alert>}
        {puedeRegistrar && (
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4 border-t border-linea pt-4">
            <h3 className="font-semibold text-asfalto">Registrar un pago</h3>
            <fieldset disabled={pago.isPending} className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Método de pago" placeholder="Selecciona un método" error={errors.metodo?.message} {...register('metodo')}>
                {METODOS_PAGO.map((metodo) => <option key={metodo} value={metodo}>{metodo}</option>)}
              </SelectField>
              <TextField
                label={`Monto (${factura.monedaCodigo})`}
                inputMode="decimal"
                error={errors.monto?.message}
                {...register('monto')}
              />
            </fieldset>
            <Button type="submit" loading={pago.isPending} className="self-start">Registrar pago</Button>
          </form>
        )}
        <Button variant="secondary" onClick={onClose} disabled={pago.isPending} className="self-end">Cerrar detalle</Button>
      </div>
    </Card>
  )
}
