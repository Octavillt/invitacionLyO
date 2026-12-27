// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mensajeRecordatorio } from '../../src/panel/resumen'
import {
  AHORA,
  COL,
  crearEntorno,
  datosDe,
  ENCABEZADOS_ENVIOS,
  PROPIEDADES_COMPLETAS,
  type Celda,
  type Entorno,
  type FilaInvitado,
  type OpcionesEntorno,
} from './entorno'

const OCTAVIO = 'claveDeOctavio'
const LESLIE = 'claveDeLeslie'
const PROPIEDADES = { ...PROPIEDADES_COMPLETAS, APIKEY_OCTAVIO: OCTAVIO, APIKEY_LESLIE: LESLIE }
const { APIKEY_LESLIE: _sinUsar, ...SIN_LESLIE } = PROPIEDADES

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Invitación número `n` (0 a 23), lista para enviarse. */
function invitacion(n: number, extra: Partial<FilaInvitado> = {}): FilaInvitado {
  const codigo = `ENV${LETRAS[n]}2345`
  return {
    nombre: `Familia ${LETRAS[n]}`,
    pases: 2,
    telefono: `55000000${String(n).padStart(2, '0')}`,
    grupo: 'Familia de Octavio',
    codigo,
    link: `https://invitacionlyo.online/?i=${codigo}`,
    estado: 'Pendiente',
    ...extra,
  }
}

const varias = (cuantas: number, extra: Partial<FilaInvitado> = {}) =>
  Array.from({ length: cuantas }, (_, n) => invitacion(n, extra))

const crear = (invitados: FilaInvitado[], opciones: OpcionesEntorno = {}) =>
  crearEntorno({ invitados, propiedades: PROPIEDADES, ...opciones })

const enviadas = (entorno: Entorno) => {
  const hoja = entorno.hoja('Invitados')
  return Array.from({ length: hoja.getLastRow() - 1 }, (_, indice) => hoja.leer(indice + 2, COL.enviada))
}

/** Filas de la hoja "Envíos" sin el encabezado. */
const registro = (entorno: Entorno) => {
  const hoja = entorno.hoja('Envíos')
  return Array.from({ length: hoja.getLastRow() - 1 }, (_, indice) => hoja.fila(indice + 2))
}

const telefonos = (entorno: Entorno) => entorno.peticiones.map((peticion) => datosDe(peticion).recipient)

const RECHAZO = { codigo: 201, texto: '{"status":"error","comment":"Phone not connected"}' }

describe('enviarInvitaciones', () => {
  it.each([
    ['Familia de Leslie', LESLIE],
    ['Amigos de Leslie', LESLIE],
    ['Trabajo Leslie', LESLIE],
    ['Familia de Octavio', OCTAVIO],
    ['Amigos de Octavio', OCTAVIO],
    ['Trabajo Octavio', OCTAVIO],
    ['Amigos en común', OCTAVIO],
    ['Otro', OCTAVIO],
    ['', OCTAVIO],
  ])('el grupo "%s" se manda desde el número que le toca', (grupo, clave) => {
    const entorno = crear([invitacion(0, { grupo })])
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(1)
    expect(datosDe(entorno.peticiones[0]).apikey).toBe(clave)
  })

  it('manda a cada teléfono el mensaje con su nombre y su link', () => {
    const entorno = crear([
      invitacion(0, { telefono: '55 1234 5678' }),
      invitacion(1, { nombre: 'Tía Lupe', pases: 1, telefono: '+52 55 8765 4321' }),
    ])
    entorno.llamar('enviarInvitaciones')
    expect(telefonos(entorno)).toEqual(['+5215512345678', '+5215587654321'])
    const [familia, tia] = entorno.peticiones.map((peticion) => String(datosDe(peticion).text))
    expect(familia).toContain('¡Hola, Familia A!')
    expect(familia).toContain('nos acompañen')
    expect(familia).toContain('https://invitacionlyo.online/?i=ENVA2345')
    expect(tia).toContain('¡Hola, Tía Lupe!')
    expect(tia).toContain('nos acompañes')
  })

  it('marca "Invitación enviada" y lo anota en "Envíos", sin escribir la clave', () => {
    const entorno = crear([invitacion(0), invitacion(1, { grupo: 'Amigos de Leslie' })])
    entorno.llamar('enviarInvitaciones')
    expect(enviadas(entorno)).toEqual(['Sí', 'Sí'])
    expect(entorno.hoja('Envíos').fila(1)).toEqual(ENCABEZADOS_ENVIOS)
    expect(registro(entorno).map((fila) => fila.slice(1))).toEqual([
      ['Invitación', 'ENVA2345', 'Familia A', 'Octavio', 'Enviado', ''],
      ['Invitación', 'ENVB2345', 'Familia B', 'Leslie', 'Enviado', ''],
    ])
    expect((registro(entorno)[0][0] as Date).getTime()).toBe(new Date(AHORA).getTime())
    for (const hoja of entorno.libro.hojas.values()) {
      expect(JSON.stringify(hoja.celdas)).not.toMatch(/claveDe/)
    }
    expect(entorno.alertas).toEqual([expect.stringContaining('Se enviaron 2 de 2 invitaciones')])
  })

  it('no la manda a quien ya la tiene, ya respondió o no tiene nombre', () => {
    const entorno = crear([
      invitacion(0, { enviada: 'Sí' }),
      invitacion(1, { estado: 'Confirmado', asistentes: 2 }),
      invitacion(2, { estado: 'No asiste' }),
      invitacion(3, { nombre: '' }),
      invitacion(4, { enviada: 'No' }),
    ])
    entorno.llamar('enviarInvitaciones')
    expect(telefonos(entorno)).toEqual(['+5215500000004'])
  })

  it.each(['Sí', 'sí', 'si', 'SI', 'SÍ'])('"%s" en "Invitación enviada" cuenta como enviada, igual que en el panel', (enviada) => {
    const entorno = crear([invitacion(0, { enviada })])
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(0)
    entorno.llamar('enviarRecordatorios')
    expect(entorno.peticiones).toHaveLength(1)
  })

  it('antes de enviar enseña a quiénes les llega y desde qué número', () => {
    const entorno = crear([invitacion(0), invitacion(1, { grupo: 'Trabajo Leslie' }), invitacion(2)])
    entorno.llamar('enviarInvitaciones')
    expect(entorno.preguntas).toHaveLength(1)
    expect(entorno.preguntas[0]).toContain('3 invitaciones')
    expect(entorno.preguntas[0]).toContain('Desde el WhatsApp de Octavio (2): Familia A, Familia C')
    expect(entorno.preguntas[0]).toContain('Desde el WhatsApp de Leslie (1): Familia B')
  })

  it.each(['NO', 'CLOSE'] as const)('si no se confirma (%s) no envía nada', (respuesta) => {
    const entorno = crear(varias(2))
    entorno.control.respuestaDialogo = respuesta
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(0)
    expect(enviadas(entorno)).toEqual(['', ''])
    expect(entorno.candadoDocumento.retenido).toBe(false)
  })

  it('manda 10 por tanda y la siguiente vez continúa con los que faltan', () => {
    const entorno = crear(varias(13))
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(10)
    expect(entorno.preguntas[0]).toContain('Quedan 3 para la siguiente tanda')
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(13)
    expect(new Set(telefonos(entorno)).size).toBe(13)
    expect(entorno.preguntas[1]).not.toContain('siguiente tanda')
  })

  it('espera de 20 a 30 segundos entre un mensaje y otro', () => {
    const entorno = crear(varias(4))
    entorno.llamar('enviarInvitaciones')
    expect(entorno.pausas.map((pausa) => pausa.trasPeticiones)).toEqual([1, 2, 3])
    for (const { milisegundos } of entorno.pausas) {
      expect(milisegundos).toBeGreaterThanOrEqual(20_000)
      expect(milisegundos).toBeLessThanOrEqual(30_000)
    }
  })

  it('si una falla no la marca, dice por qué y sigue con las demás', () => {
    const entorno = crear(varias(3))
    entorno.control.respuestaHttp = (peticion) =>
      datosDe(peticion).recipient === '+5215500000001' ? RECHAZO : { codigo: 200, texto: '{"status":"success"}' }
    entorno.llamar('enviarInvitaciones')
    expect(enviadas(entorno)).toEqual(['Sí', '', 'Sí'])
    expect(registro(entorno)[1].slice(1)).toEqual([
      'Invitación',
      'ENVB2345',
      'Familia B',
      'Octavio',
      'Falló',
      'TextMeBot: Phone not connected',
    ])
    expect(entorno.alertas[0]).toContain('Se enviaron 2 de 3 invitaciones')
    expect(entorno.alertas[0]).toContain('Familia B: TextMeBot: Phone not connected')

    // Al repetir, solo se intenta la que falló.
    entorno.control.respuestaHttp = () => ({ codigo: 200, texto: '{"status":"success"}' })
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(4)
    expect(enviadas(entorno)).toEqual(['Sí', 'Sí', 'Sí'])
  })

  it('sin la clave de Leslie no manda sus invitados desde el número de Octavio', () => {
    const entorno = crear([invitacion(0, { grupo: 'Familia de Leslie' }), invitacion(1)], { propiedades: SIN_LESLIE })
    entorno.llamar('enviarInvitaciones')
    expect(telefonos(entorno)).toEqual(['+5215500000001'])
    expect(entorno.preguntas[0]).toContain('Familia A: falta APIKEY_LESLIE')
    expect(enviadas(entorno)).toEqual(['', 'Sí'])
  })

  it.each<[string, Partial<FilaInvitado>, string]>([
    ['sigue en el grupo "Trabajo"', { grupo: 'Trabajo' }, '"Trabajo Leslie" o "Trabajo Octavio"'],
    ['no tiene un teléfono válido', { telefono: '123' }, 'teléfono'],
    ['no tiene código', { codigo: '', link: '' }, 'Generar códigos y links'],
    ['no tiene pases válidos', { pases: '' }, 'pases'],
  ])('no la manda si la invitación %s, y dice qué corregir', (_caso, extra, motivo) => {
    const entorno = crear([invitacion(0, extra)])
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(0)
    expect(entorno.preguntas).toHaveLength(0)
    expect(entorno.alertas).toHaveLength(1)
    expect(entorno.alertas[0]).toContain('No hay invitaciones por enviar')
    expect(entorno.alertas[0]).toContain('Familia A: ')
    expect(entorno.alertas[0]).toContain(motivo)
  })

  it('pasada la fecha límite no envía nada', () => {
    const entorno = crear(varias(1), { ahora: '2027-01-20T00:00:00-06:00' })
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(0)
    expect(entorno.preguntas).toHaveLength(0)
    expect(entorno.alertas[0]).toContain('plazo')
  })

  it('no permite dos tandas a la vez', () => {
    const entorno = crear(varias(1))
    entorno.candadoDocumento.disponible = false
    entorno.llamar('enviarInvitaciones')
    expect(entorno.peticiones).toHaveLength(0)
    expect(entorno.alertas[0]).toContain('en curso')
  })

  it('mientras envía no frena las respuestas de los invitados, y al final suelta su candado', () => {
    const entorno = crear(varias(2))
    entorno.control.alPausar = () => expect(entorno.candadoDocumento.retenido).toBe(true)
    entorno.llamar('enviarInvitaciones')
    expect(entorno.pausas).toHaveLength(1)
    expect(entorno.candado.adquisiciones).toBe(0)
    expect(entorno.candadoDocumento.retenido).toBe(false)
  })

  it('se detiene antes del límite de 6 minutos de Google y avisa cuántas faltan', () => {
    const entorno = crear(varias(8))
    entorno.control.alPausar = () => {
      entorno.control.ahora = new Date(Date.parse(entorno.control.ahora) + 100_000).toISOString()
    }
    entorno.llamar('enviarInvitaciones')
    // 0, 100, 200 y 300 s: con más de 270 s ya no empieza otra.
    expect(entorno.peticiones).toHaveLength(4)
    expect(enviadas(entorno).filter((valor) => valor === 'Sí')).toHaveLength(4)
    expect(entorno.alertas[0]).toContain('Se enviaron 4 de 8 invitaciones')
    expect(entorno.alertas[0]).toContain('Vuelve a elegir')
  })

  it('si alguien responde a media tanda ya no se le envía', () => {
    const entorno = crear(varias(2))
    entorno.control.alPausar = () => entorno.hoja('Invitados').escribir(3, COL.estado, 'Confirmado')
    entorno.llamar('enviarInvitaciones')
    expect(telefonos(entorno)).toEqual(['+5215500000000'])
    expect(enviadas(entorno)).toEqual(['Sí', ''])
  })

  it('si reordenan la hoja a media tanda marca la fila correcta', () => {
    const entorno = crear(varias(3))
    let ordenada = false
    entorno.control.alPausar = () => {
      if (ordenada) return
      ordenada = true
      const { celdas } = entorno.hoja('Invitados')
      celdas.push(...celdas.splice(1).reverse())
    }
    entorno.llamar('enviarInvitaciones')
    expect(telefonos(entorno)).toEqual(['+5215500000000', '+5215500000001', '+5215500000002'])
    expect(enviadas(entorno)).toEqual(['Sí', 'Sí', 'Sí'])
    expect(entorno.peticiones).toHaveLength(3)
  })
})

describe('enviarRecordatorios', () => {
  const envio = (dia: string, codigo: string, tipo = 'Invitación', estado = 'Enviado'): Celda[] => [
    new Date(`${dia}T10:00:00-06:00`),
    tipo,
    codigo,
    'Familia',
    'Octavio',
    estado,
    '',
  ]

  it('solo a quien ya tiene la invitación y no ha respondido, desde el número que le toca', () => {
    const entorno = crear([
      invitacion(0, { enviada: 'Sí' }),
      invitacion(1),
      invitacion(2, { enviada: 'Sí', estado: 'Confirmado', asistentes: 2 }),
      invitacion(3, { enviada: 'Sí', grupo: 'Amigos de Leslie', pases: 1 }),
    ])
    entorno.llamar('enviarRecordatorios')
    expect(entorno.preguntas[0]).toContain('2 recordatorios')
    expect(entorno.peticiones.map(datosDe).map(({ recipient, apikey }) => [recipient, apikey])).toEqual([
      ['+5215500000000', OCTAVIO],
      ['+5215500000003', LESLIE],
    ])
    expect(registro(entorno).map((fila) => [fila[1], fila[2], fila[5]])).toEqual([
      ['Recordatorio', 'ENVA2345', 'Enviado'],
      ['Recordatorio', 'ENVD2345', 'Enviado'],
    ])
    expect(enviadas(entorno)).toEqual(['Sí', '', 'Sí', 'Sí'])
    expect(entorno.alertas[0]).toContain('Se enviaron 2 de 2 recordatorios')
  })

  it('usa el mismo texto que el botón "Recordar por WhatsApp" del panel', () => {
    const invitados = [invitacion(0, { enviada: 'Sí' }), invitacion(1, { enviada: 'Sí', pases: 1 })]
    const entorno = crear(invitados)
    entorno.llamar('enviarRecordatorios')
    expect(entorno.peticiones.map((peticion) => datosDe(peticion).text)).toEqual(
      invitados.map(({ nombre, pases, link }) => mensajeRecordatorio({ nombre, pases: Number(pases), link: String(link) })),
    )
  })

  it('espera 5 días desde el último mensaje a esa invitación', () => {
    // Hoy es 20 de diciembre a las 10:00.
    const entorno = crear(varias(4, { enviada: 'Sí' }), {
      envios: [
        envio('2026-12-18', 'ENVA2345'),
        envio('2026-12-10', 'ENVB2345'),
        envio('2026-12-10', 'ENVC2345'),
        envio('2026-12-19', 'ENVC2345', 'Recordatorio'),
        envio('2026-12-19', 'ENVD2345', 'Recordatorio', 'Falló'),
      ],
    })
    entorno.llamar('enviarRecordatorios')
    expect(telefonos(entorno)).toEqual(['+5215500000001', '+5215500000003'])

    entorno.llamar('enviarRecordatorios')
    expect(entorno.peticiones).toHaveLength(2)
    expect(entorno.alertas[1]).toContain('No hay recordatorios por enviar')
    expect(entorno.alertas[1]).toContain('5 días')
  })
})
