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
  const apellido = cliente.tipoCliente === 'Empresa' && cliente.telefono === '-' && cliente.primerApellido === '-'
    ? null
    : cliente.primerApellido
  return [cliente.primerNombre, cliente.segundoNombre, apellido, cliente.segundoApellido]
    .map((parte) => parte?.trim())
    .filter(Boolean)
    .join(' ')
}
