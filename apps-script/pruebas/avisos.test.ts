// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { AHORA, crearEntorno, datosDe, ENCABEZADOS_AVISOS, PROPIEDADES_COMPLETAS, URL_HOJA, type Celda } from './entorno'

const SI = {
  accion: 'rsvp',
  codigo: 'K7M2QX9A',
  asistira: true,
  asistentes: 2,
  nombres: ['Ana Pérez', 'Luis Pérez'],
  restricciones: 'Sin gluten',
  mensaje: '¡Felicidades!',
}

const NO = { ...SI, asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje: '' }

const URL_TEXTMEBOT = 'https://api.textmebot.com/send.php'

/** Plan de TextMeBot con varios destinatarios: los dos teléfonos usan la misma clave. */
const MISMA_CLAVE = { ...PROPIEDADES_COMPLETAS, WHATSAPP_NOVIOS: '+5215511111111:claveUnica1, +5215522222222:claveUnica1' }

/** Filas de la hoja "Avisos" sin el encabezado. */
function avisos(entorno: ReturnType<typeof crearEntorno>) {
  const hoja = entorno.hoja('Avisos')
  return Array.from({ length: hoja.getLastRow() - 1 }, (_, indice) => hoja.fila(indice + 2))
}

describe('avisos a los novios al recibir una respuesta', () => {
  it('manda un correo a cada novio con el resumen de la respuesta', () => {
    const entorno = crearEntorno()
    entorno.post(SI)

    expect(entorno.correos.map((correo) => correo.to)).toEqual(['leslie@correo.invalid', 'octavio@correo.invalid'])
    for (const correo of entorno.correos) {
      expect(correo.subject).toBe('Confirmación: Familia Pérez López — asistirán 2 de 4')
      expect(correo.body).toContain('Familia Pérez López')
      expect(correo.body).toContain('Ana Pérez, Luis Pérez')
      expect(correo.body).toContain('Sin gluten')
      expect(correo.body).toContain('¡Felicidades!')
      // Totales: Juan y Ana (3) + esta respuesta (2); Tía Lupe sigue sin responder.
      expect(correo.body).toContain('5 personas confirmadas')
      expect(correo.body).toContain('1 invitación sin responder')
      expect(correo.body).toContain(URL_HOJA)
    }
  })

  it('manda un WhatsApp a cada novio por TextMeBot, con su propia clave', () => {
    const entorno = crearEntorno()
    entorno.post(SI)

    expect(entorno.peticiones).toHaveLength(2)
    const [primera, segunda] = entorno.peticiones.map(datosDe)
    expect(primera).toMatchObject({ recipient: '+5215511111111', apikey: '9081726', json: 'yes' })
    expect(segunda).toMatchObject({ recipient: '+5215522222222', apikey: '3645207', json: 'yes' })
    for (const { text } of [primera, segunda]) {
      expect(text).toContain('Familia Pérez López — asistirán 2 de 4')
      expect(text).toContain('Ana Pérez, Luis Pérez')
      expect(text).toContain('5 personas confirmadas')
    }
  })

  it('manda los datos en el cuerpo (POST): ni la clave ni el teléfono van en la dirección', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    for (const peticion of entorno.peticiones) {
      expect(peticion.url).toBe(URL_TEXTMEBOT)
      expect(peticion.opciones).toMatchObject({ method: 'post', muteHttpExceptions: true })
    }
  })

  it('con la misma clave para los dos, espera 5 segundos entre un mensaje y otro', () => {
    const entorno = crearEntorno({ propiedades: MISMA_CLAVE })
    entorno.post(SI)
    expect(entorno.peticiones.map((peticion) => datosDe(peticion).recipient)).toEqual(['+5215511111111', '+5215522222222'])
    expect(entorno.pausas).toEqual([{ milisegundos: 5000, trasPeticiones: 1 }])
  })

  it('con claves distintas no hace esperar al invitado', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    expect(entorno.pausas).toEqual([])
  })

  it('con 1 persona usa el singular', () => {
    const entorno = crearEntorno()
    entorno.post({ ...SI, codigo: 'TLUPE234', asistentes: 1, nombres: ['Guadalupe Ruiz'] })
    expect(entorno.correos[0].subject).toBe('Confirmación: Tía Lupe — asistirá 1 de 1')
  })

  it('si no asisten, el asunto lo dice', () => {
    const entorno = crearEntorno()
    entorno.post(NO)
    expect(entorno.correos[0].subject).toBe('Confirmación: Familia Pérez López — no podrá asistir')
    expect(datosDe(entorno.peticiones[0]).text).toContain('Familia Pérez López — no podrá asistir')
  })

  it('un cambio de respuesta se avisa como cambio e incluye la respuesta anterior', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    entorno.post(NO)
    const cambio = entorno.correos.slice(2)
    expect(cambio).toHaveLength(2)
    expect(cambio[0].subject).toBe('Cambio de respuesta: Familia Pérez López — no podrá asistir')
    expect(cambio[0].body).toContain('Respuesta anterior')
    expect(datosDe(entorno.peticiones[2]).text).toContain('Cambio de respuesta')
  })

  it('anota cada aviso en la hoja "Avisos" (la crea si no existe)', () => {
    const entorno = crearEntorno()
    expect(entorno.libro.getSheetByName('Avisos')).toBeNull()
    entorno.post(SI)

    expect(entorno.hoja('Avisos').fila(1)).toEqual(ENCABEZADOS_AVISOS)
    const filas = avisos(entorno)
    expect(filas.map((fila) => fila.slice(1, 3))).toEqual([
      ['Correo', 'leslie@correo.invalid'],
      ['Correo', 'octavio@correo.invalid'],
      ['WhatsApp', '+5215511111111'],
      ['WhatsApp', '+5215522222222'],
    ])
    for (const [fecha, , , , , estado, intentos, error] of filas) {
      expect((fecha as Date).getTime()).toBe(new Date(AHORA).getTime())
      expect([estado, intentos, error]).toEqual(['Enviado', 1, ''])
    }
    expect(filas[0][3]).toBe('Confirmación: Familia Pérez López — asistirán 2 de 4')
    expect(filas[0][4]).toContain('Ana Pérez, Luis Pérez')
    // La clave de TextMeBot nunca se escribe en la hoja.
    expect(JSON.stringify(entorno.hoja('Avisos').celdas)).not.toContain('9081726')
    expect(JSON.stringify(entorno.hoja('Avisos').celdas)).not.toContain('3645207')
    expect(entorno.hoja('Avisos').formulas.size).toBe(0)
  })

  it('si un correo falla, la respuesta se guarda igual y el aviso queda pendiente', () => {
    const entorno = crearEntorno()
    entorno.control.fallaCorreo = (para) => (para.startsWith('octavio') ? 'Invalid email: octavio@correo.invalid' : null)
    expect(entorno.post(SI).cuerpo).toMatchObject({ ok: true, estado: 'confirmado' })

    const filas = avisos(entorno)
    expect(filas[0].slice(5)).toEqual(['Enviado', 1, ''])
    expect(filas[1].slice(5, 7)).toEqual(['Pendiente', 1])
    expect(filas[1][7]).toContain('Invalid email')
    expect(entorno.peticiones).toHaveLength(2)
  })

  it.each<[string, { codigo: number; texto: string } | Error, string]>([
    // TextMeBot contesta sus errores con HTTP 201: hay que leer el JSON (respuestas reales, 2026-12-26).
    ['TextMeBot rechaza la clave', { codigo: 201, texto: '{"status":"error","comment":"Invalid APIkey"}' }, 'TextMeBot: Invalid APIkey'],
    ['error sin explicación', { codigo: 201, texto: '{"status":"error"}' }, 'TextMeBot: {"status":"error"}'],
    ['error en HTML', { codigo: 201, texto: '<u><p style="color:Tomato;">ERROR</u>: Invalid Premium APIkey</p>' }, 'TextMeBot: ERROR: Invalid Premium APIkey'],
    ['TextMeBot responde 500', { codigo: 500, texto: 'Internal Server Error' }, 'HTTP 500: Internal Server Error'],
    ['no hay conexión', new Error('DNS error: api.textmebot.com'), 'DNS error'],
  ])('si el WhatsApp falla (%s) el aviso queda pendiente', (_caso, respuesta, error) => {
    const entorno = crearEntorno()
    entorno.control.respuestaHttp = () => respuesta
    expect(entorno.post(SI).cuerpo).toMatchObject({ ok: true })

    const whatsapp = avisos(entorno).filter((fila) => fila[1] === 'WhatsApp')
    expect(whatsapp).toHaveLength(2)
    for (const fila of whatsapp) {
      expect(fila.slice(5, 7)).toEqual(['Pendiente', 1])
      expect(fila[7]).toContain(error)
    }
  })

  it.each<[string, { codigo: number; texto: string }]>([
    ['JSON', { codigo: 200, texto: '{"status":"success","comment":"No errors"}' }],
    ['texto', { codigo: 200, texto: 'Message sent' }],
  ])('una respuesta correcta en %s cuenta como enviado', (_caso, respuesta) => {
    const entorno = crearEntorno()
    entorno.control.respuestaHttp = () => respuesta
    entorno.post(SI)
    const whatsapp = avisos(entorno).filter((fila) => fila[1] === 'WhatsApp')
    expect(whatsapp.map((fila) => fila.slice(5))).toEqual([['Enviado', 1, ''], ['Enviado', 1, '']])
  })

  it('si se acabó la cuota diaria de correo no lo intenta y lo deja pendiente', () => {
    const entorno = crearEntorno()
    entorno.control.cuotaCorreo = 0
    expect(entorno.post(SI).cuerpo).toMatchObject({ ok: true })
    expect(entorno.correos).toHaveLength(0)
    const correos = avisos(entorno).filter((fila) => fila[1] === 'Correo')
    expect(correos).toHaveLength(2)
    for (const fila of correos) {
      expect(fila.slice(5, 7)).toEqual(['Pendiente', 0])
      expect(fila[7]).toContain('Cuota')
    }
  })

  it('sin correos ni WhatsApp configurados, la respuesta se guarda sin avisar', () => {
    const entorno = crearEntorno({ propiedades: { URL_SITIO: 'https://invitacionlyo.online/' } })
    expect(entorno.post(SI).cuerpo).toMatchObject({ ok: true })
    expect(entorno.correos).toHaveLength(0)
    expect(entorno.peticiones).toHaveLength(0)
  })

  it('tolera espacios y una sola persona en la configuración', () => {
    const entorno = crearEntorno({
      propiedades: { CORREOS_NOVIOS: '  leslie@correo.invalid  ', WHATSAPP_NOVIOS: ' +5215511111111 : 9081726 ' },
    })
    entorno.post(SI)
    expect(entorno.correos.map((correo) => correo.to)).toEqual(['leslie@correo.invalid'])
    expect(datosDe(entorno.peticiones[0])).toMatchObject({ recipient: '+5215511111111', apikey: '9081726' })
  })
})

describe('reintentarAvisos (cada 15 minutos)', () => {
  const pendiente = (canal: string, destino: string, intentos: number): Celda[] => [
    new Date('2026-12-20T09:00:00-06:00'),
    canal,
    destino,
    canal === 'Correo' ? 'Confirmación: Familia Pérez López — asistirán 2 de 4' : '',
    'Confirmación: Familia Pérez López — asistirán 2 de 4',
    'Pendiente',
    intentos,
    'error anterior',
  ]

  it('vuelve a mandar los pendientes y los marca como enviados', () => {
    const entorno = crearEntorno({
      avisos: [pendiente('Correo', 'octavio@correo.invalid', 1), pendiente('WhatsApp', '+5215522222222', 2)],
    })
    entorno.llamar('reintentarAvisos')

    expect(entorno.correos).toEqual([
      expect.objectContaining({
        to: 'octavio@correo.invalid',
        subject: 'Confirmación: Familia Pérez López — asistirán 2 de 4',
        body: 'Confirmación: Familia Pérez López — asistirán 2 de 4',
      }),
    ])
    expect(entorno.peticiones).toHaveLength(1)
    expect(datosDe(entorno.peticiones[0])).toMatchObject({ recipient: '+5215522222222', apikey: '3645207' })
    expect(avisos(entorno).map((fila) => fila.slice(5))).toEqual([
      ['Enviado', 2, ''],
      ['Enviado', 3, ''],
    ])
  })

  it('si vuelve a fallar suma el intento y al quinto lo marca como fallido', () => {
    const entorno = crearEntorno({
      avisos: [pendiente('WhatsApp', '+5215511111111', 3), pendiente('WhatsApp', '+5215522222222', 4)],
    })
    entorno.control.respuestaHttp = () => ({ codigo: 500, texto: 'Internal Server Error' })
    entorno.llamar('reintentarAvisos')
    const filas = avisos(entorno)
    expect(filas[0].slice(5, 7)).toEqual(['Pendiente', 4])
    expect(filas[1].slice(5, 7)).toEqual(['Fallido', 5])
    expect(filas[1][7]).toContain('500')
  })

  it('también espera entre los pendientes que usan la misma clave', () => {
    const entorno = crearEntorno({
      propiedades: MISMA_CLAVE,
      avisos: [
        pendiente('WhatsApp', '+5215511111111', 1),
        pendiente('WhatsApp', '+5215522222222', 1),
        pendiente('WhatsApp', '+5215511111111', 1),
      ],
    })
    entorno.llamar('reintentarAvisos')
    expect(entorno.peticiones).toHaveLength(3)
    expect(entorno.pausas).toEqual([
      { milisegundos: 5000, trasPeticiones: 1 },
      { milisegundos: 5000, trasPeticiones: 2 },
    ])
  })

  it('no toca los avisos enviados ni los fallidos', () => {
    const enviado = [...pendiente('Correo', 'leslie@correo.invalid', 1)]
    enviado[5] = 'Enviado'
    const fallido = [...pendiente('Correo', 'octavio@correo.invalid', 5)]
    fallido[5] = 'Fallido'
    const entorno = crearEntorno({ avisos: [enviado, fallido] })
    entorno.llamar('reintentarAvisos')
    expect(entorno.correos).toHaveLength(0)
    expect(avisos(entorno).map((fila) => fila[5])).toEqual(['Enviado', 'Fallido'])
  })

  it('sin cuota de correo espera sin gastar intentos', () => {
    const entorno = crearEntorno({ avisos: [pendiente('Correo', 'octavio@correo.invalid', 0)] })
    entorno.control.cuotaCorreo = 0
    entorno.llamar('reintentarAvisos')
    expect(entorno.correos).toHaveLength(0)
    expect(avisos(entorno)[0].slice(5, 7)).toEqual(['Pendiente', 0])

    entorno.control.cuotaCorreo = 100
    entorno.llamar('reintentarAvisos')
    expect(avisos(entorno)[0].slice(5, 7)).toEqual(['Enviado', 1])
  })

  it('un WhatsApp a un teléfono que ya no está configurado queda fallido', () => {
    const entorno = crearEntorno({ avisos: [pendiente('WhatsApp', '+5215599999999', 1)] })
    entorno.llamar('reintentarAvisos')
    expect(entorno.peticiones).toHaveLength(0)
    expect(avisos(entorno)[0][5]).toBe('Fallido')
  })

  it('sin hoja "Avisos" no hace nada', () => {
    const entorno = crearEntorno()
    expect(() => entorno.llamar('reintentarAvisos')).not.toThrow()
    expect(entorno.correos).toHaveLength(0)
  })
})
