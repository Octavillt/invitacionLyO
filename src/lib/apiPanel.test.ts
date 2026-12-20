import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { URL_API } from '../test/apiFalsa'
import { panelDePrueba, PIN } from '../test/panelFalso'
import { ErrorDeApi } from './api'
import { clientePanel, crearClientePanel, type DatosPanel } from './apiPanel'

const recibidos: { contentType: string | null; cuerpo: unknown }[] = []
let respuesta: () => Response = () => HttpResponse.json({ ok: true, panel: panelDePrueba() })

const servidor = setupServer(
  http.post(URL_API, async ({ request }) => {
    recibidos.push({ contentType: request.headers.get('content-type'), cuerpo: JSON.parse(await request.text()) })
    return respuesta()
  }),
)
beforeAll(() => servidor.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  servidor.resetHandlers()
  recibidos.length = 0
  respuesta = () => HttpResponse.json({ ok: true, panel: panelDePrueba() })
})
afterAll(() => servidor.close())

const cliente = crearClientePanel(URL_API)

/** El ErrorDeApi con el que falla la promesa. */
async function errorDe(promesa: Promise<unknown>): Promise<ErrorDeApi> {
  try {
    await promesa
  } catch (error) {
    if (error instanceof ErrorDeApi) return error
    throw new Error(`otro error: ${String(error)}`)
  }
  throw new Error('la promesa no falló')
}

describe('cliente del panel privado', () => {
  it('sin VITE_API_URL no hay cliente del panel', () => {
    expect(clientePanel).toBeNull()
  })

  it('pide el panel con POST text/plain { accion: "panel", pin } y devuelve los datos', async () => {
    await expect(cliente.obtenerPanel(PIN)).resolves.toEqual(panelDePrueba())
    expect(recibidos).toEqual([{ contentType: 'text/plain;charset=utf-8', cuerpo: { accion: 'panel', pin: PIN } }])
  })

  it('acepta un panel sin invitaciones', async () => {
    respuesta = () => HttpResponse.json({ ok: true, panel: panelDePrueba({ invitados: [], omitidas: [7] }) })
    await expect(cliente.obtenerPanel(PIN)).resolves.toEqual(panelDePrueba({ invitados: [], omitidas: [7] }))
  })

  it('PIN incorrecto → ErrorDeApi pin_incorrecto con los intentos restantes', async () => {
    respuesta = () => HttpResponse.json({ ok: false, error: 'pin_incorrecto', intentosRestantes: 2 })
    const error = await errorDe(cliente.obtenerPanel('000000'))
    expect(error.codigo).toBe('pin_incorrecto')
    expect(error.intentosRestantes).toBe(2)
  })

  it('si el servidor no dice cuántos intentos quedan, intentosRestantes es null', async () => {
    respuesta = () => HttpResponse.json({ ok: false, error: 'pin_incorrecto' })
    expect((await errorDe(cliente.obtenerPanel('000000'))).intentosRestantes).toBeNull()
    respuesta = () => HttpResponse.json({ ok: false, error: 'pin_incorrecto', intentosRestantes: 'muchos' })
    expect((await errorDe(cliente.obtenerPanel('000000'))).intentosRestantes).toBeNull()
  })

  it.each(['bloqueado', 'panel_no_configurado', 'error_servidor'] as const)('error %s del servidor', async (codigo) => {
    respuesta = () => HttpResponse.json({ ok: false, error: codigo })
    const error = await errorDe(cliente.obtenerPanel(PIN))
    expect(error.codigo).toBe(codigo)
    expect(error.intentosRestantes).toBeNull()
  })

  it('sin red → sin_conexion; HTTP 500 o JSON roto → error_servidor', async () => {
    respuesta = () => HttpResponse.error() as unknown as Response
    expect((await errorDe(cliente.obtenerPanel(PIN))).codigo).toBe('sin_conexion')
    respuesta = () => HttpResponse.json({ ok: true, panel: panelDePrueba() }, { status: 500 })
    expect((await errorDe(cliente.obtenerPanel(PIN))).codigo).toBe('error_servidor')
    respuesta = () => new HttpResponse('<html>no es JSON</html>', { headers: { 'Content-Type': 'text/html' } })
    expect((await errorDe(cliente.obtenerPanel(PIN))).codigo).toBe('error_servidor')
  })

  const invitado = panelDePrueba().invitados[2]
  const malos: [string, unknown][] = [
    ['sin panel', undefined],
    ['panel no es objeto', 'hola'],
    ['sin invitados', { ...panelDePrueba(), invitados: undefined }],
    ['generado no es texto', { ...panelDePrueba(), generado: 5 }],
    ['abierta no es booleano', { ...panelDePrueba(), abierta: 'sí' }],
    ['omitidas con texto', { ...panelDePrueba(), omitidas: ['6'] }],
    ['estado desconocido', { ...panelDePrueba(), invitados: [{ ...invitado, estado: 'quizá' }] }],
    ['pases 0', { ...panelDePrueba(), invitados: [{ ...invitado, pases: 0 }] }],
    ['asistentes negativos', { ...panelDePrueba(), invitados: [{ ...invitado, asistentes: -1 }] }],
    ['nombres no es lista', { ...panelDePrueba(), invitados: [{ ...invitado, nombres: 'Juan' }] }],
    ['enviada no es booleano', { ...panelDePrueba(), invitados: [{ ...invitado, enviada: 'Sí' }] }],
    ['nombre vacío', { ...panelDePrueba(), invitados: [{ ...invitado, nombre: '  ' }] }],
    ['falta el link', { ...panelDePrueba(), invitados: [{ ...invitado, link: undefined }] }],
    ['teléfono no es texto', { ...panelDePrueba(), invitados: [{ ...invitado, telefono: 5512345678 }] }],
  ]

  it.each(malos)('datos con otra forma (%s) → error_servidor', async (_caso, panel) => {
    respuesta = () => HttpResponse.json({ ok: true, panel } as Record<string, unknown>)
    expect((await errorDe(cliente.obtenerPanel(PIN))).codigo).toBe('error_servidor')
  })

  it('el tipo DatosPanel coincide con lo que entrega el servidor', () => {
    const datos: DatosPanel = panelDePrueba()
    expect(Object.keys(datos).sort()).toEqual(['abierta', 'generado', 'invitados', 'omitidas'])
    expect(Object.keys(datos.invitados[0]).sort()).toEqual(
      [
        'asistentes',
        'codigo',
        'correo',
        'enviada',
        'estado',
        'fecha',
        'grupo',
        'link',
        'mensaje',
        'nombre',
        'nombres',
        'notas',
        'pases',
        'restricciones',
        'telefono',
      ].sort(),
    )
  })
})

describe('ErrorDeApi', () => {
  it('los errores de la invitación no traen intentos restantes', () => {
    expect(new ErrorDeApi('codigo_invalido').intentosRestantes).toBeNull()
    expect(new ErrorDeApi('pin_incorrecto', 3).intentosRestantes).toBe(3)
  })
})
