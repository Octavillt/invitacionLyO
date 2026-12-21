import { describe, expect, it } from 'vitest'
import { INVITADOS_PANEL, invitadoPanel } from '../test/panelFalso'
import {
  calcularTotales,
  contarPorEstado,
  enlaceRecordatorio,
  filtrarInvitados,
  formatearFecha,
  generarCsv,
  listarGrupos,
  listarMensajes,
  listarRestricciones,
  mensajeRecordatorio,
  nombreArchivoCsv,
  numeroWhatsApp,
  textoFilasOmitidas,
} from './resumen'

const nombres = (lista: { nombre: string }[]) => lista.map((invitado) => invitado.nombre)
const TODOS = { estado: 'todos', grupo: '', texto: '' } as const

describe('totales del panel', () => {
  it('cuenta invitaciones, enviadas, lugares, confirmadas, personas, no asisten y pendientes', () => {
    expect(calcularTotales(INVITADOS_PANEL)).toEqual({
      invitaciones: 6,
      enviadas: 5,
      lugares: 17,
      confirmadas: 2,
      personas: 5,
      noAsisten: 1,
      pendientes: 3,
      lugaresPendientes: 7,
    })
  })

  it('sin invitaciones todo es cero', () => {
    expect(calcularTotales([])).toEqual({
      invitaciones: 0,
      enviadas: 0,
      lugares: 0,
      confirmadas: 0,
      personas: 0,
      noAsisten: 0,
      pendientes: 0,
      lugaresPendientes: 0,
    })
  })

  it('cuenta cuántas hay de cada estado para los filtros', () => {
    expect(contarPorEstado(INVITADOS_PANEL)).toEqual({ todos: 6, confirmado: 2, no_asiste: 1, pendiente: 3 })
  })

  it('lista los grupos sin repetir, sin vacíos y en orden alfabético', () => {
    expect(listarGrupos(INVITADOS_PANEL)).toEqual(['Amigos', 'Familia de Leslie', 'Familia de Octavio', 'Trabajo'])
    expect(listarGrupos([invitadoPanel({ grupo: '  ' })])).toEqual([])
  })
})

describe('filtros del panel', () => {
  it('sin filtros devuelve todas, en el orden de la hoja', () => {
    expect(filtrarInvitados(INVITADOS_PANEL, TODOS)).toEqual(INVITADOS_PANEL)
  })

  it('filtra por estado', () => {
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, estado: 'pendiente' }))).toEqual([
      'Familia Pérez López',
      'Tía Lupe',
      'Sin teléfono',
    ])
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, estado: 'confirmado' }))).toEqual([
      'Juan y Ana',
      'Familia Gómez Ñúñez',
    ])
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, estado: 'no_asiste' }))).toEqual(['Familia Soto'])
  })

  it('filtra por grupo', () => {
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, grupo: 'Familia de Leslie' }))).toEqual([
      'Familia Pérez López',
      'Familia Soto',
    ])
  })

  it('busca en el nombre de la invitación y en los nombres de quienes asisten, sin importar acentos ni mayúsculas', () => {
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, texto: 'nunez' }))).toEqual(['Familia Gómez Ñúñez'])
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, texto: 'RAUL' }))).toEqual(['Familia Gómez Ñúñez'])
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, texto: 'sofía' }))).toEqual(['Juan y Ana'])
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, texto: '  lupe ' }))).toEqual(['Tía Lupe'])
    expect(filtrarInvitados(INVITADOS_PANEL, { ...TODOS, texto: 'zzz' })).toEqual([])
  })

  it('combina estado, grupo y texto', () => {
    expect(nombres(filtrarInvitados(INVITADOS_PANEL, { estado: 'pendiente', grupo: 'Amigos', texto: '' }))).toEqual([
      'Sin teléfono',
    ])
    expect(filtrarInvitados(INVITADOS_PANEL, { estado: 'confirmado', grupo: 'Amigos', texto: 'gomez' })).toEqual([
      INVITADOS_PANEL[2],
    ])
  })
})

describe('restricciones y mensajes', () => {
  it('lista las restricciones de las invitaciones confirmadas, en el orden de la hoja', () => {
    const lista = [...INVITADOS_PANEL, invitadoPanel({ nombre: 'Pendiente con texto', restricciones: 'No cuenta' })]
    expect(listarRestricciones(lista)).toEqual([
      { nombre: 'Juan y Ana', texto: 'Vegetariana' },
      { nombre: 'Familia Gómez Ñúñez', texto: 'Sin gluten, "nada" de nueces' },
    ])
  })

  it('lista los mensajes de todas las respuestas, del más reciente al más antiguo', () => {
    expect(listarMensajes(INVITADOS_PANEL)).toEqual([
      { nombre: 'Familia Soto', texto: 'Los queremos mucho', fecha: '2026-12-19T20:15:00-06:00' },
      { nombre: 'Familia Gómez Ñúñez', texto: 'Ahí estaremos,\ncon gusto', fecha: '2026-12-19T08:05:00-06:00' },
      { nombre: 'Juan y Ana', texto: '¡Felicidades!', fecha: '2026-12-18T09:30:00-06:00' },
    ])
  })
})

describe('recordatorio por WhatsApp', () => {
  it('normaliza el teléfono igual que la hoja: 52 + 10 dígitos', () => {
    expect(numeroWhatsApp('5512345678')).toBe('525512345678')
    expect(numeroWhatsApp('55 1234 5678')).toBe('525512345678')
    expect(numeroWhatsApp('+52 55 4444 3333')).toBe('525544443333')
    expect(numeroWhatsApp('(55) 1234-5678')).toBe('525512345678')
    expect(numeroWhatsApp('+521 55 4444 3333')).toBe('')
    expect(numeroWhatsApp('123')).toBe('')
    expect(numeroWhatsApp('')).toBe('')
  })

  it('redacta el recordatorio en plural o en singular según los lugares', () => {
    expect(mensajeRecordatorio(INVITADOS_PANEL[0])).toBe(
      '¡Hola, Familia Pérez López! Les recordamos que pueden confirmar su asistencia a nuestra boda hasta el ' +
        '19 de enero de 2027 desde su invitación: https://invitacionlyo.online/?i=K7M2QX9A ¡Nos encantará verlos! ' +
        'Leslie y Octavio',
    )
    expect(mensajeRecordatorio(INVITADOS_PANEL[1])).toBe(
      '¡Hola, Tía Lupe! Te recordamos que puedes confirmar tu asistencia a nuestra boda hasta el ' +
        '19 de enero de 2027 desde tu invitación: https://invitacionlyo.online/?i=TLUPE234 ¡Nos encantará verte! ' +
        'Leslie y Octavio',
    )
  })

  it('arma el link de wa.me solo para pendientes con teléfono válido y link personal', () => {
    expect(enlaceRecordatorio(INVITADOS_PANEL[0])).toBe(
      'https://wa.me/525512345678?text=' + encodeURIComponent(mensajeRecordatorio(INVITADOS_PANEL[0])),
    )
    expect(enlaceRecordatorio(INVITADOS_PANEL[1])).toMatch(/^https:\/\/wa\.me\/525587654321\?text=/)
    expect(enlaceRecordatorio(INVITADOS_PANEL[2])).toBeNull() // confirmado
    expect(enlaceRecordatorio(INVITADOS_PANEL[3])).toBeNull() // no asiste
    expect(enlaceRecordatorio(INVITADOS_PANEL[5])).toBeNull() // sin teléfono
    expect(enlaceRecordatorio({ ...INVITADOS_PANEL[0], link: '' })).toBeNull() // sin link
    expect(enlaceRecordatorio({ ...INVITADOS_PANEL[0], telefono: '123' })).toBeNull() // teléfono no válido
  })
})

describe('fechas', () => {
  it('muestra la fecha en hora del centro de México', () => {
    expect(formatearFecha('2026-12-18T09:30:00-06:00')).toBe('18 dic 2026, 09:30')
    expect(formatearFecha('2026-12-20T05:30:00Z')).toBe('19 dic 2026, 23:30')
    expect(formatearFecha('2027-01-05T00:00:00-06:00')).toBe('5 ene 2027, 00:00')
  })

  it('con una fecha vacía o no válida devuelve texto vacío', () => {
    expect(formatearFecha('')).toBe('')
    expect(formatearFecha('basura')).toBe('')
  })
})

describe('exportar a CSV', () => {
  const ENCABEZADO =
    'Nombre,Grupo,Pases,Teléfono,Correo,Invitación enviada,Estado,Asistentes,Nombres,Restricciones,Mensaje,' +
    'Fecha de respuesta,Código,Link'

  it('genera un CSV con BOM, encabezados en español y una fila por invitación', () => {
    const csv = generarCsv([INVITADOS_PANEL[1], INVITADOS_PANEL[2], INVITADOS_PANEL[3], INVITADOS_PANEL[4]])
    expect(csv).toBe(
      '\uFEFF' +
        [
          ENCABEZADO,
          'Tía Lupe,Familia de Octavio,1,5587654321,,No,Pendiente,,,,,,TLUPE234,https://invitacionlyo.online/?i=TLUPE234',
          'Juan y Ana,Amigos,3,,,Sí,Confirmado,3,Juan Ruiz; Ana Gómez; Sofía Ruiz,Vegetariana,¡Felicidades!,' +
            '"18 dic 2026, 09:30",JUANYANA,https://invitacionlyo.online/?i=JUANYANA',
          'Familia Soto,Familia de Leslie,2,,,Sí,No asiste,0,,,Los queremos mucho,"19 dic 2026, 20:15",HSKD7W3E,',
          "Familia Gómez Ñúñez,Trabajo,5,'+52 55 4444 3333,,Sí,Confirmado,2,Raúl Gómez; Inés Núñez," +
            '"Sin gluten, ""nada"" de nueces","Ahí estaremos,\ncon gusto","19 dic 2026, 08:05",GOMEZ234,' +
            'https://invitacionlyo.online/?i=GOMEZ234',
        ].join('\r\n') +
        '\r\n',
    )
  })

  it('sin invitaciones solo trae el encabezado', () => {
    expect(generarCsv([])).toBe('\uFEFF' + ENCABEZADO + '\r\n')
  })

  it('neutraliza textos que una hoja de cálculo tomaría como fórmula', () => {
    const csv = generarCsv([
      invitadoPanel({ nombre: '=HYPERLINK("http://x.invalid")', codigo: '', mensaje: '@SUMA(1)', grupo: '-1' }),
      invitadoPanel({ nombre: '+Primos', codigo: '' }),
    ])
    const [, primera, segunda] = csv.slice(1).split('\r\n')
    expect(primera.startsWith('"\'=HYPERLINK(""http://x.invalid"")",')).toBe(true)
    expect(primera).toContain(",'-1,4,")
    expect(primera).toContain(",'@SUMA(1),")
    expect(segunda.startsWith("'+Primos,")).toBe(true)
  })

  it('nombra el archivo con la fecha del centro de México', () => {
    expect(nombreArchivoCsv(new Date('2026-12-20T16:00:00Z'))).toBe('invitados-lyo-2026-12-20.csv')
    expect(nombreArchivoCsv(new Date('2026-12-20T05:30:00Z'))).toBe('invitados-lyo-2026-12-19.csv')
  })
})

describe('aviso de filas omitidas', () => {
  it('nombra las filas de la hoja con pases no válidos', () => {
    expect(textoFilasOmitidas([])).toBe('')
    expect(textoFilasOmitidas([6])).toBe('Revisa los pases de la fila 6 de la hoja.')
    expect(textoFilasOmitidas([6, 8])).toBe('Revisa los pases de las filas 6 y 8 de la hoja.')
    expect(textoFilasOmitidas([6, 8, 11])).toBe('Revisa los pases de las filas 6, 8 y 11 de la hoja.')
  })
})
