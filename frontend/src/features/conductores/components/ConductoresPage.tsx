import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusChip } from '@/components/ui/StatusChip'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { hasRole } from '@/lib/roles'
import { getSession } from '@/lib/session'
import {
  conductoresKey,
  listarConductores,
  type Conductor,
  type ConductorFiltro,
  type EstadoConductor,
  type TipoConductor,
} from '../api/conductores.api'
import { ConductorForm } from './ConductorForm'

const fechaLicencia = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeZone: 'UTC' })

export function ConductoresPage() {
  const session = getSession()
  const gestiona = session?.tipoEmpresa === 'Transportista' && hasRole(session.rol, ['Admin', 'Despachador'])
  const [filtro, setFiltro] = useState<ConductorFiltro>({})
  const [editor, setEditor] = useState<Conductor | null>(null)
  const [actualizado, setActualizado] = useState(false)
  const conductores = useQuery({ queryKey: [...conductoresKey, 'lista', filtro], queryFn: () => listarConductores(filtro) })

  function abrirEditor(conductor: Conductor) {
    setActualizado(false)
    setEditor(conductor)
  }

  return (
    <>
      <PageHeader
        eyebrow="Flota y equipo"
        title="Conductores"
        description={gestiona ? 'Consulta las licencias y administra los conductores de tu empresa.' : 'Consulta tus datos y licencia de conducir.'}
        actions={gestiona && (
          <ButtonLink to="/conductores/nuevo" variant="primary"><Plus aria-hidden className="size-5" /> Registrar conductor</ButtonLink>
        )}
      />
      {actualizado && <Alert tone="success">Conductor actualizado.</Alert>}
      {gestiona && editor && (
        <ConductorForm
          conductor={editor}
          onCancel={() => setEditor(null)}
          onSaved={() => { setEditor(null); setActualizado(true) }}
        />
      )}
      {gestiona && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Estado"
            placeholder="Todos los estados"
            value={filtro.estado ?? ''}
            onChange={(event) => setFiltro({ ...filtro, estado: (event.target.value || undefined) as EstadoConductor | undefined })}
          >
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
          </SelectField>
          <SelectField
            label="Tipo de conductor"
            placeholder="Todos los tipos"
            value={filtro.tipoConductor ?? ''}
            onChange={(event) => setFiltro({ ...filtro, tipoConductor: (event.target.value || undefined) as TipoConductor | undefined })}
          >
            <option value="Interno">Interno</option>
            <option value="Externo">Externo</option>
          </SelectField>
        </div>
      )}
      <Card>
        {conductores.isPending ? (
          <div role="status" className="p-6"><span className="sr-only">Cargando conductores…</span><Skeleton className="h-16 w-full" /></div>
        ) : conductores.isError ? (
          <div className="flex flex-col items-start gap-4 p-6">
            <Alert tone="error" title="No pudimos cargar los conductores">{conductores.error.message}</Alert>
            <Button variant="secondary" onClick={() => void conductores.refetch()}>Reintentar</Button>
          </div>
        ) : conductores.data.length === 0 ? (
          <p className="p-8 text-center text-asfalto-3">
            {filtro.estado || filtro.tipoConductor ? 'No hay conductores con estos filtros.' : 'Aún no hay conductores registrados.'}
          </p>
        ) : (
          <Table>
            <TableHead>
              <TableHeaderCell>Conductor</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Licencia</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              {gestiona && <TableHeaderCell>Acciones</TableHeaderCell>}
            </TableHead>
            <TableBody>
              {conductores.data.map((conductor) => (
                <TableRow key={conductor.id}>
                  <TableCell>
                    <Link to={`/conductores/${conductor.id}`} className="font-medium text-asfalto underline underline-offset-2">
                      {conductor.nombreCompleto}
                    </Link>
                    {conductor.telefono && <p className="text-label text-asfalto-3">{conductor.telefono}</p>}
                    {conductor.email && <p className="text-label text-asfalto-3">{conductor.email}</p>}
                  </TableCell>
                  <TableCell>
                    <p>{conductor.tipoConductor}</p>
                    <p className="whitespace-nowrap text-label text-asfalto-3">{conductor.tieneAcceso ? 'Con acceso' : 'Sin acceso'}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-mono">{conductor.licencia || '—'}</p>
                    {conductor.venceLicencia && (
                      <p className="whitespace-nowrap text-label text-asfalto-3">
                        Vence el <time dateTime={conductor.venceLicencia}>{fechaLicencia.format(new Date(conductor.venceLicencia))}</time>
                      </p>
                    )}
                  </TableCell>
                  <TableCell><StatusChip tone={conductor.estado === 'Activo' ? 'entregado' : 'neutro'} label={conductor.estado} /></TableCell>
                  {gestiona && (
                    <TableCell>
                      <Button variant="ghost" disabled={!!editor} aria-label={`Editar a ${conductor.nombreCompleto}`} onClick={() => abrirEditor(conductor)}>Editar</Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  )
}
