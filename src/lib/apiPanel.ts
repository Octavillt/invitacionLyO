import { ErrorDeApi, esEntero, esEstado, esObjeto, esTexto, pedir, type EstadoInvitacion } from './api'

/** Una invitación como la ve el panel privado (contrato en docs/api-confirmacion.md). */
export interface InvitadoPanel {
  codigo: string
  nombre: string
  pases: number
  telefono: string
  correo: string
  grupo: string
  /** "Invitación enviada" = Sí en la hoja. */
  enviada: boolean
  notas: string
  link: string
  estado: EstadoInvitacion
  asistentes: number
  nombres: string[]
  restricciones: string
  mensaje: string
  /** ISO-8601 con -06:00; '' si no ha respondido. */
  fecha: string
}

export interface DatosPanel {
  /** Momento en que el servidor armó los datos (ISO-8601). */
  generado: string
  /** true mientras se pueda confirmar. */
  abierta: boolean
  invitados: InvitadoPanel[]
  /** Filas de la hoja con nombre pero pases no válidos. */
  omitidas: number[]
}

export interface ClientePanel {
  obtenerPanel(pin: string): Promise<DatosPanel>
}

const CAMPOS_DE_TEXTO = ['codigo', 'telefono', 'correo', 'grupo', 'notas', 'link', 'restricciones', 'mensaje', 'fecha'] as const

function esInvitadoPanel(valor: unknown): valor is InvitadoPanel {
  return (
    esObjeto(valor) &&
    CAMPOS_DE_TEXTO.every((campo) => esTexto(valor[campo])) &&
    esTexto(valor.nombre) &&
    valor.nombre.trim() !== '' &&
    esEntero(valor.pases, 1, 20) &&
    typeof valor.enviada === 'boolean' &&
    esEstado(valor.estado) &&
    esEntero(valor.asistentes, 0, 20) &&
    Array.isArray(valor.nombres) &&
    valor.nombres.every(esTexto)
  )
}

function esDatosPanel(valor: unknown): valor is DatosPanel {
  return (
    esObjeto(valor) &&
    esTexto(valor.generado) &&
    typeof valor.abierta === 'boolean' &&
    Array.isArray(valor.invitados) &&
    valor.invitados.every(esInvitadoPanel) &&
    Array.isArray(valor.omitidas) &&
    valor.omitidas.every((fila) => esEntero(fila, 2, 1_000_000))
  )
}

export function crearClientePanel(urlBase: string): ClientePanel {
  return {
    async obtenerPanel(pin) {
      const cuerpo = await pedir(urlBase, {
        method: 'POST',
        // text/plain: petición "simple", sin preflight de CORS (Apps Script no lo responde).
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ accion: 'panel', pin }),
      })
      if (!esDatosPanel(cuerpo.panel)) throw new ErrorDeApi('error_servidor')
      return cuerpo.panel
    },
  }
}

/** Cliente con la URL de VITE_API_URL; null si no está configurada. */
export const clientePanel: ClientePanel | null = import.meta.env.VITE_API_URL
  ? crearClientePanel(import.meta.env.VITE_API_URL)
  : null
