import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { useEnvios } from '@/features/envios/api/envios.queries'
import { useMonedas } from '@/features/subastas/api/subastas.queries'
import { shortCode } from '@/lib/format'
import { crearFactura, facturasKeys, type Factura } from '../api/facturas.api'

const schema = z.object({
  envioId: z.guid('Selecciona un envío completado.'),
  monedaCodigo: z.string(),
})
type Campos = z.infer<typeof schema>

interface CrearFacturaFormProps {
  facturas: Factura[]
  onCancel: () => void
  onCreated: (id: string) => void
}

export function CrearFacturaForm({ facturas, onCancel, onCreated }: CrearFacturaFormProps) {
  const client = useQueryClient()
  const envios = useEnvios({ estado: 'Completado' })
  const monedas = useMonedas()
  const facturados = new Set(facturas.map(({ envioId }) => envioId))
  const opciones = (envios.data ?? []).filter((envio) => !facturados.has(envio.id))
  const { register, handleSubmit, formState: { errors } } = useForm<Campos>({
    resolver: zodResolver(schema),
    defaultValues: { envioId: '', monedaCodigo: '' },
  })
  const crear = useMutation({
    mutationFn: ({ envioId, monedaCodigo }: Campos) => crearFactura({ envioId, monedaCodigo: monedaCodigo || null }),
    onSuccess: async (factura) => {
      client.setQueryData(facturasKeys.detalle(factura.id), factura)
      await client.invalidateQueries({ queryKey: facturasKeys.lista })
      onCreated(factura.id)
    },
  })

  return (
    <Card>
      <CardHeader title="Generar factura" />
      <form noValidate onSubmit={handleSubmit((values) => crear.mutate(values))} className="flex flex-col gap-4 p-6">
        {crear.isError && <Alert tone="error" title="No pudimos generar la factura">{crear.error.message}</Alert>}
        {envios.isError && (
          <Alert tone="error" title="No pudimos cargar los envíos">
            {envios.error.message}{' '}
            <button type="button" className="underline" onClick={() => void envios.refetch()}>Reintentar</button>
          </Alert>
        )}
        {envios.isSuccess && opciones.length === 0 && <Alert tone="info">No hay envíos completados por facturar.</Alert>}
        <fieldset disabled={crear.isPending} className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Envío"
            placeholder={envios.isPending ? 'Cargando envíos…' : 'Selecciona un envío completado'}
            disabled={opciones.length === 0}
            error={errors.envioId?.message}
            hint="El total de la factura se toma de la tarifa del envío."
            {...register('envioId')}
          >
            {opciones.map((envio) => (
              <option key={envio.id} value={envio.id}>{shortCode(envio.id)} · {envio.clienteNombre}</option>
            ))}
          </SelectField>
          <SelectField
            label="Moneda"
            optional
            placeholder="Predeterminada (HNL sin cotización)"
            hint={monedas.isError
              ? 'No pudimos cargar las monedas. Puedes usar la predeterminada.'
              : 'Si hay una cotización aceptada, se usa la moneda de esa cotización.'}
            {...register('monedaCodigo')}
          >
            {(monedas.data ?? []).map((moneda) => (
              <option key={moneda.codigo} value={moneda.codigo}>{moneda.codigo} · {moneda.nombre}</option>
            ))}
          </SelectField>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={crear.isPending}>Cancelar</Button>
          <Button type="submit" loading={crear.isPending} disabled={opciones.length === 0}>Generar factura</Button>
        </div>
      </form>
    </Card>
  )
}
