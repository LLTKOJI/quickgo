export interface Direccion {
  id: string
  clienteId: string | null
  ciudadId: string
  departamentoId: string
  ciudadNombre: string
  callePrincipal: string
  numeroExterior: string | null
  coloniaSector: string | null
  referencia: string | null
  lat: number
  lng: number
}

export interface DireccionRequest {
  clienteId: string | null
  ciudadId: string
  callePrincipal: string
  numeroExterior: string | null
  coloniaSector: string | null
  referencia: string | null
  lat: number
  lng: number
}

export interface Pais {
  id: string
  nombre: string
  codigoIso: string
}

export interface Departamento {
  id: string
  paisId: string
  nombre: string
}

export interface Ciudad {
  id: string
  departamentoId: string
  nombre: string
  codigoPostal: string | null
}
