import { useState, type ReactNode } from 'react'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { SelectField } from '@/components/ui/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { useMonedas, useTiposVehiculo } from '@/features/subastas/api/subastas.queries'
import { listarRoles } from '@/features/usuarios/api/usuarios.api'
import { ApiError } from '@/lib/http'
import { usePermisos } from '@/lib/permisos'
import { useCiudades, useDepartamentos, usePaises, useResumenGeografia } from '../api/catalogos.queries'

interface TablaCatalogoProps<T> {
  titulo: string
  resultado: UseQueryResult<T[]>
  columnas: string[]
  clave: (item: T) => string
  celdas: (item: T) => ReactNode[]
  indicacion?: string
}

function TablaCatalogo<T>({ titulo, resultado, columnas, clave, celdas, indicacion }: TablaCatalogoProps<T>) {
  return (
    <Card>
      <CardHeader title={titulo} />
      {indicacion ? (
        <p className="p-6 text-label text-asfalto-3">{indicacion}</p>
      ) : resultado.isPending ? (
        <div className="p-6" role="status">
          <span className="sr-only">Cargando {titulo.toLowerCase()}…</span>
          <Skeleton className="h-20 w-full" />
        </div>
      ) : resultado.isError ? (
        <div className="flex flex-col items-start gap-4 p-6">
          <Alert tone="error" title={`No pudimos cargar ${titulo.toLowerCase()}`}>
            {resultado.error instanceof ApiError ? resultado.error.message : 'Inténtalo de nuevo.'}
          </Alert>
          <Button variant="secondary" onClick={() => void resultado.refetch()}>Reintentar</Button>
        </div>
      ) : resultado.data.length === 0 ? (
        <p className="p-6 text-label text-asfalto-3">No hay registros disponibles.</p>
      ) : (
        <Table aria-label={titulo}>
          <TableHead>
            {columnas.map((columna) => <TableHeaderCell key={columna}>{columna}</TableHeaderCell>)}
          </TableHead>
          <TableBody>
            {resultado.data.map((item) => (
              <TableRow key={clave(item)}>
                {celdas(item).map((celda, index) => <TableCell key={columnas[index]}>{celda}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}

const numero = new Intl.NumberFormat('es-HN', { maximumFractionDigits: 2 })

export function CatalogosPage() {
  const [paisId, setPaisId] = useState('')
  const [departamentoId, setDepartamentoId] = useState('')
  const paises = usePaises()
  const paisSeleccionadoId = paisId || paises.data?.[0]?.id || ''
  const geografia = useResumenGeografia(paisSeleccionadoId)
  const departamentos = useDepartamentos(paisSeleccionadoId)
  const ciudades = useCiudades(departamentoId)
  const monedas = useMonedas()
  const tipos = useTiposVehiculo()
  const esAdmin = usePermisos().can('catalogos.administrar')
  const roles = useQuery({
    queryKey: ['catalogos', 'roles'],
    queryFn: listarRoles,
    enabled: esAdmin,
  })

  return (
    <>
      <PageHeader
        eyebrow="Configuración"
        title="Catálogos"
        description="Consulta los datos de referencia de QuickGo: geografía, monedas y tipos de vehículo."
      />
      <section aria-label="Geografía" className="flex flex-col gap-4">
        <Card>
          <CardHeader title="Geografía" description="Selecciona un país y un departamento para consultar sus ciudades." />
          <div className="grid gap-4 p-6 sm:grid-cols-2">
            <SelectField
              label="País"
              placeholder="Selecciona un país"
              value={paisSeleccionadoId}
              disabled={!paises.data?.length}
              onChange={(event) => {
                setPaisId(event.target.value)
                setDepartamentoId('')
              }}
            >
              {paises.data?.map((pais) => <option key={pais.id} value={pais.id}>{pais.nombre}</option>)}
            </SelectField>
            <SelectField
              label="Departamento"
              placeholder="Selecciona un departamento"
              value={departamentoId}
              disabled={!paisSeleccionadoId || !departamentos.data?.length}
              onChange={(event) => setDepartamentoId(event.target.value)}
            >
              {departamentos.data?.map((departamento) => (
                <option key={departamento.id} value={departamento.id}>{departamento.nombre}</option>
              ))}
            </SelectField>
          </div>
          {paises.isSuccess && paises.data.length > 0 && (
            geografia.isError ? (
              <div className="px-6 pb-6">
                <Alert tone="error" title="No pudimos cargar la geografía del país">
                  {geografia.error instanceof ApiError ? geografia.error.message : 'Intentelo de nuevo.'}
                </Alert>
              </div>
            ) : geografia.isPending ? (
              <div className="flex flex-col gap-2 px-6 pb-6">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-linea px-6 pb-6">
                <div className="flex items-center justify-between gap-4 py-4 text-label">
                  <span>Departamentos</span>
                  <span className="font-mono">{numero.format(geografia.data.totalDepartamentos)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 py-4 text-label">
                  <span>Ciudades y municipios</span>
                  <span className="font-mono">{numero.format(geografia.data.totalCiudades)}</span>
                </div>
              </div>
            )
          )}
        </Card>
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <TablaCatalogo
            titulo="Países"
            resultado={paises}
            columnas={['País', 'Código ISO']}
            clave={(pais) => pais.id}
            celdas={(pais) => [pais.nombre, pais.codigoIso]}
          />
          <TablaCatalogo
            titulo="Departamentos del país"
            resultado={departamentos}
            indicacion={paisSeleccionadoId ? undefined : 'Selecciona un país.'}
            columnas={['Departamento']}
            clave={(departamento) => departamento.id}
            celdas={(departamento) => [departamento.nombre]}
          />
          <TablaCatalogo
            titulo="Ciudades"
            resultado={ciudades}
            indicacion={departamentoId ? undefined : 'Selecciona un departamento.'}
            columnas={['Ciudad', 'Código postal']}
            clave={(ciudad) => ciudad.id}
            celdas={(ciudad) => [ciudad.nombre, ciudad.codigoPostal ?? '—']}
          />
        </div>
      </section>
      <TablaCatalogo
        titulo="Monedas"
        resultado={monedas}
        columnas={['Código', 'Nombre', 'Símbolo']}
        clave={(moneda) => moneda.codigo}
        celdas={(moneda) => [moneda.codigo, moneda.nombre, moneda.simbolo ?? '—']}
      />
      <TablaCatalogo
        titulo="Tipos de vehículo"
        resultado={tipos}
        columnas={['Tipo', 'Capacidad (kg)', 'Largo (m)', 'Ancho (m)', 'Alto (m)', 'Volumen máx. (m³)']}
        clave={(tipo) => tipo.id}
        celdas={(tipo) => [tipo.nombre, tipo.capacidadKg, tipo.largoM, tipo.anchoM, tipo.altoM, tipo.volumenMaxM3]}
      />
      {esAdmin && (
        <TablaCatalogo
          titulo="Roles"
          resultado={roles}
          columnas={['Rol', 'Descripción']}
          clave={(rol) => rol.id}
          celdas={(rol) => [rol.nombre, rol.descripcion ?? '—']}
        />
      )}
    </>
  )
}
