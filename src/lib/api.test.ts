import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CODIGO, crearApiFalsa, FECHA_RESPUESTA, invitacionDePrueba, URL_API } from '../test/apiFalsa'
import { clienteApi, crearClienteApi, ErrorDeApi, type DatosRespuesta } from './api'

const api = crearApiFalsa()
beforeAll(() => api.servidor.listen({ onUnhandledRequest: 'error' }))
beforeEach(() => api.reiniciar())
afterEach(() => api.servidor.resetHandlers())
afterAll(() => api.servidor.close())

const cliente = crearClienteApi(URL_API)

const DATOS: DatosRespuesta = { asistira: true, asistentes: 2, nombres: ['Ana Pérez', 'Luis Pérez'], restricciones: '', mensaje: 'Felicidades' }

/** Código del ErrorDeApi con el que falla la promesa (o una descripción si no falla así). */
async function codigoDeError(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa
  } catch (error) {
    return error instanceof ErrorDeApi ? error.codigo : `otro error: ${String(error)}`
  }
  return 'sin error'
}

describe('cliente de la API de confirmaciones', () => {
  it('sin VITE_API_URL no hay cliente (el sitio funciona sin confirmaciones)', () => {
    expect(clienteApi).toBeNull()
  })

  it('obtiene la invitación con GET ?accion=invitacion&codigo=…', async () => {
    await expect(cliente.obtenerInvitacion(CODIGO)).resolves.toEqual(invitacionDePrueba())
    expect(api.consultas).toEqual([CODIGO])
  })

  it('también lee una invitación ya respondida y fuera de plazo', async () => {
    const respondida = invitacionDePrueba({
      estado: 'no_asiste',
      abierta: false,
      respuesta: { asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: 'Los queremos', fecha: FECHA_RESPUESTA },
    })
    api.reiniciar(respondida)
    await expect(cliente.obtenerInvitacion(CODIGO)).resolves.toEqual(respondida)
  })

  it('un código que no existe → codigo_invalido', async () => {
    expect(await codigoDeError(cliente.obtenerInvitacion('ZZZZZZZZ'))).toBe('codigo_invalido')
  })

  it('sin red → sin_conexion', async () => {
    api.servidor.use(http.get(URL_API, () => HttpResponse.error()))
    expect(await codigoDeError(cliente.obtenerInvitacion(CODIGO))).toBe('sin_conexion')
  })

  it('respuesta que no es JSON, HTTP 500, forma inesperada o error desconocido → error_servidor', async () => {
    const casos = [
      () => new HttpResponse('<html>Error</html>', { headers: { 'Content-Type': 'text/html' } }),
      () => HttpResponse.json({ ok: true, invitacion: invitacionDePrueba() }, { status: 500 }),
      () => HttpResponse.json({ ok: true }),
      () => HttpResponse.json({ ok: true, invitacion: { ...invitacionDePrueba(), pases: 0 } }),
      () => HttpResponse.json({ ok: true, invitacion: { ...invitacionDePrueba(), nombre: '' } }),
      () => HttpResponse.json({ ok: true, invitacion: { ...invitacionDePrueba(), estado: 'otro' } }),
      () => HttpResponse.json({ ok: true, invitacion: { ...invitacionDePrueba(), abierta: 'sí' } }),
      () => HttpResponse.json({ ok: false, error: 'algo_desconocido' }),
    ]
    for (const [indice, responder] of casos.entries()) {
      api.servidor.use(http.get(URL_API, responder))
      expect(await codigoDeError(cliente.obtenerInvitacion(CODIGO)), `caso ${indice}`).toBe('error_servidor')
    }
  })

  it('envía la respuesta por POST como text/plain (sin preflight de CORS) y devuelve estado y fecha', async () => {
    await expect(cliente.enviarRespuesta(CODIGO, DATOS)).resolves.toEqual({ estado: 'confirmado', fecha: FECHA_RESPUESTA })
    expect(api.envios).toHaveLength(1)
    expect(api.envios[0]?.contentType).toMatch(/^text\/plain/)
    expect(api.envios[0]?.cuerpo).toEqual({ accion: 'rsvp', codigo: CODIGO, ...DATOS })
  })

  it('traduce los errores del servidor al enviar', async () => {
    for (const error of ['fuera_de_plazo', 'excede_pases', 'datos_invalidos', 'codigo_invalido', 'error_servidor'] as const) {
      api.servidor.use(http.post(URL_API, () => HttpResponse.json({ ok: false, error })))
      expect(await codigoDeError(cliente.enviarRespuesta(CODIGO, DATOS)), error).toBe(error)
    }
    api.servidor.use(http.post(URL_API, () => HttpResponse.error()))
    expect(await codigoDeError(cliente.enviarRespuesta(CODIGO, DATOS))).toBe('sin_conexion')
    api.servidor.use(http.post(URL_API, () => HttpResponse.json({ ok: true, estado: 'raro', fecha: FECHA_RESPUESTA })))
    expect(await codigoDeError(cliente.enviarRespuesta(CODIGO, DATOS))).toBe('error_servidor')
  })
})
