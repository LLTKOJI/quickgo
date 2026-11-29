import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { SelectField } from '@/components/ui/SelectField'
import { TextAreaField } from '@/components/ui/TextAreaField'
import { TextField } from '@/components/ui/TextField'
import { useCiudades, useDepartamentos, usePaises } from '@/features/catalogos/api/catalogos.queries'
import { nombreCliente, type Cliente } from '@/features/clientes/types'
import { ApiError } from '@/lib/http'
import { useGuardarDireccion, type Direccion } from '../api/direcciones.queries'

function coordenada(nombre: string, limite: number) {
  return z.string().trim()
    .min(1, `Ingresa la ${nombre}.`)
    .regex(/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i, `Ingresa un número para la ${nombre}.`)
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(z.number().min(-limite, `Ingresa un valor entre ${-limite} y ${limite}.`)
      .max(limite, `Ingresa un valor entre ${-limite} y ${limite}.`))
}

const schema = z.object({
  clienteId: z.union([z.literal(''), z.guid()], { error: 'Selecciona un cliente válido.' }).transform((value) => value || null),
  ciudadId: z.guid({ error: 'Selecciona una ciudad.' }),
  callePrincipal: z.string().trim().min(1, 'Ingresa la calle principal.').max(150),
  numeroExterior: z.string().trim().max(20).transform((value) => value || null),
  coloniaSector: z.string().trim().max(100).transform((value) => value || null),
  referencia: z.string().trim().max(250).transform((value) => value || null),
  lat: coordenada('latitud', 90),
  lng: coordenada('longitud', 180),
})

interface DireccionFormProps {
  direccion?: Direccion
  clienteInicial: string
  clientes?: Cliente[]
  puedeElegirCliente: boolean
  onCancel: () => void
  onSaved: () => void
}

export function DireccionForm({ direccion, clienteInicial, clientes, puedeElegirCliente, onCancel, onSaved }: DireccionFormProps) {
  const [paisId, setPaisId] = useState('')
  const [departamentoId, setDepartamentoId] = useState('')
  const paises = usePaises()
  const departamentos = useDepartamentos(paisId)
  const ciudades = useCiudades(departamentoId)
  const guardar = useGuardarDireccion(direccion?.id)
  const { control, register, handleSubmit, setValue, clearErrors, formState: { errors } } =
    useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
      resolver: zodResolver(schema),
      defaultValues: {
        clienteId: direccion ? (direccion.clienteId ?? '') : clienteInicial,
        ciudadId: direccion?.ciudadId ?? '',
        callePrincipal: direccion?.callePrincipal ?? '',
        numeroExterior: direccion?.numeroExterior ?? '',
        coloniaSector: direccion?.coloniaSector ?? '',
        referencia: direccion?.referencia ?? '',
        lat: direccion ? String(direccion.lat) : '',
        lng: direccion ? String(direccion.lng) : '',
      },
    })

  const errorCatalogo = [paises, departamentos, ciudades].find((resultado) => resultado.isError)

  function cambiarDepartamento(id: string) {
    setDepartamentoId(id)
    setValue('ciudadId', direccion?.ciudadId ?? '', { shouldDirty: true })
    clearErrors('ciudadId')
  }

  return (
    <Card>
      <CardHeader title={direccion ? 'Editar dirección' : 'Nueva dirección'} />
      <form noValidate onSubmit={handleSubmit((body) => guardar.mutate(body, { onSuccess: onSaved }))} className="p-6">
        <fieldset disabled={guardar.isPending} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <legend className="sr-only">Datos de la dirección</legend>
          {puedeElegirCliente ? (
            <Controller
              control={control}
              name="clienteId"
              render={({ field, fieldState }) => (
                <SelectField
                  {...field}
                  label="Cliente"
                  placeholder="Sin cliente"
                  optional
                  disabled={!clientes}
                  error={fieldState.error?.message}
                >
                  {field.value && !clientes?.some((cliente) => cliente.id === field.value) && (
                    <option value={field.value}>Cliente vinculado</option>
                  )}
                  {clientes?.map((cliente) => (
                    <option key={cliente.id} value={cliente.id}>{nombreCliente(cliente)}</option>
                  ))}
                </SelectField>
              )}
            />
          ) : direccion?.clienteId ? (
            <p className="self-end pb-3 text-label text-asfalto-3">Se conserva el cliente vinculado.</p>
          ) : null}
          <SelectField
            label="País"
            placeholder={paises.isPending ? 'Cargando países…' : 'Selecciona un país'}
            value={paisId}
            disabled={!paises.data?.length}
            onChange={(event) => {
              setPaisId(event.target.value)
              cambiarDepartamento('')
            }}
          >
            {paises.data?.map((pais) => <option key={pais.id} value={pais.id}>{pais.nombre}</option>)}
          </SelectField>
          <SelectField
            label="Departamento"
            placeholder={paisId && departamentos.isPending ? 'Cargando departamentos…' : 'Selecciona un departamento'}
            value={departamentoId}
            disabled={!departamentos.data?.length}
            onChange={(event) => cambiarDepartamento(event.target.value)}
          >
            {departamentos.data?.map((departamento) => (
              <option key={departamento.id} value={departamento.id}>{departamento.nombre}</option>
            ))}
          </SelectField>
          <Controller
            control={control}
            name="ciudadId"
            render={({ field, fieldState }) => (
              <SelectField
                {...field}
                label="Ciudad"
                placeholder={departamentoId && ciudades.isPending ? 'Cargando ciudades…' : 'Selecciona una ciudad'}
                required
                disabled={!direccion && !ciudades.data?.length}
                error={fieldState.error?.message}
                hint={direccion && !departamentoId ? 'Para cambiarla, selecciona país y departamento.' : undefined}
              >
                {direccion && !ciudades.data?.some((ciudad) => ciudad.id === direccion.ciudadId) && (
                  <option value={direccion.ciudadId}>{direccion.ciudadNombre || 'Ciudad actual'}</option>
                )}
                {ciudades.data?.map((ciudad) => (
                  <option key={ciudad.id} value={ciudad.id}>
                    {ciudad.nombre}{ciudad.codigoPostal ? ` · ${ciudad.codigoPostal}` : ''}
                  </option>
                ))}
              </SelectField>
            )}
          />
          <TextField label="Calle principal" maxLength={150} required error={errors.callePrincipal?.message} {...register('callePrincipal')} />
          <TextField label="Número exterior" maxLength={20} optional error={errors.numeroExterior?.message} {...register('numeroExterior')} />
          <TextField label="Colonia o sector" maxLength={100} optional error={errors.coloniaSector?.message} {...register('coloniaSector')} />
          <TextField label="Latitud" inputMode="decimal" mono required error={errors.lat?.message} {...register('lat')} />
          <TextField label="Longitud" inputMode="decimal" mono required error={errors.lng?.message} {...register('lng')} />
          <TextAreaField className="sm:col-span-2 xl:col-span-3" label="Referencia" maxLength={250} rows={3} optional error={errors.referencia?.message} {...register('referencia')} />
        </fieldset>
        {errorCatalogo && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Alert tone="error" title="No pudimos cargar el catálogo geográfico">
              {errorCatalogo.error instanceof ApiError ? errorCatalogo.error.message : 'Inténtalo de nuevo.'}
            </Alert>
            <Button variant="secondary" onClick={() => void errorCatalogo.refetch()}>Reintentar catálogo</Button>
          </div>
        )}
        {guardar.isError && (
          <Alert className="mt-4" tone="error" title="No pudimos guardar la dirección">
            {guardar.error instanceof ApiError ? guardar.error.message : 'Inténtalo de nuevo.'}
          </Alert>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" disabled={guardar.isPending} onClick={onCancel}>Cancelar</Button>
          <Button type="submit" loading={guardar.isPending}>Guardar dirección</Button>
        </div>
      </form>
    </Card>
  )
}
