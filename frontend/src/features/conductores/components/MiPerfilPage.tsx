import { useQuery } from '@tanstack/react-query'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { extraerMensajeError, obtenerMiPerfil } from '../api/conductores.api'

export function MiPerfilPage() {
  const perfil = useQuery({ queryKey: ['conductores', 'mi-perfil'], queryFn: obtenerMiPerfil })
  const conductor = perfil.data
  const campos = conductor ? [
    ['Nombre completo', conductor.nombreCompleto],
    ['Correo electrónico', conductor.email],
    ['Teléfono', conductor.telefono],
    ['Licencia', conductor.licencia],
    ['Vence el', new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(conductor.venceLicencia))],
  ] : []

  return (
    <>
      <PageHeader title="Mi perfil" description="Consulta tus datos de conductor." />
      {perfil.isError && (
        <Alert tone="error" title="No pudimos cargar tu perfil">
          {extraerMensajeError(perfil.error)}
          <div className="mt-3">
            <Button variant="secondary" onClick={() => void perfil.refetch()}>Reintentar</Button>
          </div>
        </Alert>
      )}
      {perfil.isPending && <div role="status" aria-label="Cargando perfil"><Skeleton className="h-32 w-full" /></div>}
      {conductor && (
        <Card className="p-6">
          <dl className="grid gap-4 sm:grid-cols-2">
            {campos.map(([etiqueta, valor]) => (
              <div key={etiqueta} className="min-w-0">
                <dt className="text-label text-asfalto-3">{etiqueta}</dt>
                <dd className="break-words text-body font-medium">{valor || '—'}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </>
  )
}
