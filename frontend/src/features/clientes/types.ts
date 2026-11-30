export interface ClienteRequest {
  primerNombre: string
  segundoNombre: string | null
  primerApellido: string
  segundoApellido: string | null
  telefono: string
  email: string | null
  tipoCliente: 'Empresa' | 'Particular'
}

export interface Cliente extends Omit<ClienteRequest, 'tipoCliente'> {
  id: string
  tipoCliente: string
}

export function nombreCliente(cliente: Cliente) {
  return [cliente.primerNombre, cliente.segundoNombre, cliente.primerApellido, cliente.segundoApellido]
    .filter(Boolean)
    .join(' ')
}
