import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck, FileText, Plus, ShieldCheck } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { QueryErrorAlert } from '@/components/ui/QueryErrorAlert'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { TextField } from '@/components/ui/TextField'
import { cn } from '@/lib/cn'
import { extraerMensajeError, toCrearDocumentoRequest } from '../api/vehiculos.api'
import { useCrearDocumento, useDocumentos } from '../api/vehiculos.queries'
import { formatFechaCorta, TIPO_DOCUMENTO_LABEL, vigenciaDocumento } from '../estado'
import { documentoSchema, type DocumentoFormValues } from '../schema/vehiculo.schema'

interface DocumentosCardProps {
  vehiculoId: string
  /** POST de documentos: solo Admin. */
  puedeAgregar: boolean
  /** El vehículo dado de baja ya no recibe documentos. */
  deBaja: boolean
}

/** GET y POST /vehiculos/{id}/documentos. */
export function DocumentosCard({ vehiculoId, puedeAgregar, deBaja }: DocumentosCardProps) {
  const documentos = useDocumentos(vehiculoId)
  const crear = useCrearDocumento(vehiculoId)
  const [guardado, setGuardado] = useState(false)
  const [ahora] = useState(() => new Date())

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DocumentoFormValues>({
    resolver: zodResolver(documentoSchema),
    mode: 'onChange',
    defaultValues: { tipo: 'Seguro', numero: '', fechaVencimiento: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setGuardado(false)
    try {
      await crear.mutateAsync(toCrearDocumentoRequest(values))
      reset({ tipo: values.tipo, numero: '', fechaVencimiento: '' })
      setGuardado(true)
    } catch {
      // El mensaje del servidor se muestra con crear.error.
    }
  })

  const lista = [...(documentos.data ?? [])].sort((a, b) => a.fechaVencimiento.localeCompare(b.fechaVencimiento))

  return (
    <Card aria-labelledby="documentos-title">
      <CardHeader id="documentos-title" title="Documentos" description="Avisamos 30 días antes de que venzan." />

      {documentos.isError ? (
        <div className="p-6">
          <QueryErrorAlert title="No pudimos cargar los documentos" message={extraerMensajeError(documentos.error)}
            onRetry={() => void documentos.refetch()} retrying={documentos.isFetching} />
        </div>
      ) : documentos.isPending ? (
        <div className="flex flex-col gap-3 p-6">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : lista.length === 0 ? (
        <p className="flex items-center gap-2 px-6 pb-6 text-label text-asfalto-3">
          <FileText aria-hidden className="size-4" /> Sin documentos registrados. Sin un seguro vigente, la unidad
          aparece como “Sin seguro vigente”.
        </p>
      ) : (
        <ul className="divide-y divide-linea border-t border-linea">
          {lista.map((documento) => {
            const vigencia = vigenciaDocumento(documento, ahora)
            return (
              <li key={documento.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-control',
                    vigencia.tone === 'entregado' && 'bg-ruta/10 text-ruta',
                    vigencia.tone === 'pujando' && 'bg-ambar-claro text-ambar-texto',
                    vigencia.tone === 'alerta' && 'bg-alerta/10 text-alerta',
                  )}
                >
                  {documento.tipo === 'Seguro' ? (
                    <ShieldCheck aria-hidden className="size-5" />
                  ) : (
                    <CircleCheck aria-hidden className="size-5" />
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-semibold text-asfalto">{TIPO_DOCUMENTO_LABEL[documento.tipo]}</span>
                  <span className="text-label text-asfalto-3">
                    Número <span className="font-mono">{documento.numero}</span> · vence{' '}
                    <span className="font-mono">{formatFechaCorta(documento.fechaVencimiento)}</span>
                  </span>
                </div>
                <StatusChip tone={vigencia.tone} label={vigencia.label} />
              </li>
            )
          })}
        </ul>
      )}

      {puedeAgregar && !deBaja && (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4 border-t border-linea bg-papel/60 p-6">
          <p className="flex items-center gap-2 text-body font-semibold text-asfalto">
            <Plus aria-hidden className="size-4" /> Agregar documento
          </p>
          {crear.isError && <Alert tone="error">{extraerMensajeError(crear.error)}</Alert>}
          {guardado && !crear.isError && <Alert tone="success">Documento guardado.</Alert>}
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Tipo" error={errors.tipo?.message} {...register('tipo')}>
              <option value="Seguro">Seguro</option>
              <option value="Revision">Revisión técnica</option>
            </SelectField>
            <TextField
              label="Número"
              mono
              maxLength={80}
              autoComplete="off"
              placeholder="88-4392"
              error={errors.numero?.message}
              {...register('numero')}
            />
            <TextField
              label="Vence"
              type="date"
              mono
              error={errors.fechaVencimiento?.message}
              {...register('fechaVencimiento')}
            />
          </div>
          <Button type="submit" loading={isSubmitting} className="w-fit">
            Guardar documento
          </Button>
        </form>
      )}
    </Card>
  )
}
