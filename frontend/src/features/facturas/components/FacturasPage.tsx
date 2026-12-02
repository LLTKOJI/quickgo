import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { shortCode } from '@/lib/format'
import { usePermisos } from '@/lib/permisos'
import { facturasKeys, listarFacturas, type EstadoFactura } from '../api/facturas.api'
import { fechaFactura, formatoMonto } from '../formato'
import { CrearFacturaForm } from './CrearFacturaForm'
import { FacturaDetalleCard } from './FacturaDetalleCard'

export function FacturasPage() {
  const esAdmin = usePermisos().can('facturas.administrar')
  const facturas = useQuery({ queryKey: facturasKeys.lista, queryFn: listarFacturas })
  const [estado, setEstado] = useState<EstadoFactura | ''>('')
  const [creando, setCreando] = useState(false)
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const visibles = (facturas.data ?? []).filter((factura) => !estado || factura.estado === estado)

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Facturas"
        description="Consulta las facturas de tu empresa, sus pagos y los saldos pendientes."
        actions={esAdmin && (
          <Button
            disabled={!facturas.isSuccess || creando || !!seleccion}
            onClick={() => { setMensaje(null); setCreando(true) }}
          >
            <Plus aria-hidden className="size-5" /> Generar factura
          </Button>
        )}
      />
      {mensaje && <Alert tone="success">{mensaje}</Alert>}
      {esAdmin && creando && facturas.data && (
        <CrearFacturaForm
          facturas={facturas.data}
          onCancel={() => setCreando(false)}
          onCreated={(id) => {
            setCreando(false)
            setEstado('')
            setSeleccion(id)
            setMensaje('Factura generada.')
          }}
        />
      )}
      {seleccion && (
        <FacturaDetalleCard
          key={seleccion}
          id={seleccion}
          puedeCobrar={esAdmin}
          onClose={() => { setSeleccion(null); setMensaje(null) }}
        />
      )}
      <SelectField
        className="sm:max-w-xs"
        label="Estado"
        placeholder="Todos los estados"
        value={estado}
        onChange={(event) => setEstado(event.target.value as EstadoFactura | '')}
      >
        <option value="Pendiente">Pendiente</option>
        <option value="Pagada">Pagada</option>
      </SelectField>
      <Card>
        {facturas.isPending ? (
          <div role="status" className="p-6"><span className="sr-only">Cargando facturas…</span><Skeleton className="h-16 w-full" /></div>
        ) : facturas.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar las facturas">{facturas.error.message}</Alert>
            <Button variant="secondary" onClick={() => void facturas.refetch()}>Reintentar</Button>
          </div>
        ) : visibles.length === 0 ? (
          <p className="p-8 text-center text-asfalto-3">{estado ? 'No hay facturas en este estado.' : 'Aún no hay facturas emitidas.'}</p>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Factura / Envío</TableHeaderCell>
              <TableHeaderCell>Emisión</TableHeaderCell>
              <TableHeaderCell>Total</TableHeaderCell>
              <TableHeaderCell>Pagado</TableHeaderCell>
              <TableHeaderCell>Saldo</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Detalle</TableHeaderCell>
            </TableHead>
            <TableBody>
              {visibles.map((factura) => (
                <TableRow key={factura.id} className="whitespace-nowrap">
                  <TableCell>
                    <p className="font-mono font-medium text-asfalto">{shortCode(factura.id, 'FAC')}</p>
                    <p className="font-mono text-label text-asfalto-3">{shortCode(factura.envioId)}</p>
                  </TableCell>
                  <TableCell><time dateTime={factura.fechaEmision}>{fechaFactura.format(new Date(factura.fechaEmision))}</time></TableCell>
                  <TableCell>{formatoMonto(factura.monto, factura.monedaCodigo)}</TableCell>
                  <TableCell>{formatoMonto(factura.totalPagado, factura.monedaCodigo)}</TableCell>
                  <TableCell>{formatoMonto(factura.saldoPendiente, factura.monedaCodigo)}</TableCell>
                  <TableCell><StatusChip tone={factura.estado === 'Pagada' ? 'entregado' : 'pujando'} label={factura.estado} /></TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      disabled={creando || !!seleccion}
                      aria-label={`Ver factura ${shortCode(factura.id, 'FAC')}`}
                      onClick={() => setSeleccion(factura.id)}
                    >
                      Ver detalle
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
