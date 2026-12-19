/** Letras y números del código personal, sin los que se confunden (0/O, 1/I). */
export const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

const FORMATO = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/

export type LecturaCodigo = { tipo: 'sin-codigo' } | { tipo: 'invalido' } | { tipo: 'valido'; codigo: string }

/** Lee el código del parámetro ?i= del link personal (acepta minúsculas y espacios alrededor). */
export function leerCodigo(search: string): LecturaCodigo {
  const crudo = new URLSearchParams(search).get('i')?.trim() ?? ''
  if (crudo === '') return { tipo: 'sin-codigo' }
  const codigo = crudo.toUpperCase()
  return FORMATO.test(codigo) ? { tipo: 'valido', codigo } : { tipo: 'invalido' }
}
