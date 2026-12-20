// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  AHORA,
  CONFIRMADOS,
  crearEntorno,
  FAMILIA,
  NO_ASISTE,
  PROPIEDADES_COMPLETAS,
  TIA,
  type FilaInvitado,
} from './entorno'

const PIN = '482916'
const CON_PIN = { ...PROPIEDADES_COMPLETAS, PIN_PANEL: PIN }
const LINK = 'https://invitacionlyo.online/?i='

/** Filas para el panel: la fila de la hoja es el índice + 2. */
const PARA_PANEL: FilaInvitado[] = [
  {
    ...FAMILIA,
    correo: 'perez@correo.invalid',
    grupo: 'Familia de Leslie',
    enviada: 'Sí',
    notas: 'Llevan carriola',
    link: LINK + 'K7M2QX9A',
  }, // fila 2
  { ...TIA, grupo: 'Familia de Octavio', enviada: 'No', link: LINK + 'TLUPE234' }, // fila 3
  { ...CONFIRMADOS, grupo: 'Amigos', enviada: 'sí', link: LINK + 'JUANYANA' }, // fila 4
  { ...NO_ASISTE, enviada: 'si' }, // fila 5
  { nombre: 'Sin pases', pases: '' }, // fila 6: se omite
  { nombre: '', pases: 2 }, // fila 7: sin nombre, se ignora
  { nombre: 'Primo Beto', pases: 25 }, // fila 8: se omite
  { nombre: 'Sin código', pases: 2 }, // fila 9: todavía sin código ni link
]

const PANEL_ESPERADO = {
  generado: '2026-12-20T10:00:00-06:00',
  abierta: true,
  omitidas: [6, 8],
  invitados: [
    {
      codigo: 'K7M2QX9A',
      nombre: 'Familia Pérez López',
      pases: 4,
      telefono: '5512345678',
      correo: 'perez@correo.invalid',
      grupo: 'Familia de Leslie',
      enviada: true,
      notas: 'Llevan carriola',
      link: LINK + 'K7M2QX9A',
      estado: 'pendiente',
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: '',
      fecha: '',
    },
    {
      codigo: 'TLUPE234',
      nombre: 'Tía Lupe',
      pases: 1,
      telefono: '5587654321',
      correo: '',
      grupo: 'Familia de Octavio',
      enviada: false,
      notas: '',
      link: LINK + 'TLUPE234',
      estado: 'pendiente',
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: '',
      fecha: '',
    },
    {
      codigo: 'JUANYANA',
      nombre: 'Juan y Ana',
      pases: 3,
      telefono: '',
      correo: '',
      grupo: 'Amigos',
      enviada: true,
      notas: '',
      link: LINK + 'JUANYANA',
      estado: 'confirmado',
      asistentes: 3,
      nombres: ['Juan Ruiz', 'Ana Gómez', 'Sofía Ruiz'],
      restricciones: 'Vegetariana',
      mensaje: '¡Felicidades!',
      fecha: '2026-12-18T09:30:00-06:00',
    },
    {
      codigo: 'HSKD7W3E',
      nombre: 'Familia Soto',
      pases: 2,
      telefono: '',
      correo: '',
      grupo: '',
      enviada: true,
      notas: '',
      link: '',
      estado: 'no_asiste',
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: 'Los queremos mucho',
      fecha: '2026-12-19T20:15:00-06:00',
    },
    {
      codigo: '',
      nombre: 'Sin código',
      pases: 2,
      telefono: '',
      correo: '',
      grupo: '',
      enviada: false,
      notas: '',
      link: '',
      estado: 'pendiente',
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: '',
      fecha: '',
    },
  ],
}

function entornoPanel(opciones: Parameters<typeof crearEntorno>[0] = {}) {
  return crearEntorno({ invitados: PARA_PANEL, propiedades: CON_PIN, ...opciones })
}

/** Mueve el reloj del entorno `minutos` (y `segundos`) después de AHORA. */
function adelantar(entorno: ReturnType<typeof crearEntorno>, minutos: number, segundos = 0) {
  entorno.control.ahora = new Date(Date.parse(AHORA) + (minutos * 60 + segundos) * 1000).toISOString()
}

describe('panel privado: acceso con PIN', () => {
  it('con el PIN correcto entrega el panel como JSON', () => {
    const { cuerpo, tipo } = entornoPanel().post({ accion: 'panel', pin: PIN })
    expect(tipo).toBe('application/json')
    expect(cuerpo).toEqual({ ok: true, panel: PANEL_ESPERADO })
  })

  it('acepta espacios alrededor del PIN escrito y del guardado en Propiedades del script', () => {
    const entorno = entornoPanel({ propiedades: { ...PROPIEDADES_COMPLETAS, PIN_PANEL: `  ${PIN} ` } })
    expect(entorno.post({ accion: 'panel', pin: ` ${PIN}  ` }).cuerpo.ok).toBe(true)
  })

  it('sin PIN_PANEL responde panel_no_configurado y no cuenta intentos', () => {
    const entorno = entornoPanel({ propiedades: PROPIEDADES_COMPLETAS })
    for (let intento = 0; intento < 7; intento++) {
      expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo).toEqual({ ok: false, error: 'panel_no_configurado' })
    }
    expect(entorno.cache.size).toBe(0)
  })

  it('un PIN_PANEL de menos de 6 caracteres cuenta como no configurado', () => {
    for (const corto of ['', '   ', '12345', ' 12345 ']) {
      const entorno = entornoPanel({ propiedades: { ...PROPIEDADES_COMPLETAS, PIN_PANEL: corto } })
      expect(entorno.post({ accion: 'panel', pin: corto }).cuerpo).toEqual({ ok: false, error: 'panel_no_configurado' })
    }
  })

  it('PIN incorrecto: responde pin_incorrecto con los intentos que quedan', () => {
    const entorno = entornoPanel()
    for (const restantes of [4, 3, 2, 1]) {
      expect(entorno.post({ accion: 'panel', pin: '000000' }).cuerpo).toEqual({
        ok: false,
        error: 'pin_incorrecto',
        intentosRestantes: restantes,
      })
    }
  })

  it('el quinto intento fallido bloquea, y bloqueado sigue aunque luego llegue el PIN correcto', () => {
    const entorno = entornoPanel()
    for (let intento = 0; intento < 4; intento++) entorno.post({ accion: 'panel', pin: '111111' })
    expect(entorno.post({ accion: 'panel', pin: '111111' }).cuerpo).toEqual({ ok: false, error: 'bloqueado' })
    expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo).toEqual({ ok: false, error: 'bloqueado' })
    expect(entorno.post({ accion: 'panel', pin: '111111' }).cuerpo).toEqual({ ok: false, error: 'bloqueado' })
  })

  it('el bloqueo dura 15 minutos desde el quinto intento fallido', () => {
    const entorno = entornoPanel()
    for (let intento = 0; intento < 5; intento++) entorno.post({ accion: 'panel', pin: '111111' })
    adelantar(entorno, 14, 59)
    expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo).toEqual({ ok: false, error: 'bloqueado' })
    adelantar(entorno, 15)
    expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo.ok).toBe(true)
  })

  it('los intentos fallidos se olvidan a los 15 minutos del último aunque no lleguen a 5', () => {
    const entorno = entornoPanel()
    entorno.post({ accion: 'panel', pin: '111111' })
    entorno.post({ accion: 'panel', pin: '111111' })
    adelantar(entorno, 15)
    expect(entorno.post({ accion: 'panel', pin: '111111' }).cuerpo).toMatchObject({ intentosRestantes: 4 })
  })

  it('entrar con el PIN correcto reinicia la cuenta de intentos fallidos', () => {
    const entorno = entornoPanel()
    for (let intento = 0; intento < 3; intento++) entorno.post({ accion: 'panel', pin: '111111' })
    expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo.ok).toBe(true)
    expect(entorno.post({ accion: 'panel', pin: '111111' }).cuerpo).toMatchObject({ intentosRestantes: 4 })
  })

  it('un PIN que falta o no es texto cuenta como incorrecto', () => {
    const entorno = entornoPanel()
    expect(entorno.post({ accion: 'panel' }).cuerpo).toEqual({ ok: false, error: 'pin_incorrecto', intentosRestantes: 4 })
    expect(entorno.post({ accion: 'panel', pin: Number(PIN) }).cuerpo).toEqual({
      ok: false,
      error: 'pin_incorrecto',
      intentosRestantes: 3,
    })
    expect(entorno.post({ accion: 'panel', pin: null }).cuerpo).toMatchObject({ intentosRestantes: 2 })
  })

  it('el panel no se puede pedir por GET (el PIN nunca va en la URL)', () => {
    const { cuerpo } = entornoPanel().get({ accion: 'panel', pin: PIN })
    expect(cuerpo).toEqual({ ok: false, error: 'datos_invalidos' })
  })

  it('las respuestas de error no traen datos de invitados ni el PIN', () => {
    const entorno = entornoPanel()
    const respuestas = [
      entorno.post({ accion: 'panel', pin: '111111' }).cuerpo,
      entornoPanel({ propiedades: PROPIEDADES_COMPLETAS }).post({ accion: 'panel', pin: PIN }).cuerpo,
    ]
    for (let intento = 0; intento < 4; intento++) respuestas.push(entorno.post({ accion: 'panel', pin: '111111' }).cuerpo)
    for (const cuerpo of respuestas) {
      expect(cuerpo).not.toHaveProperty('panel')
      expect(JSON.stringify(cuerpo)).not.toContain(PIN)
      expect(JSON.stringify(cuerpo)).not.toContain('Pérez')
    }
  })

  it('si la hoja "Invitados" falta responde error_servidor', () => {
    const entorno = entornoPanel()
    entorno.libro.hojas.delete('Invitados')
    expect(entorno.post({ accion: 'panel', pin: PIN }).cuerpo).toEqual({ ok: false, error: 'error_servidor' })
  })
})

describe('panel privado: datos', () => {
  it('lista cada invitación con nombre y pases válidos, en el orden de la hoja', () => {
    const { cuerpo } = entornoPanel().post({ accion: 'panel', pin: PIN })
    const panel = cuerpo.panel as typeof PANEL_ESPERADO
    expect(panel.invitados.map((invitado) => invitado.nombre)).toEqual([
      'Familia Pérez López',
      'Tía Lupe',
      'Juan y Ana',
      'Familia Soto',
      'Sin código',
    ])
  })

  it('reporta en omitidas las filas con nombre pero pases no válidos', () => {
    const { cuerpo } = entornoPanel().post({ accion: 'panel', pin: PIN })
    expect((cuerpo.panel as typeof PANEL_ESPERADO).omitidas).toEqual([6, 8])
  })

  it('con la hoja vacía responde listas vacías', () => {
    const { cuerpo } = entornoPanel({ invitados: [] }).post({ accion: 'panel', pin: PIN })
    expect(cuerpo).toEqual({
      ok: true,
      panel: { generado: '2026-12-20T10:00:00-06:00', abierta: true, omitidas: [], invitados: [] },
    })
  })

  it('después de la fecha límite indica que el plazo está cerrado', () => {
    const { cuerpo } = entornoPanel({ ahora: '2027-01-20T00:00:01-06:00' }).post({ accion: 'panel', pin: PIN })
    expect(cuerpo.panel).toMatchObject({ abierta: false, generado: '2027-01-20T00:00:01-06:00' })
  })

  it('"Invitación enviada" cuenta como enviada con Sí, sí, si o SI; con otro texto o vacía, no', () => {
    const valores: [string, boolean][] = [
      ['Sí', true],
      ['sí', true],
      ['si', true],
      ['SI', true],
      [' Sí ', true],
      ['No', false],
      ['', false],
      ['Pendiente', false],
      ['x', false],
    ]
    const invitados = valores.map(([enviada], indice) => ({ nombre: `Invitado ${indice}`, pases: 1, enviada }))
    const { cuerpo } = entornoPanel({ invitados }).post({ accion: 'panel', pin: PIN })
    const panel = cuerpo.panel as typeof PANEL_ESPERADO
    expect(panel.invitados.map((invitado) => invitado.enviada)).toEqual(valores.map(([, esperado]) => esperado))
  })

  it('"Confirmado" con asistentes no válidos se lista como confirmado, con 0 asistentes y sin detalles', () => {
    const invitados = [{ nombre: 'Familia Rara', pases: 2, codigo: 'RARA2345', estado: 'Confirmado', asistentes: '' }]
    const { cuerpo } = entornoPanel({ invitados }).post({ accion: 'panel', pin: PIN })
    expect((cuerpo.panel as typeof PANEL_ESPERADO).invitados[0]).toMatchObject({
      estado: 'confirmado',
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: '',
      fecha: '',
    })
  })

  it('consultar el panel no escribe en la hoja, no manda avisos ni toma el candado', () => {
    const entorno = entornoPanel()
    const antes = structuredClone(entorno.hoja('Invitados').celdas)
    entorno.post({ accion: 'panel', pin: PIN })
    entorno.post({ accion: 'panel', pin: '111111' })
    expect(entorno.hoja('Invitados').celdas).toEqual(antes)
    expect(entorno.hoja('Respuestas').celdas).toHaveLength(1)
    expect(entorno.libro.getSheetByName('Avisos')).toBeNull()
    expect(entorno.correos).toEqual([])
    expect(entorno.peticiones).toEqual([])
    expect(entorno.candado.adquisiciones).toBe(0)
  })

  it('no incluye la fórmula del botón de WhatsApp (columna J)', () => {
    const invitados = PARA_PANEL.slice(0, 2)
    const entorno = entornoPanel({ invitados })
    entorno.llamar('generarCodigosYLinks')
    const { cuerpo } = entorno.post({ accion: 'panel', pin: PIN })
    expect(JSON.stringify(cuerpo)).not.toContain('HYPERLINK')
    expect(JSON.stringify(cuerpo)).not.toContain('wa.me')
  })
})
