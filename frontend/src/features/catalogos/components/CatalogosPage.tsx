import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@/components/ui/Table'
import { useMonedas, useResumenGeografia, useTiposVehiculo } from '../api/catalogos.queries'

const numero = new Intl.NumberFormat('es-HN', { maximumFractionDigits: 2 })

function formatoMedida(valor: number) {
  return valor > 0 ? numero.format(valor) : '—'
}

export function CatalogosPage() {
  const tipos = useTiposVehiculo()
  const monedas = useMonedas()
  const geografia = useResumenGeografia()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Configuración"
        title="Catálogos"
        description="Datos base que usan envíos, subastas y direcciones."
      />

      <section aria-label="Tipos de vehículo">
        <Card>
          <CardHeader
            id="tipos-vehiculo-title"
            title="Tipos de vehículo"
            description={tipos.isSuccess ? `${tipos.data.length} tipos registrados` : 'Capacidad y dimensiones'}
          />

          {tipos.isError ? (
            <div className="p-6">
              <Alert tone="error" title="No pudimos cargar los tipos de vehículo">
                <div className="flex flex-wrap items-center gap-3">
                  <span>Revisa tu conexión e inténtalo de nuevo.</span>
                  <Button variant="secondary" onClick={() => void tipos.refetch()}>
                    Reintentar
                  </Button>
                </div>
              </Alert>
            </div>
          ) : (
            <Table aria-labelledby="tipos-vehiculo-title">
              <TableHead>
                <TableHeaderCell>Tipo</TableHeaderCell>
                <TableHeaderCell>Capacidad</TableHeaderCell>
                <TableHeaderCell>Largo × ancho × alto</TableHeaderCell>
                <TableHeaderCell>Volumen máximo</TableHeaderCell>
              </TableHead>
              <TableBody>
                {tipos.isPending ? (
                  Array.from({ length: 4 }, (_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 4 }, (_, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                    ))}
                  </TableRow>
                ))
                ) : tipos.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-asfalto-3">
                      No hay tipos de vehículo registrados.
                    </TableCell>
                  </TableRow>
                ) : (
                  tipos.data.map((tipo) => (
                    <TableRow key={tipo.id}>
                      <TableCell className="font-semibold">{tipo.nombre}</TableCell>
                      <TableCell className="whitespace-nowrap font-mono">
                        {numero.format(tipo.capacidadKg)} kg
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono">
                        {formatoMedida(tipo.largoM)} × {formatoMedida(tipo.anchoM)} × {formatoMedida(tipo.altoM)} m
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono">
                        {tipo.volumenMaxM3 > 0 ? `${numero.format(tipo.volumenMaxM3)} m³` : '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-label="Monedas">
          <Card>
            <CardHeader
              id="monedas-title"
              title="Monedas"
              description={monedas.isSuccess ? `${monedas.data.length} monedas disponibles` : 'Catálogo de solo lectura'}
            />

            {monedas.isError ? (
              <div className="p-6">
                <Alert tone="error" title="No pudimos cargar las monedas">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Revisa tu conexión e inténtalo de nuevo.</span>
                    <Button variant="secondary" onClick={() => void monedas.refetch()}>
                      Reintentar
                    </Button>
                  </div>
                </Alert>
              </div>
            ) : (
              <Table aria-labelledby="monedas-title">
                <TableHead>
                  <TableHeaderCell>Código</TableHeaderCell>
                  <TableHeaderCell>Nombre</TableHeaderCell>
                  <TableHeaderCell>Símbolo</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {monedas.isPending ? (
                    Array.from({ length: 2 }, (_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: 3 }, (_, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-24" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : monedas.data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="py-8 text-center text-asfalto-3">
                        No hay monedas disponibles.
                      </TableCell>
                    </TableRow>
                  ) : (
                    monedas.data.map((moneda) => (
                      <TableRow key={moneda.codigo}>
                        <TableCell className="font-mono font-semibold">{moneda.codigo}</TableCell>
                        <TableCell>{moneda.nombre}</TableCell>
                        <TableCell className="text-right font-mono">{moneda.simbolo ?? '—'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </Card>
        </section>

        <section aria-label="Geografía">
          <Card>
            <CardHeader id="geografia-title" title="Geografía" description="Catálogo de solo lectura" />
            {geografia.isError ? (
              <div className="p-6">
                <Alert tone="error" title="No pudimos cargar el catálogo geográfico">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Revisa tu conexión e inténtalo de nuevo.</span>
                    <Button variant="secondary" onClick={() => void geografia.refetch()}>
                      Reintentar
                    </Button>
                  </div>
                </Alert>
              </div>
            ) : (
              <div className="divide-y divide-linea px-6">
                {geografia.isPending ? (
                  Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="flex items-center justify-between gap-4 py-4">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-4 py-4 text-label">
                      <span>Países</span>
                      <span className="text-right font-mono">
                        {numero.format(geografia.data.paises.length)}
                        {geografia.data.paises.length > 0 &&
                          ` · ${geografia.data.paises.map((pais) => pais.codigoIso).join(', ')}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-4 text-label">
                      <span>Departamentos</span>
                      <span className="font-mono">{numero.format(geografia.data.totalDepartamentos)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-4 text-label">
                      <span>Ciudades y municipios</span>
                      <span className="font-mono">{numero.format(geografia.data.totalCiudades)}</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>
        </section>
      </div>
    </div>
  )
}
