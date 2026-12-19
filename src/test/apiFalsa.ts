import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { DatosRespuesta, EstadoInvitacion, Invitacion } from '../lib/api'

/** URL ficticia de la API de confirmaciones (Apps Script) que usan las pruebas. */
export const URL_API = 'https://api.prueba.invalid/exec'

/** Código de la invitación de prueba. */
export const CODIGO = 'K7M2QX9A'

/** Fecha con la que el servidor falso registra cada respuesta. */
export const FECHA_RESPUESTA = '2026-12-20T10:00:00-06:00'

/** Invitación de ejemplo: 4 pases, sin responder y dentro del plazo. */
export function invitacionDePrueba(cambios: Partial<Invitacion> = {}): Invitacion {
  return {
    codigo: CODIGO,
    nombre: 'Familia Pérez López',
    pases: 4,
    estado: 'pendiente',
    respuesta: null,
    abierta: true,
    ...cambios,
  }
}

/** Lo que recibió el servidor falso en cada POST. */
export interface EnvioRecibido {
  contentType: string | null
  cuerpo: Record<string, unknown>
}

/**
 * Servidor falso de la API de confirmaciones, con MSW. Sigue el contrato de
 * docs/api-confirmacion.md: GET ?accion=invitacion&codigo=… y POST text/plain con
 * { accion: 'rsvp', codigo, asistira, asistentes, nombres, restricciones, mensaje }.
 */
export function crearApiFalsa() {
  const invitaciones = new Map<string, Invitacion>()
  /** Códigos consultados con GET, en orden. */
  const consultas: string[] = []
  /** Cuerpos recibidos con POST, en orden. */
  const envios: EnvioRecibido[] = []

  const servidor = setupServer(
    http.get(URL_API, ({ request }) => {
      const url = new URL(request.url)
      const codigo = url.searchParams.get('codigo') ?? ''
      consultas.push(codigo)
      if (url.searchParams.get('accion') !== 'invitacion') {
        return HttpResponse.json({ ok: false, error: 'datos_invalidos' })
      }
      const invitacion = invitaciones.get(codigo)
      return HttpResponse.json(invitacion ? { ok: true, invitacion } : { ok: false, error: 'codigo_invalido' })
    }),
    http.post(URL_API, async ({ request }) => {
      const cuerpo = JSON.parse(await request.text()) as Record<string, unknown>
      envios.push({ contentType: request.headers.get('content-type'), cuerpo })
      const invitacion = invitaciones.get(String(cuerpo.codigo))
      if (!invitacion) return HttpResponse.json({ ok: false, error: 'codigo_invalido' })
      if (!invitacion.abierta) return HttpResponse.json({ ok: false, error: 'fuera_de_plazo' })
      const datos = cuerpo as unknown as DatosRespuesta
      if (datos.asistentes > invitacion.pases) return HttpResponse.json({ ok: false, error: 'excede_pases' })
      const estado: EstadoInvitacion = datos.asistira ? 'confirmado' : 'no_asiste'
      invitaciones.set(invitacion.codigo, {
        ...invitacion,
        estado,
        respuesta: {
          asistira: datos.asistira,
          asistentes: datos.asistentes,
          nombres: datos.nombres,
          restricciones: datos.restricciones,
          mensaje: datos.mensaje,
          fecha: FECHA_RESPUESTA,
        },
      })
      return HttpResponse.json({ ok: true, estado, fecha: FECHA_RESPUESTA })
    }),
  )

  /** Deja una sola invitación guardada y borra el historial de consultas y envíos. */
  function reiniciar(invitacion: Invitacion = invitacionDePrueba()) {
    invitaciones.clear()
    invitaciones.set(invitacion.codigo, invitacion)
    consultas.length = 0
    envios.length = 0
  }

  reiniciar()
  return { servidor, invitaciones, consultas, envios, reiniciar }
}
