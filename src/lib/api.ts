export type EstadoInvitacion = 'pendiente' | 'confirmado' | 'no_asiste'

/** Lo que el invitado manda al confirmar. */
export interface DatosRespuesta {
  asistira: boolean
  asistentes: number
  nombres: string[]
  restricciones: string
  mensaje: string
}

/** Respuesta ya guardada en la hoja. */
export interface RespuestaGuardada extends DatosRespuesta {
  fecha: string
}

export interface Invitacion {
  codigo: string
  nombre: string
  pases: number
  estado: EstadoInvitacion
  respuesta: RespuestaGuardada | null
  /** true mientras se pueda confirmar o cambiar la respuesta. */
  abierta: boolean
}

export type CodigoErrorApi =
  | 'codigo_invalido'
  | 'fuera_de_plazo'
  | 'excede_pases'
  | 'datos_invalidos'
  | 'error_servidor'
  | 'sin_conexion'
  | 'pin_incorrecto'
  | 'bloqueado'
  | 'panel_no_configurado'

export class ErrorDeApi extends Error {
  readonly codigo: CodigoErrorApi
  /** Solo con pin_incorrecto: cuántos intentos quedan antes del bloqueo (null si el servidor no lo dijo). */
  readonly intentosRestantes: number | null

  constructor(codigo: CodigoErrorApi, intentosRestantes: number | null = null) {
    super(`API de confirmaciones: ${codigo}`)
    this.name = 'ErrorDeApi'
    this.codigo = codigo
    this.intentosRestantes = intentosRestantes
  }
}

export interface ClienteApi {
  obtenerInvitacion(codigo: string): Promise<Invitacion>
  enviarRespuesta(codigo: string, datos: DatosRespuesta): Promise<{ estado: EstadoInvitacion; fecha: string }>
}

const ERRORES_DEL_SERVIDOR: readonly CodigoErrorApi[] = [
  'codigo_invalido',
  'fuera_de_plazo',
  'excede_pases',
  'datos_invalidos',
  'error_servidor',
  'pin_incorrecto',
  'bloqueado',
  'panel_no_configurado',
]
const ESTADOS: readonly EstadoInvitacion[] = ['pendiente', 'confirmado', 'no_asiste']
/** Apps Script puede tardar varios segundos en "despertar". */
const ESPERA_MAXIMA_MS = 20_000

export const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor)
export const esTexto = (valor: unknown): valor is string => typeof valor === 'string'
export const esEntero = (valor: unknown, minimo: number, maximo: number): boolean =>
  typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= maximo
export const esEstado = (valor: unknown): valor is EstadoInvitacion => ESTADOS.includes(valor as EstadoInvitacion)

function esRespuestaGuardada(valor: unknown): valor is RespuestaGuardada {
  return (
    esObjeto(valor) &&
    typeof valor.asistira === 'boolean' &&
    esEntero(valor.asistentes, 0, 20) &&
    Array.isArray(valor.nombres) &&
    valor.nombres.every(esTexto) &&
    esTexto(valor.restricciones) &&
    esTexto(valor.mensaje) &&
    esTexto(valor.fecha)
  )
}

function esInvitacion(valor: unknown): valor is Invitacion {
  return (
    esObjeto(valor) &&
    esTexto(valor.codigo) &&
    esTexto(valor.nombre) &&
    valor.nombre.trim() !== '' &&
    esEntero(valor.pases, 1, 20) &&
    esEstado(valor.estado) &&
    typeof valor.abierta === 'boolean' &&
    (valor.respuesta === null || esRespuestaGuardada(valor.respuesta))
  )
}

/** Rechaza la promesa si tarda más de `ms`. */
function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolver, rechazar) => {
    const temporizador = setTimeout(() => rechazar(new Error('tiempo de espera agotado')), ms)
    promesa.then(
      (valor) => {
        clearTimeout(temporizador)
        resolver(valor)
      },
      (error: unknown) => {
        clearTimeout(temporizador)
        rechazar(error)
      },
    )
  })
}

/** Hace la petición y devuelve el JSON con ok: true; si no, lanza ErrorDeApi. */
export async function pedir(url: string, opciones: RequestInit): Promise<Record<string, unknown>> {
  let respuesta: Response
  try {
    respuesta = await conLimite(fetch(url, opciones), ESPERA_MAXIMA_MS)
  } catch {
    throw new ErrorDeApi('sin_conexion')
  }
  if (!respuesta.ok) throw new ErrorDeApi('error_servidor')
  let cuerpo: unknown
  try {
    cuerpo = await respuesta.json()
  } catch {
    throw new ErrorDeApi('error_servidor')
  }
  if (!esObjeto(cuerpo)) throw new ErrorDeApi('error_servidor')
  if (cuerpo.ok === true) return cuerpo
  const conocido = ERRORES_DEL_SERVIDOR.find((codigo) => codigo === cuerpo.error)
  const restantes = esEntero(cuerpo.intentosRestantes, 0, 10) ? (cuerpo.intentosRestantes as number) : null
  throw new ErrorDeApi(conocido ?? 'error_servidor', restantes)
}

export function crearClienteApi(urlBase: string): ClienteApi {
  return {
    async obtenerInvitacion(codigo) {
      const url = new URL(urlBase)
      url.searchParams.set('accion', 'invitacion')
      url.searchParams.set('codigo', codigo)
      const cuerpo = await pedir(url.toString(), { method: 'GET' })
      if (!esInvitacion(cuerpo.invitacion)) throw new ErrorDeApi('error_servidor')
      return cuerpo.invitacion
    },
    async enviarRespuesta(codigo, datos) {
      const cuerpo = await pedir(urlBase, {
        method: 'POST',
        // text/plain es una petición "simple": sin preflight de CORS, que Apps Script no responde.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'rsvp', codigo, ...datos }),
      })
      if (!esEstado(cuerpo.estado) || !esTexto(cuerpo.fecha)) throw new ErrorDeApi('error_servidor')
      return { estado: cuerpo.estado, fecha: cuerpo.fecha }
    },
  }
}

/** Cliente con la URL de VITE_API_URL; null si no está configurada (el sitio funciona sin confirmaciones). */
export const clienteApi: ClienteApi | null = import.meta.env.VITE_API_URL
  ? crearClienteApi(import.meta.env.VITE_API_URL)
  : null
