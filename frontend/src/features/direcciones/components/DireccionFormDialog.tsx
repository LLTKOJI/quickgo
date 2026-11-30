import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ApiError } from '@/lib/http'
import { extraerMensajeError } from '../api/direcciones.api'
import {
  useActualizarDireccion,
  useCiudades,
  useCrearDireccion,
  useDepartamentos,
  usePaises,
} from '../api/direcciones.queries'
import { direccionSchema, type DireccionFormValues } from '../schema/direccion.schema'
import type { Direccion, DireccionRequest } from '../types'

interface DireccionFormDialogProps {
  direccion: Direccion | null
  onClose: () => void
}

const CAMPOS = new Set<string>([
  'ciudadId',
  'callePrincipal',
  'numeroExterior',
  'coloniaSector',
  'referencia',
  'lat',
  'lng',
])

const nullable = (value: string) => value.trim() || null

export function DireccionFormDialog({ direccion, onClose }: DireccionFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [errorServidor, setErrorServidor] = useState<string | null>(null)
  const paises = usePaises()
  const crear = useCrearDireccion()
  const actualizar = useActualizarDireccion()
  const editando = direccion !== null
  const guardando = crear.isPending || actualizar.isPending
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    formState: { errors },
  } = useForm<DireccionFormValues>({
    resolver: zodResolver(direccionSchema),
    mode: 'onChange',
    defaultValues: {
      paisId: '',
      departamentoId: direccion?.departamentoId ?? '',
      ciudadId: direccion?.ciudadId ?? '',
      callePrincipal: direccion?.callePrincipal ?? '',
      numeroExterior: direccion?.numeroExterior ?? '',
      coloniaSector: direccion?.coloniaSector ?? '',
      referencia: direccion?.referencia ?? '',
      lat: direccion ? String(direccion.lat) : '',
      lng: direccion ? String(direccion.lng) : '',
    },
  })

  const paisId = useWatch({ control, name: 'paisId' })
  const departamentoId = useWatch({ control, name: 'departamentoId' })
  const departamentos = useDepartamentos(paisId)
  const ciudades = useCiudades(departamentoId)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  useEffect(() => {
    if (!paisId && paises.data?.length) {
      setValue('paisId', paises.data[0].id)
    }
  }, [paisId, paises.data, setValue])

  const onSubmit = handleSubmit(async (values) => {
    setErrorServidor(null)
    const request: DireccionRequest = {
      clienteId: null,
      ciudadId: values.ciudadId,
      callePrincipal: values.callePrincipal.trim(),
      numeroExterior: nullable(values.numeroExterior),
      coloniaSector: nullable(values.coloniaSector),
      referencia: nullable(values.referencia),
      lat: Number(values.lat),
      lng: Number(values.lng),
    }

    try {
      if (direccion) {
        await actualizar.mutateAsync({ id: direccion.id, request })
      } else {
        await crear.mutateAsync(request)
      }
      onClose()
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          const nombreCampo = field.charAt(0).toLowerCase() + field.slice(1)
          if (CAMPOS.has(nombreCampo)) {
            setError(nombreCampo as keyof DireccionFormValues, { message: messages[0] })
          }
        }
      }
      setErrorServidor(extraerMensajeError(error))
    }
  })

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="direccion-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!guardando) onClose()
      }}
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-card border border-linea bg-blanco p-0 text-asfalto shadow-xl backdrop:bg-asfalto/60"
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="direccion-dialog-title" className="font-display text-h3">
              {editando ? 'Editar dirección' : 'Agregar dirección'}
            </h2>
            <p className="mt-1 text-label text-asfalto-3">
              Registra un punto de carga o entrega para publicar tus cargas.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            disabled={guardando}
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-control text-asfalto-3 hover:bg-papel"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        {errorServidor && <Alert tone="error" title="No pudimos guardar la dirección">{errorServidor}</Alert>}
        {paises.isError && <Alert tone="error" title="No pudimos cargar los países">{extraerMensajeError(paises.error)}</Alert>}
        {departamentos.isError && <Alert tone="error" title="No pudimos cargar los departamentos">{extraerMensajeError(departamentos.error)}</Alert>}
        {ciudades.isError && <Alert tone="error" title="No pudimos cargar las ciudades">{extraerMensajeError(ciudades.error)}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="País"
            placeholder={paises.isPending ? 'Cargando países…' : 'Selecciona un país'}
            disabled={paises.isPending || paises.isError || paises.data?.length === 0}
            error={errors.paisId?.message}
            {...register('paisId', {
              onChange: () => {
                setValue('departamentoId', '')
                setValue('ciudadId', '')
              },
            })}
          >
            {(paises.data ?? []).map((pais) => (
              <option key={pais.id} value={pais.id}>{pais.nombre}</option>
            ))}
          </SelectField>
          {paises.isSuccess && paises.data.length === 0 && (
            <Alert tone="info">No hay países disponibles en el catálogo.</Alert>
          )}

          <SelectField
            label="Departamento"
            placeholder={departamentos.isPending ? 'Cargando departamentos…' : 'Selecciona un departamento'}
            disabled={!paisId || departamentos.isPending || departamentos.isError}
            error={errors.departamentoId?.message}
            {...register('departamentoId', {
              onChange: () => setValue('ciudadId', ''),
            })}
          >
            {(departamentos.data ?? []).map((departamento) => (
              <option key={departamento.id} value={departamento.id}>{departamento.nombre}</option>
            ))}
          </SelectField>
          {departamentos.isSuccess && paisId && departamentos.data.length === 0 && (
            <Alert tone="info">No hay departamentos registrados para este país.</Alert>
          )}

          <SelectField
            label="Ciudad"
            placeholder={ciudades.isPending ? 'Cargando ciudades…' : 'Selecciona una ciudad'}
            disabled={!departamentoId || ciudades.isPending || ciudades.isError}
            error={errors.ciudadId?.message}
            {...register('ciudadId')}
          >
            {(ciudades.data ?? []).map((ciudad) => (
              <option key={ciudad.id} value={ciudad.id}>
                {ciudad.nombre}{ciudad.codigoPostal ? ` · ${ciudad.codigoPostal}` : ''}
              </option>
            ))}
          </SelectField>
          {ciudades.isSuccess && ciudades.data.length === 0 && (
            <Alert tone="info">No hay ciudades registradas para este departamento.</Alert>
          )}

          <TextField
            label="Dirección principal"
            maxLength={150}
            error={errors.callePrincipal?.message}
            {...register('callePrincipal')}
          />
          <TextField
            label="Número exterior"
            optional
            maxLength={20}
            error={errors.numeroExterior?.message}
            {...register('numeroExterior')}
          />
          <TextField
            label="Colonia o sector"
            optional
            maxLength={100}
            error={errors.coloniaSector?.message}
            {...register('coloniaSector')}
          />
          <TextField
            label="Referencia"
            optional
            maxLength={250}
            error={errors.referencia?.message}
            {...register('referencia')}
          />
          <TextField
            label="Latitud"
            inputMode="decimal"
            placeholder="14.0818"
            error={errors.lat?.message}
            {...register('lat')}
          />
          <TextField
            label="Longitud"
            inputMode="decimal"
            placeholder="-87.2068"
            error={errors.lng?.message}
            {...register('lng')}
          />
        </div>

        <p className="text-label text-asfalto-3">
          Las coordenadas son necesarias para ubicar el punto de carga o entrega.
        </p>

        <div className="flex flex-col-reverse gap-3 border-t border-linea pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={guardando}>Cancelar</Button>
          <Button
            type="submit"
            loading={guardando}
            disabled={paises.isError || paises.data?.length === 0}
          >
            {editando ? 'Guardar cambios' : 'Agregar dirección'}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
