export interface TipoVehiculoCatalogo {
  id: string
  nombre: string
  capacidadKg: number
  largoM: number
  anchoM: number
  altoM: number
  volumenMaxM3: number
}

export interface MonedaCatalogo {
  codigo: string
  nombre: string
  simbolo: string | null
}

export interface PaisCatalogo {
  id: string
  nombre: string
  codigoIso: string
}

export interface DepartamentoCatalogo {
  id: string
  paisId: string
  nombre: string
}

export interface CiudadCatalogo {
  id: string
  departamentoId: string
  nombre: string
  codigoPostal: string | null
}

export interface ResumenGeografia {
  paises: PaisCatalogo[]
  totalDepartamentos: number
  totalCiudades: number
}
