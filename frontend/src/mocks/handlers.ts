import { ApiError } from '@/lib/http'
import { coincideBusqueda, terminosBusqueda } from '@/lib/busqueda'
import { nombreCliente } from '@/features/clientes/types'
import type { ActualizarUsuarioRequest, CrearUsuarioRequest, Usuario } from '@/features/usuarios/types'
import type { Envio, EnvioDetalle } from '@/features/envios/types'
import type { ActualizarConductorRequest, Conductor, CrearConductorRequest } from '@/features/conductores/api/conductores.api'
import type { PujaDetalle, Subasta, SubastaAbierta } from '@/features/subastas/types'
import type { Asignacion, DocumentoVehiculo, Vehiculo } from '@/features/vehiculos/types'
import type { Contacto, ContactoRequest } from '@/features/contactos/types'
import type { Ciudad, Departamento, Direccion, DireccionRequest, Pais } from '@/features/direcciones/types'
import type { EmpresaPerfil } from '@/features/mi-empresa/types'
import type { MetodoPago } from '@/features/facturas/api/facturas.api'
import {
  conductores,
  DEMO_PASSWORD,
  demoRoles,
  clientes,
  usuariosDemo,
  demoUsers,
  direcciones,
  documentosVehiculo,
  asignaciones,
  envios,
  facturas,
  cotizaciones,
  MI_EMPRESA,
  monedas,
  pujas,
  subastas,
  tiposVehiculo,
  vehiculos,
  type CotizacionDemo,
  type FacturaDemo,
} from './data'

interface MockOptions {
  method: string
  body?: unknown
  token?: string
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const demoPasswords: Record<string, string> = {}
const contactosDemo = new Map<string, Contacto[]>()
const empresasPorCuenta = new Map<string, EmpresaPerfil>([
  ['cliente@quickgo.demo', {
    id: 'e-agro-insumos-demo',
    nombreComercial: 'Agro Insumos Honduras',
    razonSocial: 'Agro Insumos Honduras S.A.',
    slug: 'agro-insumos-honduras',
    rtn: '08010000000000',
    tipo: 'Contratante',
    plan: 'Basico',
    activa: true,
  }],
])
const paisesDemo: Pais[] = [{ id: 'p-hnd', nombre: 'Honduras', codigoIso: 'HND' }]
const departamentosDemo: Departamento[] = [
  { id: 'd-cortes', paisId: 'p-hnd', nombre: 'Cortés' },
  { id: 'd-francisco-morazan', paisId: 'p-hnd', nombre: 'Francisco Morazán' },
  { id: 'd-atlantida', paisId: 'p-hnd', nombre: 'Atlántida' },
  { id: 'd-choluteca', paisId: 'p-hnd', nombre: 'Choluteca' },
  { id: 'd-comayagua', paisId: 'p-hnd', nombre: 'Comayagua' },
]
const ciudadesDemo: Ciudad[] = [
  { id: 'c-d-sps', departamentoId: 'd-cortes', nombre: 'San Pedro Sula', codigoPostal: null },
  { id: 'c-d-tgu', departamentoId: 'd-francisco-morazan', nombre: 'Tegucigalpa', codigoPostal: null },
  { id: 'c-d-lce', departamentoId: 'd-atlantida', nombre: 'La Ceiba', codigoPostal: null },
  { id: 'c-d-cho', departamentoId: 'd-choluteca', nombre: 'Choluteca', codigoPostal: null },
  { id: 'c-d-pco', departamentoId: 'd-cortes', nombre: 'Puerto Cortés', codigoPostal: null },
  { id: 'c-d-cmy', departamentoId: 'd-comayagua', nombre: 'Comayagua', codigoPostal: null },
]
const direccionesPorCuenta = new Map<string, Direccion[]>()

function direccionesDeCuenta(email: string): Direccion[] {
  let items = direccionesPorCuenta.get(email)
  if (!items) {
    items = direcciones.map((item) => ({
      ...item,
      departamentoId: ciudadesDemo.find((ciudad) => ciudad.id === item.ciudadId)?.departamentoId ?? '',
    }))
    direccionesPorCuenta.set(email, items)
  }
  return items
}

function rolFromToken(token: string | undefined): string {
  if (!token?.startsWith('mock.')) throw new ApiError(401, 'No autenticado', 'Tu sesión expiró.')
  return token.split('.')[1]
}

function requireRole(token: string | undefined, roles: string[]) {
  if (!roles.includes(rolFromToken(token))) {
    throw new ApiError(403, 'Prohibido', 'Tu rol no tiene permiso para esta acción.')
  }
}

function requireEmpresaContratante(token: string | undefined) {
  requireRole(token, ['Admin', 'Contratante'])
  if (empresaFromToken(token) !== 'Contratante') {
    throw new ApiError(403, 'Prohibido', 'Esta acción solo está disponible para empresas cliente.')
  }
}

function requireEmpresaTransportista(token: string | undefined) {
  requireRole(token, ['Admin', 'Despachador'])
  if (empresaFromToken(token) !== 'Transportista') {
    throw new ApiError(403, 'Prohibido', 'Esta acción solo está disponible para empresas transportistas.')
  }
}

function empresaFromToken(token: string | undefined): string {
  if (!token?.startsWith('mock.')) throw new ApiError(401, 'No autenticado', 'Tu sesión expiró.')
  return token.split('.')[2] ?? ''
}

function emailFromToken(token: string | undefined): string {
  if (!token?.startsWith('mock.')) throw new ApiError(401, 'No autenticado', 'Tu sesión expiró.')
  return decodeURIComponent(token.split('.').slice(3).join('.').split(':')[0])
}

function rolCompatible(rol: string, tipoEmpresa: string): boolean {
  return rol === 'Admin' || (tipoEmpresa === 'Transportista' && ['Despachador', 'Conductor'].includes(rol)) ||
    (tipoEmpresa === 'Contratante' && rol === 'Contratante')
}

function usuarioResponse(usuario: Usuario & { tipoEmpresa: string }): Usuario {
  return {
    id: usuario.id,
    rolId: usuario.rolId,
    rol: usuario.rol,
    nombreCompleto: usuario.nombreCompleto,
    primerNombre: usuario.primerNombre,
    segundoNombre: usuario.segundoNombre,
    primerApellido: usuario.primerApellido,
    segundoApellido: usuario.segundoApellido,
    telefono: usuario.telefono,
    email: usuario.email,
    activo: usuario.activo,
  }
}

function puedeVerEnvio(token: string | undefined, envio: Envio) {
  if (rolFromToken(token) !== 'Conductor') return true
  return envio.conductorId !== null && puedeVerConductorMock(token, envio.conductorId)
}

function resumenEnvio({ origen, destino, ...envio }: EnvioDetalle): Envio {
  return { ...envio, origenTexto: origen.texto, destinoTexto: destino.texto }
}

function totalPagadoFactura(factura: FacturaDemo): number {
  return factura.pagos.reduce((total, pago) => total + pago.monto, 0)
}

function resumenFactura(factura: FacturaDemo) {
  const totalPagado = totalPagadoFactura(factura)
  return {
    id: factura.id,
    envioId: factura.envioId,
    monto: factura.monto,
    monedaCodigo: factura.monedaCodigo,
    estado: factura.estado,
    fechaEmision: factura.fechaEmision,
    totalPagado,
    saldoPendiente: factura.monto - totalPagado,
  }
}

function detalleFactura(factura: FacturaDemo) {
  return {
    ...resumenFactura(factura),
    pagos: [...factura.pagos].sort((a, b) => a.fechaPago.localeCompare(b.fechaPago)),
  }
}

function cotizacionListado(cotizacion: CotizacionDemo) {
  const envio = envios.find((item) => item.id === cotizacion.envioId)
  const vencida = !cotizacion.aceptada && new Date(cotizacion.validaHasta).getTime() < Date.now()
  return {
    id: cotizacion.id,
    envioId: cotizacion.envioId,
    monto: cotizacion.monto,
    monedaCodigo: cotizacion.monedaCodigo,
    validaHasta: cotizacion.validaHasta,
    aceptada: cotizacion.aceptada,
    vencida,
    estado: cotizacion.aceptada ? 'Aceptada' : vencida ? 'Vencida' : 'Vigente',
    clienteNombre: envio?.clienteNombre ?? '',
    origenTexto: envio?.origen.texto ?? '',
    destinoTexto: envio?.destino.texto ?? '',
    estadoEnvio: envio?.estado ?? 'Pendiente',
    fechaProgramada: envio?.fechaProgramada ?? '',
  }
}

/** Simula la API de QuickGo con las mismas reglas de roles del backend. */
export async function mockRequest<T>(path: string, { method, body, token }: MockOptions): Promise<T> {
  await delay(250 + Math.random() * 350)
  const url = new URL(path, 'http://mock')
  const params = url.searchParams
  const route = `${method} ${url.pathname}`

  if (route === 'POST /auth/login') {
    const { email, password } = body as { email: string; password: string }
    const user = demoUsers[email.toLowerCase()]
    if (!user || password !== (demoPasswords[email.toLowerCase()] ?? DEMO_PASSWORD)) {
      throw new ApiError(401, 'No autenticado', 'Credenciales inválidas.')
    }
    const conductorId = user.rol === 'Conductor' ? conductores.find((c) => c.email?.toLowerCase() === email.toLowerCase())?.id : undefined
    return {
      ...user,
      token: `mock.${user.rol}.${user.tipoEmpresa}.${encodeURIComponent(email.toLowerCase())}${conductorId ? `:${conductorId}` : ''}`,
      expiraEn: new Date(Date.now() + 8 * 3_600_000).toISOString(),
    } as T
  }

  if (route === 'POST /empresas/registro') {
    const request = body as {
      email: string
      password: string
      nombreComercial: string
      razonSocial: string
      rtn: string
      tipo: EmpresaPerfil['tipo']
      plan: EmpresaPerfil['plan']
    }
    const email = request.email.toLowerCase()
    const empresa: EmpresaPerfil = {
      id: crypto.randomUUID(),
      nombreComercial: request.nombreComercial,
      razonSocial: request.razonSocial,
      slug: request.nombreComercial.toLowerCase(),
      rtn: request.rtn,
      tipo: request.tipo,
      plan: request.plan ?? 'Basico',
      activa: true,
    }
    demoPasswords[email] = request.password
    demoUsers[email] = {
      nombreCompleto: request.nombreComercial,
      rol: 'Admin',
      tipoEmpresa: request.tipo,
    }
    empresasPorCuenta.set(email, empresa)
    return { ...request, ...empresa } as T
  }

  if (route === 'GET /empresas/mia') {
    requireEmpresaContratante(token)
    const empresa = empresasPorCuenta.get(emailFromToken(token))
    if (!empresa) throw new ApiError(404, 'No encontrada', 'La empresa no existe.')
    return empresa as T
  }

  if (route === 'GET /catalogos/roles') {
    requireRole(token, ['Admin'])
    return demoRoles as T
  }

  if (route === 'GET /clientes') {
    requireEmpresaTransportista(token)
    const terminos = terminosBusqueda(params.get('buscar') ?? '')
    return clientes.filter((cliente) => coincideBusqueda(terminos, cliente.primerNombre, cliente.segundoNombre,
      cliente.primerApellido, cliente.segundoApellido, cliente.telefono)) as T
  }

  if (route === 'GET /usuarios') {
    requireRole(token, ['Admin'])
    const tipoEmpresa = empresaFromToken(token)
    return usuariosDemo.filter((usuario) => usuario.tipoEmpresa === tipoEmpresa).map(usuarioResponse) as T
  }

  if (route === 'GET /contactos') {
    requireEmpresaContratante(token)
    return (contactosDemo.get(emailFromToken(token)) ?? []) as T
  }

  if (route === 'POST /contactos') {
    requireEmpresaContratante(token)
    const request = body as ContactoRequest
    const email = emailFromToken(token)
    const items = contactosDemo.get(email) ?? []
    const contacto: Contacto = {
      id: crypto.randomUUID(),
      ...request,
      activo: true,
    }
    items.unshift(contacto)
    contactosDemo.set(email, items)
    return contacto as T
  }

  const contactoMatch = url.pathname.match(/^\/contactos\/([^/]+)(?:\/(desactivar))?$/)
  if (contactoMatch) {
    requireEmpresaContratante(token)
    const [, id, accion = ''] = contactoMatch
    const items = contactosDemo.get(emailFromToken(token)) ?? []
    const contacto = items.find((item) => item.id === id)
    if (!contacto) throw new ApiError(404, 'No encontrado', 'El contacto no existe.')

    if (method === 'PUT' && !accion) {
      Object.assign(contacto, body as ContactoRequest)
      return contacto as T
    }

    if (method === 'PATCH' && accion === 'desactivar') {
      contacto.activo = false
      return contacto as T
    }
  }

  if (route === 'POST /usuarios') {
    requireRole(token, ['Admin'])
    const request = body as CrearUsuarioRequest
    const email = request.email.trim().toLowerCase()
    const tipoEmpresa = empresaFromToken(token)
    const rol = demoRoles.find((item) => item.id === request.rolId)
    if (Object.hasOwn(demoUsers, email)) throw new ApiError(409, 'Registro duplicado', 'El email ya está registrado.')
    if (!rol || !rolCompatible(rol.nombre, tipoEmpresa)) {
      throw new ApiError(400, 'Datos inválidos', 'El rol no está permitido en esta empresa.', { rolId: ['El rol no está permitido en esta empresa.'] })
    }
    const nombreCompleto = [request.primerNombre, request.segundoNombre, request.primerApellido, request.segundoApellido]
      .filter(Boolean)
      .join(' ')
    const usuario: Usuario & { tipoEmpresa: string } = {
      id: crypto.randomUUID(),
      rolId: rol.id,
      rol: rol.nombre,
      nombreCompleto,
      primerNombre: request.primerNombre.trim(),
      segundoNombre: request.segundoNombre?.trim() || null,
      primerApellido: request.primerApellido.trim(),
      segundoApellido: request.segundoApellido?.trim() || null,
      telefono: request.telefono?.trim() || null,
      email,
      activo: true,
      tipoEmpresa,
    }
    usuariosDemo.unshift(usuario)
    demoUsers[email] = { nombreCompleto, rol: rol.nombre, tipoEmpresa: tipoEmpresa as 'Transportista' | 'Contratante' }
    demoPasswords[email] = request.password
    return usuarioResponse(usuario) as T
  }

  const usuarioMatch = url.pathname.match(/^\/usuarios\/([^/]+)(?:\/(desactivar))?$/)
  if (usuarioMatch) {
    requireRole(token, ['Admin'])
    const [, id, accion = ''] = usuarioMatch
    const tipoEmpresa = empresaFromToken(token)
    const usuario = usuariosDemo.find((item) => item.id === id && item.tipoEmpresa === tipoEmpresa)
    if (!usuario) throw new ApiError(404, 'No encontrado', 'El usuario no existe.')

    if (method === 'PUT' && !accion) {
      const request = body as ActualizarUsuarioRequest
      const rol = demoRoles.find((item) => item.id === request.rolId)
      if (!rol || !rolCompatible(rol.nombre, tipoEmpresa)) {
        throw new ApiError(400, 'Datos inválidos', 'El rol no está permitido en esta empresa.', { rolId: ['El rol no está permitido en esta empresa.'] })
      }
      if (usuario.activo && usuario.rol === 'Admin' && rol.nombre !== 'Admin' &&
        usuariosDemo.filter((item) => item.tipoEmpresa === tipoEmpresa && item.activo && item.rol === 'Admin').length <= 1) {
        throw new ApiError(409, 'Operación no permitida', 'No se puede quitar el rol Admin al último administrador de la empresa.')
      }
      Object.assign(usuario, {
        primerNombre: request.primerNombre.trim(),
        segundoNombre: request.segundoNombre?.trim() || null,
        primerApellido: request.primerApellido.trim(),
        segundoApellido: request.segundoApellido?.trim() || null,
        telefono: request.telefono?.trim() || null,
        rolId: rol.id,
        rol: rol.nombre,
        nombreCompleto: [request.primerNombre, request.segundoNombre, request.primerApellido, request.segundoApellido]
          .filter(Boolean)
          .join(' '),
      })
      demoUsers[usuario.email.toLowerCase()] = {
        nombreCompleto: usuario.nombreCompleto,
        rol: usuario.rol,
        tipoEmpresa: tipoEmpresa as 'Transportista' | 'Contratante',
      }
      return usuarioResponse(usuario) as T
    }

    if (method === 'PATCH' && accion === 'desactivar') {
      if (usuario.email.toLowerCase() === emailFromToken(token)) {
        throw new ApiError(409, 'Operación no permitida', 'No puedes desactivar tu propio usuario.')
      }
      if (usuario.activo && usuario.rol === 'Admin' &&
        usuariosDemo.filter((item) => item.tipoEmpresa === tipoEmpresa && item.activo && item.rol === 'Admin').length <= 1) {
        throw new ApiError(409, 'Operación no permitida', 'No se puede desactivar al último administrador de la empresa.')
      }
      usuario.activo = false
      return usuarioResponse(usuario) as T
    }
  }

  if (route === 'GET /cotizaciones') {
    requireEmpresaTransportista(token)
    const estado = params.get('estado')
    if (estado && !['Vigente', 'Aceptada', 'Vencida'].includes(estado)) {
      throw validacion('Estado', 'El estado debe ser Vigente, Aceptada o Vencida.')
    }
    const pagina = Math.max(1, Number(params.get('pagina') ?? 1) || 1)
    const tamanoPagina = Math.min(100, Math.max(1, Number(params.get('tamanoPagina') ?? 20) || 20))
    const items = cotizaciones
      .map(cotizacionListado)
      .filter((item) => !estado || item.estado === estado)
      .sort((a, b) => a.validaHasta.localeCompare(b.validaHasta) || a.id.localeCompare(b.id))
    const inicio = (pagina - 1) * tamanoPagina
    return {
      items: items.slice(inicio, inicio + tamanoPagina),
      total: items.length,
      pagina,
      tamanoPagina,
    } as T
  }

  if (route === 'GET /envios') {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const estado = params.get('estado')
    return envios
      .filter((item) => puedeVerEnvio(token, item) && (!estado || item.estado === estado))
      .map(resumenEnvio) as T
  }

  if (route === 'POST /envios') {
    requireRole(token, ['Admin', 'Despachador'])
    const request = body as {
      clienteId: string
      origenDireccionId: string
      destinoDireccionId: string
      tipoServicio: 'Carga' | 'Grua' | 'Maquinaria'
      fechaProgramada: string
      pesoKg: number
      volumenM3: number | null
      tarifa: number
    }
    const cliente = clientes.find((item) => item.id === request.clienteId)
    const origen = direcciones.find((item) => item.id === request.origenDireccionId)
    const destino = direcciones.find((item) => item.id === request.destinoDireccionId)
    if (!cliente || !origen || !destino) {
      throw new ApiError(400, 'Referencia inválida', 'Selecciona un cliente y direcciones válidas.')
    }
    const envio = {
      id: crypto.randomUUID(),
      clienteId: cliente.id,
      clienteNombre: nombreCliente(cliente),
      subastaId: null,
      origenDireccionId: origen.id,
      destinoDireccionId: destino.id,
      vehiculoId: null,
      conductorId: null,
      tipoServicio: request.tipoServicio,
      estado: 'Pendiente' as const,
      pesoKg: request.pesoKg,
      volumenM3: request.volumenM3,
      fechaProgramada: request.fechaProgramada,
      tarifa: request.tarifa,
      costoExterno: 0,
      margen: request.tarifa,
      origen: { id: origen.id, texto: [origen.ciudadNombre, origen.callePrincipal].join(', '), lat: origen.lat, lng: origen.lng },
      destino: { id: destino.id, texto: [destino.ciudadNombre, destino.callePrincipal].join(', '), lat: destino.lat, lng: destino.lng },
      vehiculoPlaca: null,
      conductorNombre: null,
    }
    envios.unshift(envio)
    return resumenEnvio(envio) as T
  }

  const seguimientoMatch = url.pathname.match(/^\/envios\/([^/]+)\/seguimiento$/)
  if (method === 'GET' && seguimientoMatch) {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    if (!envios.some((item) => item.id === seguimientoMatch[1] && puedeVerEnvio(token, item))) {
      throw new ApiError(404, 'No encontrado', 'El envío no existe.')
    }
    return [] as T
  }

  const aceptarCotizacionMatch = url.pathname.match(/^\/envios\/([^/]+)\/cotizaciones\/([^/]+)\/aceptar$/)
  if (method === 'PATCH' && aceptarCotizacionMatch) {
    requireEmpresaTransportista(token)
    const [, envioId, cotizacionId] = aceptarCotizacionMatch
    const envio = envios.find((item) => item.id === envioId)
    const cotizacion = cotizaciones.find((item) => item.envioId === envioId && item.id === cotizacionId)
    if (!envio || !cotizacion) throw new ApiError(404, 'No encontrado', 'La cotización no existe.')
    if (new Date(cotizacion.validaHasta).getTime() < Date.now()) {
      throw new ApiError(409, 'Cotización vencida', 'No se puede aceptar una cotización vencida.')
    }
    for (const item of cotizaciones) {
      if (item.envioId === envioId) item.aceptada = item.id === cotizacionId
    }
    envio.tarifa = cotizacion.monto
    envio.margen = cotizacion.monto - envio.costoExterno
    return { ...cotizacion, vencida: false } as T
  }

  const envioMatch = url.pathname.match(/^\/envios\/([^/]+)$/)
  if (method === 'GET' && envioMatch) {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const found = envios.find((item) => item.id === envioMatch[1] && puedeVerEnvio(token, item))
    if (!found) throw new ApiError(404, 'No encontrado', 'El envío no existe.')
    return { ...resumenEnvio(found), origen: found.origen, destino: found.destino } as T
  }

  const estadoEnvioMatch = url.pathname.match(/^\/envios\/([^/]+)\/estado$/)
  if (method === 'PATCH' && estadoEnvioMatch) {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const envio = envios.find((item) => item.id === estadoEnvioMatch[1] && puedeVerEnvio(token, item))
    if (!envio) throw new ApiError(404, 'No encontrado', 'El envío no existe.')
    const estado = (body as { estado?: unknown } | undefined)?.estado
    if (rolFromToken(token) === 'Conductor' && estado !== 'EnCurso' && estado !== 'Completado') {
      throw new ApiError(403, 'Prohibido', 'El conductor solo puede iniciar o completar el viaje.')
    }
    if (!((envio.estado === 'Pendiente' && estado === 'Asignado') ||
          ((envio.estado === 'Pendiente' || envio.estado === 'Asignado') && estado === 'Cancelado') ||
          (envio.estado === 'Asignado' && estado === 'EnCurso') ||
          (envio.estado === 'EnCurso' && estado === 'Completado'))) {
      throw new ApiError(409, 'Transición inválida', `No se puede pasar de ${envio.estado} a ${estado}.`)
    }
    envio.estado = estado
    return resumenEnvio(envio) as T
  }

  if (route === 'GET /facturas') {
    requireEmpresaTransportista(token)
    const estado = params.get('estado')
    if (estado && !['Pendiente', 'Pagada'].includes(estado)) {
      throw validacion('Estado', 'El estado debe ser Pendiente o Pagada.')
    }
    return facturas
      .filter((factura) => !estado || factura.estado === estado)
      .slice()
      .sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision))
      .map(resumenFactura) as T
  }

  if (route === 'POST /facturas') {
    requireRole(token, ['Admin'])
    requireEmpresaTransportista(token)
    const request = body as { envioId?: unknown; monedaCodigo?: unknown }
    const envioId = request?.envioId
    if (typeof envioId !== 'string' || !envioId) {
      throw validacion('EnvioId', 'El envío es obligatorio.')
    }
    const monedaSolicitada = typeof request.monedaCodigo === 'string' && request.monedaCodigo.trim()
      ? request.monedaCodigo.trim().toUpperCase()
      : null
    if (monedaSolicitada && monedaSolicitada.length !== 3) {
      throw validacion('MonedaCodigo', 'El código de moneda debe tener 3 letras.')
    }
    const envio = envios.find((item) => item.id === envioId)
    if (!envio) throw new ApiError(404, 'Envío no encontrado', 'El envío no existe.')
    if (envio.estado !== 'Completado') {
      throw new ApiError(409, 'Envío no completado', 'Solo se puede facturar un envío Completado.')
    }
    if (facturas.some((factura) => factura.envioId === envio.id)) {
      throw new ApiError(409, 'Factura duplicada', 'El envío ya tiene una factura.')
    }
    const cotizacionAceptada = cotizaciones.find((item) => item.envioId === envio.id && item.aceptada)
    const monedaCodigo = cotizacionAceptada?.monedaCodigo ?? monedaSolicitada ?? 'HNL'
    if (!monedas.some((moneda) => moneda.codigo === monedaCodigo)) {
      throw new ApiError(400, 'Moneda inválida', 'La moneda no existe.')
    }
    const nueva: FacturaDemo = {
      id: crypto.randomUUID(),
      envioId: envio.id,
      monto: envio.tarifa,
      monedaCodigo,
      estado: 'Pendiente',
      fechaEmision: new Date().toISOString(),
      pagos: [],
    }
    facturas.unshift(nueva)
    return detalleFactura(nueva) as T
  }

  const pagoMatch = url.pathname.match(/^\/facturas\/([^/]+)\/pagos$/)
  if (method === 'POST' && pagoMatch) {
    requireRole(token, ['Admin'])
    requireEmpresaTransportista(token)
    const request = body as { metodo?: unknown; monto?: unknown }
    const metodo = request?.metodo
    if (!['Efectivo', 'Transferencia', 'Tarjeta'].includes(String(metodo))) {
      throw validacion('Metodo', 'El método debe ser Efectivo, Transferencia o Tarjeta.')
    }
    const monto = request?.monto
    if (typeof monto !== 'number' || !Number.isFinite(monto) || monto <= 0) {
      throw validacion('Monto', 'El monto debe ser mayor que 0.')
    }
    const factura = facturas.find((item) => item.id === pagoMatch[1])
    if (!factura) throw new ApiError(404, 'Factura no encontrada', 'La factura no existe.')
    if (factura.estado === 'Pagada') {
      throw new ApiError(409, 'Factura pagada', 'La factura ya está pagada.')
    }
    const saldo = factura.monto - totalPagadoFactura(factura)
    if (monto > saldo) {
      throw new ApiError(400, 'Monto excede el saldo', `El monto no puede ser mayor que el saldo pendiente (${saldo}).`)
    }
    const pago = {
      id: crypto.randomUUID(),
      metodo: metodo as MetodoPago,
      monto,
      fechaPago: new Date().toISOString(),
    }
    factura.pagos.push(pago)
    if (monto === saldo) factura.estado = 'Pagada'
    return {
      id: pago.id,
      facturaId: factura.id,
      metodo: pago.metodo,
      monto: pago.monto,
      fechaPago: pago.fechaPago,
      saldoRestante: saldo - pago.monto,
      estadoFactura: factura.estado,
    } as T
  }

  const facturaMatch = url.pathname.match(/^\/facturas\/([^/]+)$/)
  if (method === 'GET' && facturaMatch) {
    requireEmpresaTransportista(token)
    const factura = facturas.find((item) => item.id === facturaMatch[1])
    if (!factura) throw new ApiError(404, 'Factura no encontrada', 'La factura no existe.')
    return detalleFactura(factura) as T
  }

  // ---------- Subastas (mismas reglas que SubastasController / SubastaPujaService) ----------

  if (route === 'GET /subastas/abiertas') {
    requireRole(token, ['Admin', 'Despachador'])
    const tipo = params.get('tipoVehiculoId')
    return subastas
      .filter((item) => abierta(item) && (!tipo || item.tipoVehiculoId === tipo))
      .map(toAbierta) as T
  }

  if (route === 'GET /subastas/mias') {
    requireEmpresaContratante(token)
    const estado = params.get('estado')
    return subastas.map(conConteo).filter((item) => !estado || item.estado === estado) as T
  }

  if (route === 'POST /subastas') {
    requireEmpresaContratante(token)
    const request = body as Omit<Subasta, 'id' | 'estado' | 'totalPujas' | 'envioId' | 'tipoVehiculo'>
    if (new Date(request.fechaCierre).getTime() <= Date.now()) {
      throw validacion('FechaCierre', 'La fecha de cierre debe estar en el futuro.')
    }
    const nueva: Subasta = {
      ...request,
      id: crypto.randomUUID(),
      tipoVehiculo: tiposVehiculo.find((t) => t.id === request.tipoVehiculoId)?.nombre ?? '',
      estado: 'Abierta',
      totalPujas: 0,
      envioId: null,
    }
    subastas.unshift(nueva)
    return nueva as T
  }

  const subastaMatch = url.pathname.match(/^\/subastas\/([^/]+)(?:\/(.+))?$/)
  if (subastaMatch) {
    const [, id, accion = ''] = subastaMatch
    const subasta = subastas.find((item) => item.id === id)
    if (!subasta) throw new ApiError(404, 'No encontrada', 'La subasta no existe.')
    vencerSiCorresponde(subasta)
    const key = `${method} ${accion}`

    if (key === 'GET ') {
      requireEmpresaContratante(token)
      return conConteo(subasta) as T
    }
    if (key === 'GET pujas') {
      requireEmpresaContratante(token)
      return pujas.filter((p) => p.subastaId === id).sort((a, b) => a.monto - b.monto) as T
    }
    if (key === 'GET mejor-oferta') {
      requireRole(token, ['Admin', 'Despachador', 'Contratante'])
      const mejor = mejorOferta(id)
      const mia = pujas.find((p) => p.subastaId === id && p.empresaId === MI_EMPRESA.id && p.estado === 'Activa')
      return { subastaId: id, monto: mejor, monedaCodigo: subasta.monedaCodigo, esMia: mia != null && mia.monto === mejor } as T
    }
    if (key === 'POST pujas') {
      requireRole(token, ['Admin', 'Despachador'])
      if (!abierta(subasta)) throw new ApiError(409, 'Transición inválida', 'La subasta no está abierta.')
      const request = body as { conductorId: string; monto: number; mensaje: string | null }
      if (request.monto > subasta.precioMaximo) throw validacion('Monto', 'El monto no puede ser mayor al precio máximo.')
      if (pujas.some((p) => p.subastaId === id && p.empresaId === MI_EMPRESA.id)) {
        throw new ApiError(409, 'Puja duplicada', 'Tu empresa ya tiene una puja en esta subasta.')
      }
      const conductor = conductores.find((c) => c.id === request.conductorId)
      if (!conductor) throw validacion('ConductorId', 'El conductor no es de tu empresa o no está activo.')
      const puja: PujaDetalle = {
        id: crypto.randomUUID(),
        subastaId: id,
        empresaId: MI_EMPRESA.id,
        empresaNombre: MI_EMPRESA.nombre,
        conductorId: conductor.id,
        conductorNombre: conductor.nombreCompleto,
        monto: request.monto,
        mensaje: request.mensaje,
        estado: 'Activa',
      }
      pujas.push(puja)
      return { id: puja.id, subastaId: id, conductorId: puja.conductorId, monto: puja.monto, mensaje: puja.mensaje, estado: 'Activa' } as T
    }
    if (key === 'DELETE pujas/mia') {
      requireRole(token, ['Admin', 'Despachador'])
      const mia = pujas.find((p) => p.subastaId === id && p.empresaId === MI_EMPRESA.id && p.estado === 'Activa')
      if (!mia) throw new ApiError(404, 'No encontrada', 'No tienes una puja activa en esta subasta.')
      mia.estado = 'Retirada'
      return null as T
    }
    if (key === 'PATCH cancelar') {
      requireEmpresaContratante(token)
      if (subasta.estado !== 'Abierta') throw new ApiError(409, 'Transición inválida', 'Solo se puede cancelar una subasta Abierta.')
      subasta.estado = 'Cancelada'
      return conConteo(subasta) as T
    }
    if (key === 'PATCH adjudicar') {
      requireEmpresaContratante(token)
      if (subasta.estado !== 'Abierta') throw new ApiError(409, 'Transición inválida', 'Solo se puede adjudicar una subasta Abierta.')
      const { pujaId } = body as { pujaId: string }
      const delaSubasta = pujas.filter((p) => p.subastaId === id)
      const ganadora = delaSubasta.find((p) => p.id === pujaId)
      if (!ganadora) throw new ApiError(404, 'No encontrada', 'La puja no existe en esta subasta.')
      if (ganadora.estado !== 'Activa') throw new ApiError(409, 'Transición inválida', 'La puja seleccionada no está activa.')
      for (const p of delaSubasta) if (p.estado === 'Activa') p.estado = p.id === pujaId ? 'Ganadora' : 'Perdedora'
      subasta.estado = 'Adjudicada'
      subasta.envioId = crypto.randomUUID()
      return conConteo(subasta) as T
    }
  }

  if (route === 'GET /catalogos/tipos-vehiculo') return tiposVehiculo as T
  if (route === 'GET /catalogos/monedas') return monedas as T
  if (route === 'GET /catalogos/paises') return paisesDemo as T
  if (route === 'GET /catalogos/departamentos') {
    return departamentosDemo.filter((item) => item.paisId === params.get('paisId')) as T
  }
  if (route === 'GET /catalogos/ciudades') {
    return ciudadesDemo.filter((item) => item.departamentoId === params.get('departamentoId')) as T
  }

  if (route === 'GET /direcciones') {
    requireRole(token, ['Admin', 'Despachador', 'Contratante'])
    const clienteId = params.get('clienteId')
    return direccionesDeCuenta(emailFromToken(token))
      .filter((item) => !clienteId || item.clienteId === clienteId) as T
  }

  if (route === 'POST /direcciones') {
    requireRole(token, ['Admin', 'Despachador', 'Contratante'])
    const request = body as DireccionRequest
    const ciudad = ciudadesDemo.find((item) => item.id === request.ciudadId)
    if (!ciudad) throw new ApiError(400, 'Datos inválidos', 'La ciudad seleccionada no existe.')

    const creada: Direccion = {
      id: crypto.randomUUID(),
      ...request,
      departamentoId: ciudad.departamentoId,
      ciudadNombre: ciudad.nombre,
    }
    direccionesDeCuenta(emailFromToken(token)).unshift(creada)
    return creada as T
  }

  const direccionMatch = url.pathname.match(/^\/direcciones\/([^/]+)$/)
  if (direccionMatch && method === 'PUT') {
    requireRole(token, ['Admin', 'Despachador', 'Contratante'])
    const direccion = direccionesDeCuenta(emailFromToken(token)).find((item) => item.id === direccionMatch[1])
    if (!direccion) throw new ApiError(404, 'No encontrado', 'La dirección no existe.')
    const request = body as DireccionRequest
    const ciudad = ciudadesDemo.find((item) => item.id === request.ciudadId)
    if (!ciudad) throw new ApiError(400, 'Datos inválidos', 'La ciudad seleccionada no existe.')
    Object.assign(direccion, request, {
      departamentoId: ciudad.departamentoId,
      ciudadNombre: ciudad.nombre,
    })
    return direccion as T
  }

  if (route === 'GET /conductores/licencias-por-vencer') {
    requireRole(token, ['Admin', 'Despachador'])
    const dias = Number(params.get('dias') ?? 30)
    return conductores.map((c) => {
      const restantes = diasRestantes(c.venceLicencia)
      return {
        conductorId: c.id, nombreCompleto: c.nombreCompleto, licencia: c.licencia,
        venceLicencia: c.venceLicencia, diasRestantes: restantes, vencida: restantes < 0,
      }
    }).filter((c) => c.diasRestantes <= dias).sort((a, b) => a.diasRestantes - b.diasRestantes) as T
  }
  if (route === 'GET /conductores') {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const estado = params.get('estado')
    const tipo = params.get('tipoConductor')
    return conductores.filter((c) => puedeVerConductorMock(token, c.id) &&
      (!estado || c.estado === estado) && (!tipo || c.tipoConductor === tipo)) as T
  }
  if (route === 'POST /conductores') {
    requireRole(token, ['Admin', 'Despachador'])
    const request = body as CrearConductorRequest
    verificarLicenciaMock(request.licencia)
    const { primerNombre, segundoNombre, primerApellido, segundoApellido, telefono, licencia, venceLicencia, tipoConductor } = request
    const nuevo: Conductor = {
      primerNombre, segundoNombre, primerApellido, segundoApellido, telefono, licencia: licencia.trim(), venceLicencia, tipoConductor,
      id: crypto.randomUUID(), nombreCompleto: nombreConductor(request), estado: 'Activo',
      email: tipoConductor === 'Interno' ? request.email : null, tieneAcceso: tipoConductor === 'Interno',
    }
    conductores.push(nuevo)
    if (nuevo.email) {
      if (request.password) demoPasswords[nuevo.email.toLowerCase()] = request.password
      demoUsers[nuevo.email.toLowerCase()] = {
        nombreCompleto: nuevo.nombreCompleto,
        rol: 'Conductor',
        tipoEmpresa: 'Transportista',
      }
    }
    return nuevo as T
  }
  const conductorMatch = url.pathname.match(/^\/conductores\/([^/]+)(\/asignaciones)?$/)
  if (conductorMatch && (method === 'GET' || method === 'PUT')) {
    requireRole(token, method === 'PUT' ? ['Admin', 'Despachador'] : ['Admin', 'Despachador', 'Conductor'])
    const [, id, historial] = conductorMatch
    const conductor = conductores.find((item) => item.id === id)
    if (!conductor || !puedeVerConductorMock(token, id)) {
      throw new ApiError(404, 'No encontrado', 'El conductor no existe.')
    }
    if (method === 'GET') {
      return (historial
        ? asignaciones.filter((a) => a.conductorId === id).sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio))
        : conductor) as T
    }
    if (!historial) {
      const request = body as ActualizarConductorRequest
      verificarLicenciaMock(request.licencia, id)
      Object.assign(conductor, request, { licencia: request.licencia.trim(), nombreCompleto: nombreConductor(request) })
      return conductor as T
    }
  }

  // ---------- Vehículos (mismas reglas que VehiculoController / AsignacionesController) ----------

  if (route === 'GET /vehiculos') {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const estado = params.get('estado')
    const tipo = params.get('tipoVehiculoId')
    const incluirBaja = params.get('incluirBaja') === 'true'
    return vehiculos
      .filter((v) => (!estado || v.estado === estado) && (!tipo || v.tipoVehiculoId === tipo))
      .filter((v) => incluirBaja || estado === 'Baja' || v.estado !== 'Baja')
      .map(conSeguro) as T
  }

  if (route === 'POST /vehiculos') {
    requireRole(token, ['Admin', 'Despachador'])
    const request = body as { tipoVehiculoId: string; placa: string; vin: string | null; propiedad: Vehiculo['propiedad'] }
    const tipo = tiposVehiculo.find((t) => t.id === request.tipoVehiculoId)
    if (!tipo) throw new ApiError(400, 'Error', 'El tipo de vehículo no existe.')
    const placa = request.placa.trim().toUpperCase()
    if (vehiculos.some((v) => v.placa === placa)) {
      throw new ApiError(409, 'Error', 'La placa ya está registrada para esta empresa.')
    }
    const nuevo: Vehiculo = {
      id: crypto.randomUUID(),
      tipoVehiculoId: tipo.id,
      tipoVehiculo: tipo.nombre,
      placa,
      vin: request.vin,
      propiedad: request.propiedad,
      estado: 'Disponible',
      seguroVigente: false,
    }
    vehiculos.push(nuevo)
    return conSeguro(nuevo) as T
  }

  const vehiculoMatch = url.pathname.match(/^\/vehiculos\/([^/]+)(?:\/(.+))?$/)
  if (vehiculoMatch) {
    const [, id, accion = ''] = vehiculoMatch
    const vehiculo = vehiculos.find((v) => v.id === id)
    if (!vehiculo) throw new ApiError(404, 'Not Found', 'Not Found')
    const key = `${method} ${accion}`

    if (key === 'GET ') {
      requireRole(token, ['Admin', 'Despachador', 'Conductor'])
      return conSeguro(vehiculo) as T
    }
    if (key === 'PUT ') {
      requireRole(token, ['Admin', 'Despachador'])
      const request = body as { estado: Vehiculo['estado']; vin: string | null; placa: string | null }
      if (request.estado === 'Baja') {
        throw new ApiError(400, 'Error', 'El estado no es válido. Use la operación de baja para retirar un vehículo.')
      }
      const placa = request.placa?.trim().toUpperCase()
      if (placa && vehiculos.some((v) => v.id !== id && v.placa === placa)) {
        throw new ApiError(409, 'Error', 'La placa ya está registrada para esta empresa.')
      }
      vehiculo.estado = request.estado
      if (request.vin !== null) vehiculo.vin = request.vin
      if (placa) vehiculo.placa = placa
      return conSeguro(vehiculo) as T
    }
    if (key === 'PATCH baja') {
      requireRole(token, ['Admin'])
      // En la demo, "En servicio" representa tener envíos asignados o en curso.
      if (vehiculo.estado === 'EnServicio') {
        throw new ApiError(409, 'Error', 'No se puede dar de baja un vehículo con envíos asignados o en curso.')
      }
      vehiculo.estado = 'Baja'
      for (const a of asignaciones) if (a.vehiculoId === id && !a.fechaFin) cerrar(a)
      return null as T
    }
    if (key === 'GET documentos') {
      requireRole(token, ['Admin', 'Despachador'])
      return documentosVehiculo.filter((d) => d.vehiculoId === id).map(conVencido) as T
    }
    if (key === 'POST documentos') {
      requireRole(token, ['Admin'])
      const request = body as { tipo: DocumentoVehiculo['tipo']; numero: string; fechaVencimiento: string }
      const nuevo: DocumentoVehiculo = { id: crypto.randomUUID(), vehiculoId: id, ...request, vencido: false }
      documentosVehiculo.push(nuevo)
      return conVencido(nuevo) as T
    }
    if (key === 'GET asignaciones') {
      requireRole(token, ['Admin', 'Despachador', 'Conductor'])
      return asignaciones.filter((a) => a.vehiculoId === id) as T
    }
  }

  if (route === 'POST /asignaciones') {
    requireRole(token, ['Admin', 'Despachador'])
    const { vehiculoId, conductorId } = body as { vehiculoId: string; conductorId: string }
    const vehiculo = vehiculos.find((v) => v.id === vehiculoId)
    if (!vehiculo) throw new ApiError(404, 'Error', 'El vehículo no pertenece a esta empresa.')
    if (vehiculo.estado === 'Baja') throw new ApiError(409, 'Error', 'No se puede asignar un vehículo dado de baja.')
    const conductor = conductores.find((c) => c.id === conductorId)
    if (!conductor) throw new ApiError(404, 'Error', 'El conductor no pertenece a esta empresa.')
    for (const a of asignaciones) if (a.vehiculoId === vehiculoId && !a.fechaFin) cerrar(a)
    const nueva: Asignacion = {
      id: crypto.randomUUID(),
      vehiculoId,
      placa: vehiculo.placa,
      conductorId,
      nombreConductor: conductor.nombreCompleto,
      fechaInicio: new Date().toISOString(),
      fechaFin: null,
      vigente: true,
    }
    asignaciones.push(nueva)
    return nueva as T
  }

  const finalizarMatch = url.pathname.match(/^\/asignaciones\/([^/]+)\/finalizar$/)
  if (method === 'PATCH' && finalizarMatch) {
    requireRole(token, ['Admin', 'Despachador', 'Conductor'])
    const asignacion = asignaciones.find((a) => a.id === finalizarMatch[1])
    if (!asignacion) throw new ApiError(404, 'Not Found', 'Not Found')
    if (asignacion.fechaFin) throw new ApiError(409, 'Error', 'La asignación ya está finalizada.')
    cerrar(asignacion)
    return null as T
  }

  if (route === 'GET /documentos/por-vencer') {
    requireRole(token, ['Admin', 'Despachador'])
    const dias = Number(params.get('dias') ?? 30)
    return documentosVehiculo
      .map((d) => ({ d, restantes: diasRestantes(d.fechaVencimiento) }))
      .filter(({ d, restantes }) => restantes <= dias && vehiculos.find((v) => v.id === d.vehiculoId)?.estado !== 'Baja')
      .sort((a, b) => a.restantes - b.restantes)
      .map(({ d, restantes }) => ({
        documentoId: d.id,
        vehiculoId: d.vehiculoId,
        placa: vehiculos.find((v) => v.id === d.vehiculoId)?.placa ?? '',
        tipo: d.tipo,
        numero: d.numero,
        fechaVencimiento: d.fechaVencimiento,
        diasRestantes: restantes,
        vencido: restantes < 0,
      })) as T
  }

  throw new ApiError(404, 'No encontrado', `El modo demostración no implementa ${route}.`)
}

// ---------- Ayudas de subastas ----------

function validacion(campo: string, mensaje: string): ApiError {
  const key = campo[0].toLowerCase() + campo.slice(1)
  return new ApiError(400, 'Datos inválidos', mensaje, { [key]: [mensaje] })
}

function abierta(subasta: Subasta): boolean {
  return subasta.estado === 'Abierta' && new Date(subasta.fechaCierre).getTime() > Date.now()
}

/** Igual que SubastaCierreService: una abierta con fecha pasada pasa a Vencida. */
function vencerSiCorresponde(subasta: Subasta) {
  if (subasta.estado === 'Abierta' && new Date(subasta.fechaCierre).getTime() <= Date.now()) subasta.estado = 'Vencida'
}

function mejorOferta(subastaId: string): number | null {
  const activas = pujas.filter((p) => p.subastaId === subastaId && p.estado === 'Activa').map((p) => p.monto)
  return activas.length ? Math.min(...activas) : null
}

function conConteo(subasta: Subasta): Subasta {
  vencerSiCorresponde(subasta)
  return { ...subasta, totalPujas: pujas.filter((p) => p.subastaId === subasta.id).length }
}

function toAbierta(subasta: Subasta): SubastaAbierta {
  const ciudad = (id: string) => direcciones.find((d) => d.id === id)?.ciudadNombre ?? ''
  return {
    id: subasta.id,
    tipoVehiculoId: subasta.tipoVehiculoId,
    tipoVehiculo: subasta.tipoVehiculo,
    origenCiudad: ciudad(subasta.origenDireccionId),
    destinoCiudad: ciudad(subasta.destinoDireccionId),
    descripcion: subasta.descripcion,
    pesoKg: subasta.pesoKg,
    volumenM3: subasta.volumenM3,
    precioMaximo: subasta.precioMaximo,
    monedaCodigo: subasta.monedaCodigo,
    fechaCierre: subasta.fechaCierre,
    mejorOferta: mejorOferta(subasta.id),
    yaPuje: pujas.some((p) => p.subastaId === subasta.id && p.empresaId === MI_EMPRESA.id && p.estado !== 'Retirada'),
  }
}

// ---------- Ayudas de vehículos ----------

function puedeVerConductorMock(token: string | undefined, id: string) {
  if (rolFromToken(token) !== 'Conductor') return true
  const identidad = token?.split('.').slice(3).join('.') ?? ''
  if (identidad.includes(':')) return identidad.split(':')[1] === id
  return identidad === id || conductores.some((c) => c.id === id && c.email?.toLowerCase() === emailFromToken(token))
}

function verificarLicenciaMock(licencia: string, exceptId?: string) {
  if (conductores.some((c) => c.id !== exceptId && c.licencia.toLowerCase() === licencia.trim().toLowerCase())) {
    throw new ApiError(409, 'Registro duplicado', 'La licencia ya está registrada para esta empresa.')
  }
}

function nombreConductor(datos: ActualizarConductorRequest | CrearConductorRequest) {
  return [datos.primerNombre, datos.segundoNombre, datos.primerApellido, datos.segundoApellido].filter(Boolean).join(' ')
}

function diasRestantes(fecha: string): number {
  const [y, m, d] = fecha.split('-').map(Number)
  const hoy = new Date()
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime()
  return Math.round((new Date(y, m - 1, d).getTime() - inicio) / 86_400_000)
}

function conVencido(documento: DocumentoVehiculo): DocumentoVehiculo {
  return { ...documento, vencido: diasRestantes(documento.fechaVencimiento) < 0 }
}

/** Igual que VehiculoController.ToResponse: seguro vigente = algún Seguro con vencimiento ≥ hoy. */
function conSeguro(vehiculo: Vehiculo): Vehiculo {
  const seguroVigente = documentosVehiculo.some(
    (d) => d.vehiculoId === vehiculo.id && d.tipo === 'Seguro' && diasRestantes(d.fechaVencimiento) >= 0,
  )
  return { ...vehiculo, seguroVigente }
}

function cerrar(asignacion: Asignacion) {
  asignacion.fechaFin = new Date().toISOString()
  asignacion.vigente = false
}
