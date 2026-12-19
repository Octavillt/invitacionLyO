import type { DatosRespuesta, RespuestaGuardada } from './api'

export const LIMITES = { nombre: 80, restricciones: 300, mensaje: 500 } as const

/** Estado del formulario mientras el invitado lo llena. */
export interface BorradorRespuesta {
  asistira: boolean | null
  asistentes: number
  nombres: string[]
  restricciones: string
  mensaje: string
}

export interface ErroresRespuesta {
  asistira?: string
  asistentes?: string
  /** Un error por posición (undefined si ese nombre está bien). */
  nombres?: (string | undefined)[]
  restricciones?: string
  mensaje?: string
}

export type ResultadoValidacion = { valido: true; datos: DatosRespuesta } | { valido: false; errores: ErroresRespuesta }

export function borradorVacio(): BorradorRespuesta {
  return { asistira: null, asistentes: 1, nombres: [''], restricciones: '', mensaje: '' }
}

/** Borrador para editar una respuesta ya guardada. */
export function borradorDesde(respuesta: RespuestaGuardada): BorradorRespuesta {
  return respuesta.asistira
    ? {
        asistira: true,
        asistentes: respuesta.asistentes,
        nombres: [...respuesta.nombres],
        restricciones: respuesta.restricciones,
        mensaje: respuesta.mensaje,
      }
    : { asistira: false, asistentes: 1, nombres: [''], restricciones: '', mensaje: respuesta.mensaje }
}

const hayErrores = (errores: ErroresRespuesta) => Object.keys(errores).length > 0

export function validarRespuesta(borrador: BorradorRespuesta, pases: number): ResultadoValidacion {
  const errores: ErroresRespuesta = {}
  const mensaje = borrador.mensaje.trim()
  if (mensaje.length > LIMITES.mensaje) errores.mensaje = `Escribe hasta ${LIMITES.mensaje} caracteres.`

  if (borrador.asistira === null) {
    errores.asistira = 'Elige si podrán acompañarnos.'
    return { valido: false, errores }
  }

  if (!borrador.asistira) {
    return hayErrores(errores)
      ? { valido: false, errores }
      : { valido: true, datos: { asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje } }
  }

  const restricciones = borrador.restricciones.trim()
  if (restricciones.length > LIMITES.restricciones) errores.restricciones = `Escribe hasta ${LIMITES.restricciones} caracteres.`

  const { asistentes } = borrador
  if (!Number.isInteger(asistentes) || asistentes < 1 || asistentes > pases) {
    errores.asistentes = `Elige cuántas personas asistirán (de 1 a ${pases}).`
    return { valido: false, errores }
  }

  const nombres = Array.from({ length: asistentes }, (_, indice) => (borrador.nombres[indice] ?? '').trim())
  const erroresNombres = nombres.map((nombre, indice) => {
    if (nombre === '') return `Escribe el nombre de la persona ${indice + 1}.`
    if (nombre.length > LIMITES.nombre) return `El nombre puede tener hasta ${LIMITES.nombre} caracteres.`
    return undefined
  })
  if (erroresNombres.some((error) => error !== undefined)) errores.nombres = erroresNombres

  return hayErrores(errores)
    ? { valido: false, errores }
    : { valido: true, datos: { asistira: true, asistentes, nombres, restricciones, mensaje } }
}
