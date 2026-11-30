import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { extraerMensajeError } from '../api/mi-empresa.api'
import { useMiEmpresa } from '../api/mi-empresa.queries'
import type { EmpresaPerfil } from '../types'

const PLANES: Record<NonNullable<EmpresaPerfil['plan']>, string> = {
  Basico: 'Básico',
  Profesional: 'Profesional',
  Empresarial: 'Empresarial',
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-label text-asfalto-3">{etiqueta}</dt>
      <dd className="break-words font-medium text-asfalto">{valor}</dd>
    </div>
  )
}

export function MiEmpresaPage() {
  const empresa = useMiEmpresa()

  return (
    <>
      <PageHeader
        eyebrow="Configuración"
        title="Mi empresa"
        description="Consulta los datos registrados de tu empresa."
      />

      {empresa.isError && (
        <Alert tone="error" title="No pudimos cargar los datos de tu empresa">
          {extraerMensajeError(empresa.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void empresa.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader title="Datos de la empresa" description="Información de solo lectura." />
        {empresa.isPending ? (
          <div className="grid gap-6 p-6 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-5 w-48 max-w-full" />
              </div>
            ))}
          </div>
        ) : empresa.data ? (
          <dl className="grid gap-6 p-6 sm:grid-cols-2">
            <Dato etiqueta="Nombre comercial" valor={empresa.data.nombreComercial} />
            <Dato etiqueta="Razón social" valor={empresa.data.razonSocial} />
            <Dato etiqueta="RTN" valor={empresa.data.rtn} />
            <Dato etiqueta="Identificador" valor={empresa.data.slug} />
            <Dato
              etiqueta="Tipo de empresa"
              valor={empresa.data.tipo === 'Contratante' ? 'Empresa cliente' : 'Empresa transportista'}
            />
            <Dato
              etiqueta="Plan"
              valor={empresa.data.plan ? PLANES[empresa.data.plan] : 'Sin plan asignado'}
            />
            <div className="flex flex-col gap-1">
              <dt className="text-label text-asfalto-3">Estado</dt>
              <dd>
                <StatusChip
                  tone={empresa.data.activa ? 'entregado' : 'alerta'}
                  label={empresa.data.activa ? 'Activa' : 'Inactiva'}
                />
              </dd>
            </div>
          </dl>
        ) : null}
      </Card>
    </>
  )
}
