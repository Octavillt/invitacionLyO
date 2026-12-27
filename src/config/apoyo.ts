/**
 * Datos bancarios de la sección Apoyo económico.
 * El repo es público: ningún número de cuenta, CLABE o tarjeta se escribe en el
 * código. Se leen de variables de entorno (VITE_APOYO_*) que los novios
 * configuran en el hosting al compilar. Ver docs/apoyo-economico.md.
 */

/** Datos bancarios válidos para la sección Apoyo económico. */
export interface ApoyoEconomico {
  banco: string
  titular: string
  clabe?: string
  cuenta?: string
  tarjeta?: string
}

/** Entorno de Vite: cadenas, banderas (DEV/PROD) y variables ausentes. */
type Entorno = Record<string, string | boolean | undefined>

/** Texto recortado; undefined si el valor no es cadena o queda vacío. */
const leerTexto = (valor: string | boolean | undefined): string | undefined => {
  if (typeof valor !== 'string') return undefined
  const recortado = valor.trim()
  return recortado === '' ? undefined : recortado
}

/** Solo los dígitos del valor (sin espacios ni guiones); '' si no trae nada útil. */
const leerDigitos = (valor: string | boolean | undefined): string =>
  typeof valor === 'string' ? valor.replace(/\D/g, '') : ''

/** Una CLABE interbancaria vale solo con 18 dígitos. */
const esClabeValida = (digitos: string): boolean => digitos.length === 18

/** Un número de cuenta vale con 8 a 20 dígitos. */
const esCuentaValida = (digitos: string): boolean => digitos.length >= 8 && digitos.length <= 20

/** Una tarjeta vale solo con 16 dígitos. */
const esTarjetaValida = (digitos: string): boolean => digitos.length === 16

/**
 * Lee y valida los datos bancarios del entorno. Devuelve null si falta el
 * banco o el titular, o si no queda ningún número válido: sin datos no se
 * muestra la sección (y ningún número inválido aparece en el objeto).
 */
export function leerApoyoEconomico(entorno: Entorno): ApoyoEconomico | null {
  const banco = leerTexto(entorno.VITE_APOYO_BANCO)
  const titular = leerTexto(entorno.VITE_APOYO_TITULAR)
  if (banco === undefined || titular === undefined) return null

  const clabe = leerDigitos(entorno.VITE_APOYO_CLABE)
  const cuenta = leerDigitos(entorno.VITE_APOYO_CUENTA)
  const tarjeta = leerDigitos(entorno.VITE_APOYO_TARJETA)

  const datos: ApoyoEconomico = { banco, titular }
  if (esClabeValida(clabe)) datos.clabe = clabe
  if (esCuentaValida(cuenta)) datos.cuenta = cuenta
  if (esTarjetaValida(tarjeta)) datos.tarjeta = tarjeta

  const hayNumeros = datos.clabe !== undefined || datos.cuenta !== undefined || datos.tarjeta !== undefined
  return hayNumeros ? datos : null
}

/** Datos con los que se compiló esta invitación (null si no se configuraron). */
export const apoyoEconomico = leerApoyoEconomico(import.meta.env)
