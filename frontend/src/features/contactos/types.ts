export interface Contacto {
  id: string
  nombreCompleto: string
  cargo: string | null
  telefono: string
  email: string
  activo: boolean
}

export interface ContactoRequest {
  nombreCompleto: string
  cargo: string | null
  telefono: string
  email: string
}
