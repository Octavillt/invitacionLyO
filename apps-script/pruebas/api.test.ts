// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  AHORA,
  COL,
  CONFIRMADOS,
  crearEntorno,
  ENCABEZADOS_RESPUESTAS,
  FAMILIA,
  filaConCodigo,
  NO_ASISTE,
  TIA,
} from './entorno'

const SI = {
  accion: 'rsvp',
  codigo: 'K7M2QX9A',
  asistira: true,
  asistentes: 2,
  nombres: ['Ana Pérez', 'Luis Pérez'],
  restricciones: 'Sin gluten',
  mensaje: '¡Felicidades!',
}

const NO = {
  accion: 'rsvp',
  codigo: 'K7M2QX9A',
  asistira: false,
  asistentes: 0,
  nombres: [],
  restricciones: '',
  mensaje: 'Los queremos mucho',
}

const DESPUES_DEL_PLAZO = '2027-01-20T00:00:01-06:00'

describe('doGet ?accion=invitacion', () => {
  it('devuelve la invitación pendiente en JSON', () => {
    const entorno = crearEntorno()
    const { cuerpo, tipo } = entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' })

    expect(tipo).toBe('application/json')
    expect(cuerpo).toEqual({
      ok: true,
      invitacion: {
        codigo: 'K7M2QX9A',
        nombre: 'Familia Pérez López',
        pases: 4,
        estado: 'pendiente',
        respuesta: null,
        abierta: true,
      },
    })
  })

  it('acepta el código en minúsculas o con espacios', () => {
    const entorno = crearEntorno()
    expect(entorno.get({ accion: 'invitacion', codigo: ' k7m2qx9a ' }).cuerpo).toMatchObject({
      ok: true,
      invitacion: { codigo: 'K7M2QX9A' },
    })
  })

  it('una invitación sin estado escrito cuenta como pendiente', () => {
    const entorno = crearEntorno({ invitados: [{ ...FAMILIA, estado: '' }] })
    expect(entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo).toMatchObject({
      invitacion: { estado: 'pendiente', respuesta: null },
    })
  })

  it('el número de pases se lee aunque la celda tenga texto', () => {
    const entorno = crearEntorno({ invitados: [{ ...FAMILIA, pases: ' 4 ' }] })
    expect(entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo).toMatchObject({
      invitacion: { pases: 4 },
    })
  })

  it('devuelve la respuesta guardada de quien ya confirmó', () => {
    const entorno = crearEntorno()
    expect(entorno.get({ accion: 'invitacion', codigo: 'JUANYANA' }).cuerpo).toEqual({
      ok: true,
      invitacion: {
        codigo: 'JUANYANA',
        nombre: 'Juan y Ana',
        pases: 3,
        estado: 'confirmado',
        respuesta: {
          asistira: true,
          asistentes: 3,
          nombres: ['Juan Ruiz', 'Ana Gómez', 'Sofía Ruiz'],
          restricciones: 'Vegetariana',
          mensaje: '¡Felicidades!',
          fecha: '2026-12-18T09:30:00-06:00',
        },
        abierta: true,
      },
    })
  })

  it('devuelve la respuesta de quien no asiste', () => {
    const entorno = crearEntorno()
    expect(entorno.get({ accion: 'invitacion', codigo: 'HSKD7W3E' }).cuerpo).toMatchObject({
      invitacion: {
        estado: 'no_asiste',
        respuesta: {
          asistira: false,
          asistentes: 0,
          nombres: [],
          restricciones: '',
          mensaje: 'Los queremos mucho',
          fecha: '2026-12-19T20:15:00-06:00',
        },
      },
    })
  })

  it('después del 19 de enero de 2027 la invitación queda cerrada', () => {
    expect(
      crearEntorno({ ahora: '2027-01-19T23:59:59-06:00' }).get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo,
    ).toMatchObject({ invitacion: { abierta: true } })
    expect(
      crearEntorno({ ahora: DESPUES_DEL_PLAZO }).get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo,
    ).toMatchObject({ invitacion: { abierta: false } })
  })

  it.each([['ZZZZZZZZ'], ['XYZ'], ['K7M2QX9O'], ['<script>'], ['']])('código %j → codigo_invalido', (codigo) => {
    expect(crearEntorno().get({ accion: 'invitacion', codigo }).cuerpo).toEqual({ ok: false, error: 'codigo_invalido' })
  })

  it('sin acción o con una acción desconocida → datos_invalidos', () => {
    const entorno = crearEntorno()
    expect(entorno.get({}).cuerpo).toEqual({ ok: false, error: 'datos_invalidos' })
    expect(entorno.get({ accion: 'borrar', codigo: 'K7M2QX9A' }).cuerpo).toEqual({ ok: false, error: 'datos_invalidos' })
  })

  it('si algo falla adentro responde error_servidor en JSON', () => {
    const entorno = crearEntorno()
    entorno.libro.hojas.delete('Invitados')
    const { cuerpo, tipo } = entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' })
    expect(tipo).toBe('application/json')
    expect(cuerpo).toEqual({ ok: false, error: 'error_servidor' })
  })

  it('no toca la hoja al consultar', () => {
    const entorno = crearEntorno()
    const antes = JSON.stringify(entorno.hoja('Invitados').celdas)
    entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' })
    expect(JSON.stringify(entorno.hoja('Invitados').celdas)).toBe(antes)
    expect(entorno.hoja('Respuestas').getLastRow()).toBe(1)
  })
})

describe('doPost rsvp: guarda la respuesta', () => {
  it('"sí": responde ok y actualiza las columnas K a P de su fila', () => {
    const entorno = crearEntorno()
    const { cuerpo, tipo } = entorno.post(SI)

    expect(tipo).toBe('application/json')
    expect(cuerpo).toEqual({ ok: true, estado: 'confirmado', fecha: AHORA })

    const hoja = entorno.hoja('Invitados')
    const fila = filaConCodigo(entorno, 'K7M2QX9A')
    expect(hoja.leer(fila, COL.estado)).toBe('Confirmado')
    expect(hoja.leer(fila, COL.asistentes)).toBe(2)
    expect(hoja.leer(fila, COL.nombres)).toBe('Ana Pérez\nLuis Pérez')
    expect(hoja.leer(fila, COL.restricciones)).toBe('Sin gluten')
    expect(hoja.leer(fila, COL.mensaje)).toBe('¡Felicidades!')
    const fecha = hoja.leer(fila, COL.fecha)
    expect(fecha).toBeInstanceOf(Date)
    expect((fecha as Date).getTime()).toBe(new Date(AHORA).getTime())
    // Las columnas de los novios no cambian.
    expect(hoja.fila(fila).slice(0, 7)).toEqual(['Familia Pérez López', 4, '5512345678', '', '', '', ''])
  })

  it('"sí": agrega una fila "Nueva" en Respuestas', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    const respuestas = entorno.hoja('Respuestas')
    expect(respuestas.getLastRow()).toBe(2)
    expect(respuestas.fila(1)).toEqual(ENCABEZADOS_RESPUESTAS)
    const [fecha, ...resto] = respuestas.fila(2)
    expect((fecha as Date).getTime()).toBe(new Date(AHORA).getTime())
    expect(resto).toEqual([
      'K7M2QX9A',
      'Familia Pérez López',
      'Sí',
      2,
      'Ana Pérez\nLuis Pérez',
      'Sin gluten',
      '¡Felicidades!',
      'Nueva',
    ])
  })

  it('después de guardar, doGet devuelve esa respuesta', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    expect(entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo).toEqual({
      ok: true,
      invitacion: {
        codigo: 'K7M2QX9A',
        nombre: 'Familia Pérez López',
        pases: 4,
        estado: 'confirmado',
        respuesta: {
          asistira: true,
          asistentes: 2,
          nombres: ['Ana Pérez', 'Luis Pérez'],
          restricciones: 'Sin gluten',
          mensaje: '¡Felicidades!',
          fecha: AHORA,
        },
        abierta: true,
      },
    })
  })

  it('"no": guarda No asiste, 0 personas y sin nombres', () => {
    const entorno = crearEntorno()
    expect(entorno.post(NO).cuerpo).toEqual({ ok: true, estado: 'no_asiste', fecha: AHORA })
    const hoja = entorno.hoja('Invitados')
    const fila = filaConCodigo(entorno, 'K7M2QX9A')
    expect(hoja.fila(fila).slice(COL.estado - 1, COL.mensaje)).toEqual(['No asiste', 0, '', '', 'Los queremos mucho'])
    expect(entorno.hoja('Respuestas').fila(2).slice(1)).toEqual([
      'K7M2QX9A',
      'Familia Pérez López',
      'No',
      0,
      '',
      '',
      'Los queremos mucho',
      'Nueva',
    ])
  })

  it('una segunda respuesta reemplaza la fila y se registra como "Cambio"', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    entorno.control.ahora = '2026-12-22T18:45:00-06:00'
    expect(entorno.post(NO).cuerpo).toEqual({ ok: true, estado: 'no_asiste', fecha: '2026-12-22T18:45:00-06:00' })

    const respuestas = entorno.hoja('Respuestas')
    expect(respuestas.getLastRow()).toBe(3)
    expect(respuestas.leer(2, 9)).toBe('Nueva')
    expect(respuestas.leer(3, 9)).toBe('Cambio')
    expect(entorno.hoja('Invitados').leer(filaConCodigo(entorno, 'K7M2QX9A'), COL.estado)).toBe('No asiste')
  })

  it('quien ya había confirmado desde antes también queda como "Cambio"', () => {
    const entorno = crearEntorno()
    entorno.post({ ...SI, codigo: 'JUANYANA', asistentes: 1, nombres: ['Juan Ruiz'] })
    expect(entorno.hoja('Respuestas').leer(2, 9)).toBe('Cambio')
  })

  it('quita espacios de los textos y acepta el código en minúsculas', () => {
    const entorno = crearEntorno()
    entorno.post({
      ...SI,
      codigo: 'k7m2qx9a',
      nombres: ['  Ana Pérez ', 'Luis Pérez  '],
      restricciones: '  Sin gluten ',
      mensaje: ' ¡Felicidades! ',
    })
    const hoja = entorno.hoja('Invitados')
    const fila = filaConCodigo(entorno, 'K7M2QX9A')
    expect(hoja.fila(fila).slice(COL.nombres - 1, COL.mensaje)).toEqual([
      'Ana Pérez\nLuis Pérez',
      'Sin gluten',
      '¡Felicidades!',
    ])
  })

  it('una invitación de 1 lugar puede confirmar a 1 persona', () => {
    const entorno = crearEntorno()
    const { cuerpo } = entorno.post({ ...SI, codigo: 'TLUPE234', asistentes: 1, nombres: ['Guadalupe Ruiz'] })
    expect(cuerpo).toMatchObject({ ok: true, estado: 'confirmado' })
  })

  it('lo que escriben los invitados se guarda como texto, nunca como fórmula', () => {
    const entorno = crearEntorno()
    const peligrosos = {
      ...SI,
      nombres: ['=IMPORTXML("https://ejemplo.invalid","//a")', '+5215512345678'],
      restricciones: '2027',
      mensaje: '=HYPERLINK("https://ejemplo.invalid","clic")',
    }
    expect(entorno.post(peligrosos).cuerpo).toMatchObject({ ok: true })

    for (const nombre of ['Invitados', 'Respuestas']) {
      expect(entorno.hoja(nombre).formulas.size, `fórmulas en ${nombre}`).toBe(0)
    }
    expect(entorno.get({ accion: 'invitacion', codigo: 'K7M2QX9A' }).cuerpo).toMatchObject({
      invitacion: {
        respuesta: {
          nombres: ['=IMPORTXML("https://ejemplo.invalid","//a")', '+5215512345678'],
          restricciones: '2027',
          mensaje: '=HYPERLINK("https://ejemplo.invalid","clic")',
        },
      },
    })
  })

  it('usa el candado del script y lo libera al terminar', () => {
    const entorno = crearEntorno()
    entorno.post(SI)
    expect(entorno.candado.adquisiciones).toBeGreaterThanOrEqual(1)
    expect(entorno.candado.retenido).toBe(false)
  })

  it('libera el candado también cuando la respuesta se rechaza', () => {
    const entorno = crearEntorno()
    entorno.post({ ...SI, asistentes: 5, nombres: ['A', 'B', 'C', 'D', 'E'] })
    expect(entorno.candado.retenido).toBe(false)
  })

  it('si no consigue el candado responde error_servidor y no guarda nada', () => {
    const entorno = crearEntorno()
    entorno.candado.disponible = false
    expect(entorno.post(SI).cuerpo).toEqual({ ok: false, error: 'error_servidor' })
    expect(entorno.hoja('Respuestas').getLastRow()).toBe(1)
    expect(entorno.correos).toHaveLength(0)
  })
})

describe('doPost rsvp: rechaza lo que no cumple el contrato', () => {
  const casos: [string, unknown, string][] = [
    ['texto que no es JSON', 'no soy JSON', 'datos_invalidos'],
    ['JSON que no es un objeto', '[1,2]', 'datos_invalidos'],
    ['sin acción', { ...SI, accion: undefined }, 'datos_invalidos'],
    ['acción desconocida', { ...SI, accion: 'borrar' }, 'datos_invalidos'],
    ['código que no existe', { ...SI, codigo: 'ZZZZZZZZ' }, 'codigo_invalido'],
    ['código mal formado', { ...SI, codigo: 'K7M2-QX9' }, 'codigo_invalido'],
    ['sin código', { ...SI, codigo: undefined }, 'codigo_invalido'],
    ['más personas que pases', { ...SI, asistentes: 5, nombres: ['A', 'B', 'C', 'D', 'E'] }, 'excede_pases'],
    ['2 personas con 1 pase', { ...SI, codigo: 'TLUPE234' }, 'excede_pases'],
    ['asistira que no es booleano', { ...SI, asistira: 'sí' }, 'datos_invalidos'],
    ['"sí" con 0 personas', { ...SI, asistentes: 0, nombres: [] }, 'datos_invalidos'],
    ['personas con decimales', { ...SI, asistentes: 1.5 }, 'datos_invalidos'],
    ['menos nombres que personas', { ...SI, nombres: ['Ana Pérez'] }, 'datos_invalidos'],
    ['más nombres que personas', { ...SI, nombres: ['Ana Pérez', 'Luis Pérez', 'Sofía Pérez'] }, 'datos_invalidos'],
    ['un nombre vacío', { ...SI, nombres: ['Ana Pérez', '   '] }, 'datos_invalidos'],
    ['un nombre que no es texto', { ...SI, nombres: ['Ana Pérez', 7] }, 'datos_invalidos'],
    ['nombres que no son lista', { ...SI, nombres: 'Ana Pérez, Luis Pérez' }, 'datos_invalidos'],
    ['un nombre de 81 caracteres', { ...SI, nombres: ['Ana Pérez', 'x'.repeat(81)] }, 'datos_invalidos'],
    ['restricciones de 301 caracteres', { ...SI, restricciones: 'x'.repeat(301) }, 'datos_invalidos'],
    ['mensaje de 501 caracteres', { ...SI, mensaje: 'x'.repeat(501) }, 'datos_invalidos'],
    ['mensaje que no es texto', { ...SI, mensaje: 5 }, 'datos_invalidos'],
    ['"no" con personas', { ...NO, asistentes: 2 }, 'datos_invalidos'],
    ['"no" con nombres', { ...NO, nombres: ['Ana Pérez'] }, 'datos_invalidos'],
    ['"no" con restricciones', { ...NO, restricciones: 'Sin gluten' }, 'datos_invalidos'],
  ]

  it.each(casos)('%s → %s, sin escribir ni avisar', (_caso, cuerpo, error) => {
    const entorno = crearEntorno()
    const antes = JSON.stringify(entorno.hoja('Invitados').celdas)
    expect(entorno.post(cuerpo).cuerpo).toEqual({ ok: false, error })
    expect(JSON.stringify(entorno.hoja('Invitados').celdas)).toBe(antes)
    expect(entorno.hoja('Respuestas').getLastRow()).toBe(1)
    expect(entorno.correos).toHaveLength(0)
    expect(entorno.peticiones).toHaveLength(0)
  })

  it('acepta justo los límites: nombre de 80, restricciones de 300 y mensaje de 500', () => {
    const entorno = crearEntorno()
    const { cuerpo } = entorno.post({
      ...SI,
      nombres: ['Ana Pérez', 'x'.repeat(80)],
      restricciones: 'r'.repeat(300),
      mensaje: 'm'.repeat(500),
    })
    expect(cuerpo).toMatchObject({ ok: true })
  })

  it('después del 19 de enero de 2027 → fuera_de_plazo, sin escribir ni avisar', () => {
    const entorno = crearEntorno({ ahora: DESPUES_DEL_PLAZO })
    expect(entorno.post(SI).cuerpo).toEqual({ ok: false, error: 'fuera_de_plazo' })
    expect(entorno.hoja('Respuestas').getLastRow()).toBe(1)
    expect(entorno.hoja('Invitados').leer(filaConCodigo(entorno, 'K7M2QX9A'), COL.estado)).toBe('Pendiente')
    expect(entorno.correos).toHaveLength(0)
  })

  it('el 19 de enero de 2027 a las 23:59 todavía se puede responder', () => {
    const entorno = crearEntorno({ ahora: '2027-01-19T23:59:00-06:00' })
    expect(entorno.post(SI).cuerpo).toMatchObject({ ok: true })
  })

  it('las demás invitaciones no cambian', () => {
    const entorno = crearEntorno()
    const otras = [TIA, CONFIRMADOS, NO_ASISTE].map((invitado) =>
      JSON.stringify(entorno.hoja('Invitados').fila(filaConCodigo(entorno, invitado.codigo!))),
    )
    entorno.post(SI)
    expect(
      [TIA, CONFIRMADOS, NO_ASISTE].map((invitado) =>
        JSON.stringify(entorno.hoja('Invitados').fila(filaConCodigo(entorno, invitado.codigo!))),
      ),
    ).toEqual(otras)
  })
})
