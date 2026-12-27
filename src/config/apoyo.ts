/**
 * Datos bancarios de la sección Apoyo económico.
 * El repo es público: las cuentas se configuran en el hosting al compilar
 * con VITE_APOYO_* y VITE_APOYO_2_*. Ver docs/apoyo-economico.md.
 */

/** Cuenta con banco, titular y al menos un número válido. */
export interface CuentaApoyo {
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

/** Lee una cuenta y descarta los números con longitud inválida. */
function leerCuentaApoyo(entorno: Entorno, prefijo: 'VITE_APOYO_' | 'VITE_APOYO_2_'): CuentaApoyo | null {
  const banco = leerTexto(entorno[`${prefijo}BANCO`])
  const titular = leerTexto(entorno[`${prefijo}TITULAR`])
  if (banco === undefined || titular === undefined) return null

  const clabe = leerDigitos(entorno[`${prefijo}CLABE`])
  const cuenta = leerDigitos(entorno[`${prefijo}CUENTA`])
  const tarjeta = leerDigitos(entorno[`${prefijo}TARJETA`])

  const datos: CuentaApoyo = { banco, titular }
  if (esClabeValida(clabe)) datos.clabe = clabe
  if (esCuentaValida(cuenta)) datos.cuenta = cuenta
  if (esTarjetaValida(tarjeta)) datos.tarjeta = tarjeta

  const hayNumeros = datos.clabe !== undefined || datos.cuenta !== undefined || datos.tarjeta !== undefined
  return hayNumeros ? datos : null
}

/** Conserva las cuentas válidas en el orden en que se muestran. */
export function leerCuentasApoyo(entorno: Entorno): CuentaApoyo[] {
  const primera = leerCuentaApoyo(entorno, 'VITE_APOYO_')
  const segunda = leerCuentaApoyo(entorno, 'VITE_APOYO_2_')
  return [primera, segunda].filter((cuenta) => cuenta !== null)
}

/** Cuentas configuradas al compilar la invitación. */
export const cuentasApoyo = leerCuentasApoyo(import.meta.env)
