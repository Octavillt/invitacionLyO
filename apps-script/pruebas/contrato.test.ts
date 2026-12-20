// @vitest-environment node
/**
 * Contrato de punta a punta: el cliente real del sitio (src/lib/api.ts) contra el
 * código real de Apps Script, con fetch conectado a doGet/doPost del entorno falso.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { crearClienteApi, ErrorDeApi, type DatosRespuesta } from '../../src/lib/api'
import { AHORA, crearEntorno, type Entorno } from './entorno'

const URL_API = 'https://script.google.com/macros/s/prueba/exec'

function conectar(entorno: Entorno) {
  vi.stubGlobal('fetch', async (entrada: string, opciones: RequestInit = {}) => {
    const url = new URL(entrada)
    const { cuerpo } =
      (opciones.method ?? 'GET') === 'GET'
        ? entorno.get(Object.fromEntries(url.searchParams))
        : entorno.post(String(opciones.body))
    return new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json' } })
  })
  return crearClienteApi(URL_API)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const SI: DatosRespuesta = {
  asistira: true,
  asistentes: 2,
  nombres: ['Ana Pérez', 'Luis Pérez'],
  restricciones: 'Sin gluten',
  mensaje: '¡Felicidades!',
}

describe('sitio ↔ Apps Script', () => {
  it('el sitio lee la invitación, confirma y vuelve a leerla con la respuesta', async () => {
    const entorno = crearEntorno()
    const cliente = conectar(entorno)

    expect(await cliente.obtenerInvitacion('K7M2QX9A')).toEqual({
      codigo: 'K7M2QX9A',
      nombre: 'Familia Pérez López',
      pases: 4,
      estado: 'pendiente',
      respuesta: null,
      abierta: true,
    })
    expect(await cliente.enviarRespuesta('K7M2QX9A', SI)).toEqual({ estado: 'confirmado', fecha: AHORA })
    expect(await cliente.obtenerInvitacion('K7M2QX9A')).toMatchObject({
      estado: 'confirmado',
      respuesta: { ...SI, fecha: AHORA },
    })
    expect(entorno.correos).toHaveLength(2)
  })

  it('las respuestas ya guardadas en la hoja pasan la validación del sitio', async () => {
    const cliente = conectar(crearEntorno())
    expect(await cliente.obtenerInvitacion('JUANYANA')).toMatchObject({ estado: 'confirmado' })
    expect(await cliente.obtenerInvitacion('HSKD7W3E')).toMatchObject({ estado: 'no_asiste' })
  })

  it.each<[string, () => Promise<unknown>, string]>([
    ['código que no existe', () => conectar(crearEntorno()).obtenerInvitacion('ZZZZZZZZ'), 'codigo_invalido'],
    [
      'más personas que pases',
      () => conectar(crearEntorno()).enviarRespuesta('TLUPE234', SI),
      'excede_pases',
    ],
    [
      'fuera de plazo',
      () => conectar(crearEntorno({ ahora: '2027-01-20T09:00:00-06:00' })).enviarRespuesta('K7M2QX9A', SI),
      'fuera_de_plazo',
    ],
  ])('%s llega al sitio como %s', async (_caso, accion, codigo) => {
    const error = await accion().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ErrorDeApi)
    expect((error as ErrorDeApi).codigo).toBe(codigo)
  })
})
