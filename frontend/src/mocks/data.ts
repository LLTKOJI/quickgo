import type { EnvioDetalle } from '@/features/envios/types'
import type { Cliente } from '@/features/clientes/types'
import type { Conductor } from '@/features/conductores/api/conductores.api'
import type { Rol, Usuario } from '@/features/usuarios/types'
import type { LoginResponse } from '@/features/login/types'
import type { EstadoFactura, MetodoPago } from '@/features/facturas/api/facturas.api'
import type {
  DireccionOpcion,
  MonedaOpcion,
  PujaDetalle,
  Subasta,
  TipoVehiculoOpcion,
} from '@/features/subastas/types'
import type { Asignacion, DocumentoVehiculo, TipoDocumento, Vehiculo } from '@/features/vehiculos/types'

/** Datos de demostración. Las fechas son relativas al momento de carga. */
const now = Date.now()
const hours = (h: number) => new Date(now + h * 3_600_000).toISOString()
const days = (d: number) => new Date(now + d * 86_400_000).toISOString().slice(0, 10)

export const DEMO_PASSWORD = 'Demo1234'

export const demoUsers: Record<string, Omit<LoginResponse, 'token' | 'expiraEn'>> = {
  'admin@quickgo.demo': { nombreCompleto: 'Admin Demo', rol: 'Admin', tipoEmpresa: 'Transportista' },
  'despacho@quickgo.demo': { nombreCompleto: 'Laura Sánchez', rol: 'Despachador', tipoEmpresa: 'Transportista' },
  'conductor@quickgo.demo': { nombreCompleto: 'Marco Antonio Castillo', rol: 'Conductor', tipoEmpresa: 'Transportista' },
  'cliente@quickgo.demo': { nombreCompleto: 'Agro Insumos Honduras', rol: 'Contratante', tipoEmpresa: 'Contratante' },
}

export const demoRoles: Rol[] = [
  { id: '7f000000-0000-4000-8000-000000000001', nombre: 'Admin', descripcion: 'Administrador de la empresa' },
  { id: '7f000000-0000-4000-8000-000000000002', nombre: 'Despachador', descripcion: 'Gestiona la operación' },
  { id: '7f000000-0000-4000-8000-000000000003', nombre: 'Conductor', descripcion: 'Acceso de conductor' },
  { id: '7f000000-0000-4000-8000-000000000004', nombre: 'Contratante', descripcion: 'Gestiona envíos y subastas' },
]

export const usuariosDemo: Array<Usuario & { tipoEmpresa: string }> = [
  {
    id: '7f000000-0000-4000-8000-000000000011',
    rolId: demoRoles[0].id,
    rol: 'Admin',
    nombreCompleto: 'Admin Demo',
    primerNombre: 'Admin',
    segundoNombre: null,
    primerApellido: 'Demo',
    segundoApellido: null,
    telefono: null,
    email: 'admin@quickgo.demo',
    activo: true,
    tipoEmpresa: 'Transportista',
  },
  {
    id: '7f000000-0000-4000-8000-000000000012',
    rolId: demoRoles[1].id,
    rol: 'Despachador',
    nombreCompleto: 'Laura Sánchez',
    primerNombre: 'Laura',
    segundoNombre: null,
    primerApellido: 'Sánchez',
    segundoApellido: null,
    telefono: null,
    email: 'despacho@quickgo.demo',
    activo: true,
    tipoEmpresa: 'Transportista',
  },
  {
    id: '7f000000-0000-4000-8000-000000000013',
    rolId: demoRoles[2].id,
    rol: 'Conductor',
    nombreCompleto: 'Marco Antonio Castillo',
    primerNombre: 'Marco',
    segundoNombre: 'Antonio',
    primerApellido: 'Castillo',
    segundoApellido: null,
    telefono: null,
    email: 'conductor@quickgo.demo',
    activo: true,
    tipoEmpresa: 'Transportista',
  },
]

const dir = (id: string, texto: string, lat: number, lng: number) => ({ id, texto, lat, lng })
const SPS = dir('d-sps', 'San Pedro Sula', 15.50, -88.03)
const TGU = dir('d-tgu', 'Tegucigalpa', 14.10, -87.21)
const LCE = dir('d-lce', 'La Ceiba', 15.78, -86.79)
const CHO = dir('d-cho', 'Choluteca', 13.30, -87.19)
const PCO = dir('d-pco', 'Puerto Cortés', 15.83, -87.94)
const CMY = dir('d-cmy', 'Comayagua', 14.45, -87.64)

function envio(
  id: string,
  estado: EnvioDetalle['estado'],
  origen: typeof SPS,
  destino: typeof SPS,
  fechaProgramada: string,
  vehiculoPlaca: string | null,
  conductorNombre: string | null,
  tarifa: number,
  clienteNombre = 'Agro Insumos Honduras S.A.',
): EnvioDetalle {
  return {
    id,
    clienteId: 'c-1',
    clienteNombre,
    subastaId: null,
    origenDireccionId: origen.id,
    destinoDireccionId: destino.id,
    vehiculoId: vehiculoPlaca ? `v-${vehiculoPlaca}` : null,
    conductorId: conductorNombre === 'M. Castillo' ? 'k-mc' : conductorNombre ? `k-${conductorNombre}` : null,
    tipoServicio: 'Carga',
    estado,
    pesoKg: 22000,
    volumenM3: null,
    fechaProgramada,
    tarifa,
    costoExterno: 0,
    margen: tarifa,
    origen,
    destino,
    vehiculoPlaca,
    conductorNombre,
  }
}

export const envios: EnvioDetalle[] = [
  envio('0412a7c1-0000-4000-8000-000000000001', 'EnCurso', SPS, TGU, hours(2.5), 'HND-4821', 'M. Castillo', 33900),
  envio('0407b2d4-0000-4000-8000-000000000002', 'Pendiente', LCE, TGU, hours(20), null, null, 28500, 'Importadora del Caribe'),
  envio('0402c9e8-0000-4000-8000-000000000003', 'Asignado', CHO, TGU, hours(-1.5), 'HND-2290', 'J. Mejía', 19800),
  envio('0398d1f2-0000-4000-8000-000000000004', 'EnCurso', PCO, SPS, hours(4), 'HND-1175', 'R. Díaz', 12400, 'Importadora del Caribe'),
  envio('0391e5a3-0000-4000-8000-000000000005', 'Asignado', TGU, CMY, hours(26), 'HND-5512', 'E. Flores', 9600),
  envio('0385f0b6-0000-4000-8000-000000000006', 'Completado', SPS, LCE, hours(-30), 'HND-4821', 'M. Castillo', 21000),
  envio('0379a4c7-0000-4000-8000-000000000007', 'EnCurso', CMY, CHO, hours(1), 'HND-3307', 'K. Rivera', 15200),
]

// ---------- Vehículos ----------

const TIPO_ID: Record<string, string> = {
  'Camión de carga': 'tv-camion',
  'Cabezal con furgón': 'tv-furgon',
  'Plataforma abierta': 'tv-plataforma',
}

export const vehiculos: Vehiculo[] = [
  ['HND-4821', 'Cabezal con furgón', 'EnServicio', '1FUJGLDR8CLBP8821'],
  ['HND-2290', 'Camión de carga', 'EnServicio', null],
  ['HND-1175', 'Plataforma abierta', 'EnServicio', '1M2AX13C7KM001175'],
  ['HND-5512', 'Camión de carga', 'Disponible', null],
  ['HND-3307', 'Cabezal con furgón', 'EnServicio', null],
  ['HND-6640', 'Camión de carga', 'Disponible', null],
  ['HND-7012', 'Plataforma abierta', 'Disponible', null],
  ['HND-8123', 'Cabezal con furgón', 'Mantenimiento', null],
  ['HND-9034', 'Camión de carga', 'Disponible', null],
  ['HND-0458', 'Camión de carga', 'Baja', null],
].map(([placa, tipoVehiculo, estado, vin], index) => ({
  id: `v-${placa}`,
  tipoVehiculoId: TIPO_ID[tipoVehiculo as string],
  tipoVehiculo: tipoVehiculo as string,
  placa: placa as string,
  vin: vin as string | null,
  propiedad: index === 2 ? 'Externo' : 'Propio',
  estado: estado as Vehiculo['estado'],
  seguroVigente: true, // se recalcula con los documentos en handlers.ts
}))

const documento = (placa: string, tipo: TipoDocumento, numero: string, vence: number): DocumentoVehiculo => ({
  id: `doc-${placa}-${tipo}`,
  vehiculoId: `v-${placa}`,
  tipo,
  numero,
  fechaVencimiento: days(vence),
  vencido: vence < 0,
})

/** Un seguro y una revisión por unidad; algunos por vencer o vencidos para la demo. */
export const documentosVehiculo: DocumentoVehiculo[] = vehiculos.flatMap((v, index) => [
  documento(v.placa, 'Seguro', `SEG-2026-${7700 + index}`, v.placa === 'HND-8123' ? -2 : v.placa === 'HND-1175' ? 21 : 200 + index * 10),
  documento(v.placa, 'Revision', `RT-2026-${1100 + index}`, v.placa === 'HND-4821' ? 6 : 120 + index * 5),
])

const CONDUCTOR_DE: Record<string, [string, string]> = {
  'HND-4821': ['k-mc', 'Marco Antonio Castillo'],
  'HND-2290': ['k-jm', 'José Mejía'],
  'HND-3307': ['k-kr', 'Karla Rivera'],
  'HND-1175': ['k-rd', 'Rubén Díaz'],
}

export const asignaciones: Asignacion[] = Object.entries(CONDUCTOR_DE).flatMap(([placa, [conductorId, nombre]], index) => [
  {
    id: `as-${placa}`,
    vehiculoId: `v-${placa}`,
    placa,
    conductorId,
    nombreConductor: nombre,
    fechaInicio: hours(-24 * (60 + index * 15)),
    fechaFin: null,
    vigente: true,
  },
  {
    id: `as-${placa}-prev`,
    vehiculoId: `v-${placa}`,
    placa,
    conductorId: 'k-prev',
    nombreConductor: 'Elvin Flores',
    fechaInicio: hours(-24 * (200 + index * 10)),
    fechaFin: hours(-24 * (61 + index * 15)),
    vigente: false,
  },
])

// ---------- Subastas ----------

/** Empresa del usuario transportista de demostración (admin@ / despacho@). */
export const MI_EMPRESA = { id: 'e-transportes-ejemplo', nombre: 'Transportes Ejemplo' }

export const tiposVehiculo: TipoVehiculoOpcion[] = [
  { id: 'tv-camion', nombre: 'Camión de carga', capacidadKg: 10000, largoM: 7.2, anchoM: 2.4, altoM: 2.2, volumenMaxM3: 38 },
  { id: 'tv-furgon', nombre: 'Cabezal con furgón', capacidadKg: 28000, largoM: 13.6, anchoM: 2.5, altoM: 2.7, volumenMaxM3: 76 },
  { id: 'tv-plataforma', nombre: 'Plataforma abierta', capacidadKg: 25000, largoM: 12.2, anchoM: 2.5, altoM: 0, volumenMaxM3: 0 },
  { id: 'tv-camabaja', nombre: 'Cama baja', capacidadKg: 40000, largoM: 14.6, anchoM: 3, altoM: 0, volumenMaxM3: 0 },
]

export const monedas: MonedaOpcion[] = [
  { codigo: 'HNL', nombre: 'Lempira', simbolo: 'L' },
  { codigo: 'USD', nombre: 'Dólar estadounidense', simbolo: '$' },
]

const direccion = (base: typeof SPS, callePrincipal: string, coloniaSector: string | null): DireccionOpcion => ({
  id: base.id,
  clienteId: null,
  ciudadId: `c-${base.id}`,
  ciudadNombre: base.texto,
  callePrincipal,
  numeroExterior: null,
  coloniaSector,
  referencia: null,
  lat: base.lat,
  lng: base.lng,
})

/** Direcciones de la empresa cliente (Agro Insumos). */
export const direcciones: DireccionOpcion[] = [
  direccion(SPS, 'Bodega central, 3 calle', 'Col. Trejo'),
  direccion(TGU, 'Centro de distribución, Blvd. del Norte', null),
  direccion(PCO, 'Terminal portuaria', 'Zona libre'),
  direccion(CMY, 'Bodega Comayagua, CA-5 km 82', null),
  direccion(CHO, 'Bodega sur, salida a San Marcos', null),
  direccion(LCE, 'Almacén La Ceiba, 1 avenida', 'Barrio El Centro'),
]

export const clientes: Cliente[] = [
  {
    id: 'c-1',
    primerNombre: 'Agro Insumos',
    segundoNombre: null,
    primerApellido: 'Honduras S.A.',
    segundoApellido: null,
    telefono: '2222-1010',
    email: null,
    tipoCliente: 'Empresa',
  },
  {
    id: 'c-2',
    primerNombre: 'Importadora',
    segundoNombre: null,
    primerApellido: 'del Caribe',
    segundoApellido: null,
    telefono: '2222-2020',
    email: null,
    tipoCliente: 'Empresa',
  },
]

const conductoresDemo: [string, string, string | null, string, Conductor['tipoConductor']][] = [
  ['k-mc', 'Marco', 'Antonio', 'Castillo', 'Interno'],
  ['k-jm', 'José', null, 'Mejía', 'Interno'],
  ['k-kr', 'Karla', null, 'Rivera', 'Interno'],
  ['k-rd', 'Rubén', null, 'Díaz', 'Externo'],
]

export const conductores: Conductor[] = conductoresDemo.map(([id, primerNombre, segundoNombre, primerApellido, tipoConductor], index) => ({
  id,
  primerNombre,
  segundoNombre,
  primerApellido,
  segundoApellido: null,
  nombreCompleto: [primerNombre, segundoNombre, primerApellido].filter(Boolean).join(' '),
  telefono: null,
  email: id === 'k-mc' ? 'conductor@quickgo.demo' : null,
  tipoConductor,
  licencia: `0801-1990-0000${index}`,
  venceLicencia: days(index === 0 ? 15 : 400),
  estado: 'Activo',
  tieneAcceso: id === 'k-mc',
}))

function subasta(
  id: string,
  descripcion: string,
  tipoVehiculoId: string,
  pesoKg: number,
  precioMaximo: number,
  fechaCierre: string,
  estado: Subasta['estado'],
  origen = SPS,
  destino = TGU,
): Subasta {
  return {
    id,
    tipoVehiculoId,
    tipoVehiculo: tiposVehiculo.find((t) => t.id === tipoVehiculoId)!.nombre,
    origenDireccionId: origen.id,
    destinoDireccionId: destino.id,
    descripcion,
    pesoKg,
    volumenM3: null,
    precioMaximo,
    monedaCodigo: 'HNL',
    fechaCierre,
    estado,
    totalPujas: 0,
    envioId: estado === 'Adjudicada' ? envios[0].id : null,
  }
}

export const subastas: Subasta[] = [
  subasta('0148aa00-0000-4000-8000-000000000001', 'Granos básicos, a granel', 'tv-furgon', 22000, 38000, hours(2.2), 'Abierta'),
  subasta('0147bb00-0000-4000-8000-000000000002', 'Fertilizante en sacos', 'tv-camion', 9000, 21500, hours(9), 'Abierta', PCO, CMY),
  subasta('0145cc00-0000-4000-8000-000000000003', 'Maquinaria agrícola', 'tv-plataforma', 18000, 45000, hours(40), 'Abierta', CHO, LCE),
  subasta('0142dd00-0000-4000-8000-000000000004', 'Café pergamino', 'tv-furgon', 20000, 34000, hours(-20), 'Adjudicada'),
  subasta('0139ee00-0000-4000-8000-000000000005', 'Insumos veterinarios', 'tv-camion', 6000, 14000, hours(-50), 'Vencida', CMY, TGU),
]

const COMPETENCIA = ['Logística Cascada', 'Fletes del Norte', 'Carga Rápida HN', 'Conductor independiente', 'Transportes Valle']

/** Pujas de otras empresas; montos descendentes por debajo del precio máximo. */
function generarPujas(s: Subasta, cantidad: number, incluirMia: number | null): PujaDetalle[] {
  const lista: PujaDetalle[] = Array.from({ length: cantidad }, (_, index) => ({
    id: `p-${s.id.slice(0, 4)}-${index}`,
    subastaId: s.id,
    empresaId: `e-${index}`,
    empresaNombre: COMPETENCIA[index % COMPETENCIA.length],
    conductorId: `k-ext-${index}`,
    conductorNombre: ['R. Flores', 'L. Ordóñez', 'C. Martínez', 'D. Paz', 'A. Zelaya'][index % 5],
    monto: Math.round(s.precioMaximo * (0.99 - index * 0.025)),
    mensaje: index === 0 ? 'Disponible para cargar desde las 6:00. Seguro de carga incluido.' : null,
    estado: s.estado === 'Adjudicada' ? (index === cantidad - 1 ? 'Ganadora' : 'Perdedora') : 'Activa',
  }))
  if (incluirMia != null) {
    lista.push({
      id: `p-${s.id.slice(0, 4)}-mia`,
      subastaId: s.id,
      empresaId: MI_EMPRESA.id,
      empresaNombre: MI_EMPRESA.nombre,
      conductorId: 'k-mc',
      conductorNombre: 'Marco Antonio Castillo',
      monto: incluirMia,
      mensaje: 'Unidad con GPS y seguro de carga vigente.',
      estado: 'Activa',
    })
  }
  return lista
}

export const pujas: PujaDetalle[] = [
  ...generarPujas(subastas[0], 4, 34800),
  ...generarPujas(subastas[1], 3, null),
  ...generarPujas(subastas[2], 0, null),
  ...generarPujas(subastas[3], 6, null),
]

// ---------- Cotizaciones ----------

export interface CotizacionDemo {
  id: string
  envioId: string
  monto: number
  monedaCodigo: string
  validaHasta: string
  aceptada: boolean
}

/** Cotizaciones de la empresa transportista de demostración. */
export const cotizaciones: CotizacionDemo[] = [
  {
    id: 'c1000000-0000-4000-8000-000000000001',
    envioId: envios[0].id,
    monto: 33500,
    monedaCodigo: 'HNL',
    validaHasta: hours(72),
    aceptada: false,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000002',
    envioId: envios[1].id,
    monto: 28000,
    monedaCodigo: 'HNL',
    validaHasta: hours(30),
    aceptada: false,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000003',
    envioId: envios[2].id,
    monto: 19500,
    monedaCodigo: 'HNL',
    validaHasta: hours(-12),
    aceptada: false,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000004',
    envioId: envios[3].id,
    monto: 12200,
    monedaCodigo: 'HNL',
    validaHasta: hours(-48),
    aceptada: true,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000005',
    envioId: envios[4].id,
    monto: 9400,
    monedaCodigo: 'HNL',
    validaHasta: hours(48),
    aceptada: false,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000006',
    envioId: envios[5].id,
    monto: 20800,
    monedaCodigo: 'HNL',
    validaHasta: hours(-100),
    aceptada: true,
  },
  {
    id: 'c1000000-0000-4000-8000-000000000007',
    envioId: envios[6].id,
    monto: 15100,
    monedaCodigo: 'HNL',
    validaHasta: hours(18),
    aceptada: false,
  },
]

// ---------- Facturas y pagos ----------

export interface PagoDemo {
  id: string
  metodo: MetodoPago
  monto: number
  fechaPago: string
}

export interface FacturaDemo {
  id: string
  envioId: string
  monto: number
  monedaCodigo: string
  estado: EstadoFactura
  fechaEmision: string
  pagos: PagoDemo[]
}

/** Facturas históricas de la empresa transportista de demostración. */
export const facturas: FacturaDemo[] = [
  {
    id: 'f1a2b3c4-0000-4000-8000-000000000001',
    envioId: '0340f1a0-0000-4000-8000-000000000008',
    monto: 18500,
    monedaCodigo: 'HNL',
    estado: 'Pendiente',
    fechaEmision: hours(-72),
    pagos: [
      {
        id: 'a1b2c3d4-0000-4000-8000-000000000001',
        metodo: 'Efectivo',
        monto: 5000,
        fechaPago: hours(-48),
      },
    ],
  },
  {
    id: 'f2b3c4d5-0000-4000-8000-000000000002',
    envioId: '0332c4b0-0000-4000-8000-000000000009',
    monto: 9800,
    monedaCodigo: 'HNL',
    estado: 'Pendiente',
    fechaEmision: hours(-96),
    pagos: [],
  },
  {
    id: 'f3c4d5e6-0000-4000-8000-000000000003',
    envioId: '0328d5c0-0000-4000-8000-000000000010',
    monto: 12400,
    monedaCodigo: 'HNL',
    estado: 'Pagada',
    fechaEmision: hours(-240),
    pagos: [
      {
        id: 'b2c3d4e5-0000-4000-8000-000000000002',
        metodo: 'Transferencia',
        monto: 12400,
        fechaPago: hours(-200),
      },
    ],
  },
]
