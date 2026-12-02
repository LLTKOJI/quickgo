function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function terminosBusqueda(texto: string) {
  return normalizar(texto).split(/\s+/).filter(Boolean)
}

export function coincideBusqueda(terminos: string[], ...campos: (string | null | undefined)[]) {
  if (terminos.length === 0) return true
  const texto = normalizar(campos.join(' '))
  return terminos.every((termino) => texto.includes(termino))
}
