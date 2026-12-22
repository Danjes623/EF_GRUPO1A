export function quitarTildes(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function colapsarEspacios(texto: string): string {
  return texto.replace(/\s+/g, " ").trim();
}

export function normalizarEncabezado(texto: unknown): string {
  if (texto === null || texto === undefined) return "";
  return colapsarEspacios(quitarTildes(String(texto)).toUpperCase());
}

export function normalizarTextoBusqueda(texto: unknown): string {
  if (texto === null || texto === undefined) return "";
  return colapsarEspacios(quitarTildes(String(texto)).toLowerCase());
}

export function normalizarTexto(texto: unknown): string | null {
  if (texto === null || texto === undefined) return null;
  const limpio = String(texto)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return limpio.length === 0 ? null : limpio;
}
