/** Luminancia relativa de un color "#RRGGBB" (fórmula de WCAG 2). */
export function luminancia(hex: string): number {
  const canal = (inicio: number) => {
    const c = parseInt(hex.slice(inicio, inicio + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
}

/** Razón de contraste entre dos colores (de 1 a 21), en cualquier orden. */
export function contraste(a: string, b: string): number {
  const la = luminancia(a)
  const lb = luminancia(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** De los tonos de piel dados, el que más contrasta con el color de la prenda. */
export function tonoDePiel(prenda: string, tonos: readonly string[]): string {
  return tonos.reduce((mejor, tono) => (contraste(tono, prenda) > contraste(mejor, prenda) ? tono : mejor))
}
