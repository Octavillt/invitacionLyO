// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COL, crearEntorno, datosDe, DIRECTORIO_CODIGO, FAMILIA, PROPIEDADES_COMPLETAS, type FilaInvitado } from './entorno'

const ALFABETO = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/
const HIPERVINCULO = /^=HYPERLINK\("https:\/\/wa\.me\/(\d+)\?text=([^"]*)", "Enviar invitación"\)$/

/** Filas para generar códigos: la fila de la hoja es el índice + 2. */
const PARA_GENERAR: FilaInvitado[] = [
  FAMILIA, // fila 2: ya tiene código válido
  { nombre: 'Tía Lupe', pases: 1, telefono: '55 8765 4321' }, // fila 3: sin código, teléfono con espacios
  { nombre: 'Familia "Los Primos"', pases: 2, telefono: '+52 55 4444 3333' }, // fila 4: comillas y +52
  { nombre: 'Familia Copia', pases: 2, telefono: '5511112222', codigo: 'K7M2QX9A' }, // fila 5: código repetido
  { nombre: 'Amigos de la uni', pases: 3, codigo: 'abc' }, // fila 6: código mal formado, sin teléfono
  { nombre: 'Sin pases', pases: '' }, // fila 7: pases vacío
  { nombre: '', pases: 2 }, // fila 8: sin nombre
  { nombre: 'Primo Beto', pases: 25, telefono: '123' }, // fila 9: pases fuera de rango
  { nombre: 'Juan y Ana', pases: 3, codigo: 'JUANYANA', estado: 'Confirmado', asistentes: 3 }, // fila 10
]

function generar(propiedades: Record<string, string> = PROPIEDADES_COMPLETAS) {
  const entorno = crearEntorno({ invitados: PARA_GENERAR, propiedades })
  entorno.llamar('generarCodigosYLinks')
  const hoja = entorno.hoja('Invitados')
  const celda = (fila: number, columna: number) => hoja.leer(fila, columna)
  return { entorno, hoja, celda }
}

function textoDeWhatsApp(formula: string | undefined) {
  const partes = HIPERVINCULO.exec(formula ?? '')
  if (!partes) throw new Error(`No es un HYPERLINK a wa.me: ${formula}`)
  return { numero: partes[1], texto: decodeURIComponent(partes[2]) }
}

describe('menú de la hoja', () => {
  it('onOpen agrega el menú "Invitación" con sus acciones', () => {
    const entorno = crearEntorno()
    entorno.llamar('onOpen')
    expect(entorno.menus).toEqual([
      {
        nombre: 'Invitación',
        elementos: [
          ['Generar códigos y links', 'generarCodigosYLinks'],
          ['Enviar invitaciones', 'enviarInvitaciones'],
          ['Enviar recordatorios', 'enviarRecordatorios'],
          ['Probar avisos', 'probarAvisos'],
          ['Activar reintento de avisos', 'activarReintentos'],
        ],
      },
    ])
  })

  it('cargar el código no ejecuta nada por sí solo', () => {
    const entorno = crearEntorno()
    expect(entorno.menus).toHaveLength(0)
    expect(entorno.correos).toHaveLength(0)
    expect(entorno.peticiones).toHaveLength(0)
    expect(entorno.disparadores).toHaveLength(0)
  })
})

describe('generarCodigosYLinks', () => {
  it('da un código de 8 caracteres, único y sin 0/O/1/I, a cada invitación válida', () => {
    const { celda } = generar()
    const codigos = [2, 3, 4, 5, 6].map((fila) => celda(fila, COL.codigo))
    for (const codigo of codigos) {
      expect(typeof codigo).toBe('string')
      expect(codigo).toMatch(ALFABETO)
    }
    expect(new Set(codigos).size).toBe(5)
  })

  it('conserva los códigos válidos y cambia los repetidos o mal formados', () => {
    const { celda } = generar()
    expect(celda(2, COL.codigo)).toBe('K7M2QX9A')
    expect(celda(5, COL.codigo)).not.toBe('K7M2QX9A')
    expect(celda(6, COL.codigo)).not.toBe('abc')
    expect(celda(10, COL.codigo)).toBe('JUANYANA')
  })

  it('escribe el link personal con la URL del sitio', () => {
    const { celda } = generar()
    for (const fila of [2, 3, 4, 5, 6, 10]) {
      expect(celda(fila, COL.link)).toBe(`https://invitacionlyo.online/?i=${celda(fila, COL.codigo)}`)
    }
  })

  it('agrega la "/" final si la URL del sitio no la trae', () => {
    const { celda } = generar({ ...PROPIEDADES_COMPLETAS, URL_SITIO: 'https://octavillt.github.io/invitacionLyO' })
    expect(celda(2, COL.link)).toBe('https://octavillt.github.io/invitacionLyO/?i=K7M2QX9A')
  })

  it('arma el botón "Enviar por WhatsApp" con el mensaje y el link ya escritos', () => {
    const { hoja, celda } = generar()

    const familia = textoDeWhatsApp(hoja.formula(2, COL.whatsapp))
    expect(familia.numero).toBe('525512345678')
    expect(familia.texto).toContain('Familia Pérez López')
    expect(familia.texto).toContain('19 de febrero de 2027')
    expect(familia.texto).toContain('nos acompañen')
    expect(familia.texto).toContain('https://invitacionlyo.online/?i=K7M2QX9A')

    const tia = textoDeWhatsApp(hoja.formula(3, COL.whatsapp))
    expect(tia.numero).toBe('525587654321')
    expect(tia.texto).toContain('Tía Lupe')
    expect(tia.texto).toContain('nos acompañes')
    expect(tia.texto).toContain(`https://invitacionlyo.online/?i=${celda(3, COL.codigo)}`)

    const primos = textoDeWhatsApp(hoja.formula(4, COL.whatsapp))
    expect(primos.numero).toBe('525544443333')
    expect(primos.texto).toContain('Familia "Los Primos"')
  })

  it('sin teléfono válido deja el botón vacío', () => {
    const { hoja, celda } = generar()
    expect(hoja.formula(6, COL.whatsapp)).toBeUndefined()
    expect(celda(6, COL.whatsapp)).toBe('')
  })

  it('marca como "Pendiente" solo las invitaciones sin estado', () => {
    const { celda } = generar()
    for (const fila of [2, 3, 4, 5, 6]) expect(celda(fila, COL.estado)).toBe('Pendiente')
    expect(celda(10, COL.estado)).toBe('Confirmado')
  })

  it('salta las filas sin nombre o con pases no válidos y lo avisa', () => {
    const { entorno, celda, hoja } = generar()
    for (const fila of [7, 8, 9]) {
      expect(celda(fila, COL.codigo)).toBe('')
      expect(celda(fila, COL.link)).toBe('')
      expect(hoja.formula(fila, COL.whatsapp)).toBeUndefined()
    }
    expect(entorno.alertas).toHaveLength(1)
    expect(entorno.alertas[0]).toContain('4 códigos nuevos')
    expect(entorno.alertas[0]).toContain('Fila 7')
    expect(entorno.alertas[0]).toContain('Fila 9')
    expect(entorno.alertas[0]).not.toContain('Fila 8')
  })

  it('si se vuelve a correr no cambia los códigos', () => {
    const { entorno, celda } = generar()
    const antes = [2, 3, 4, 5, 6].map((fila) => celda(fila, COL.codigo))
    entorno.llamar('generarCodigosYLinks')
    expect([2, 3, 4, 5, 6].map((fila) => celda(fila, COL.codigo))).toEqual(antes)
    expect(entorno.alertas[1]).toContain('0 códigos nuevos')
  })

  it('con un solo código nuevo usa el singular', () => {
    const entorno = crearEntorno({ invitados: [FAMILIA, { nombre: 'Tía Lupe', pases: 1 }] })
    entorno.llamar('generarCodigosYLinks')
    expect(entorno.alertas[0]).toContain('1 código nuevo')
  })

  it('sin URL_SITIO no cambia nada y pide configurarla', () => {
    const entorno = crearEntorno({ invitados: PARA_GENERAR, propiedades: { CORREOS_NOVIOS: 'leslie@correo.invalid' } })
    const antes = JSON.stringify(entorno.hoja('Invitados').celdas)
    entorno.llamar('generarCodigosYLinks')
    expect(JSON.stringify(entorno.hoja('Invitados').celdas)).toBe(antes)
    expect(entorno.alertas[0]).toContain('URL_SITIO')
  })

  it('no deja fórmulas fuera de la columna "Enviar por WhatsApp"', () => {
    const { hoja } = generar()
    for (const clave of hoja.formulas.keys()) {
      expect(Number(clave.split(',')[1])).toBe(COL.whatsapp)
    }
  })
})

describe('grupos de invitados', () => {
  const GRUPOS = [
    'Familia de Leslie',
    'Familia de Octavio',
    'Amigos de Leslie',
    'Amigos de Octavio',
    'Amigos en común',
    'Trabajo Leslie',
    'Trabajo Octavio',
    'Otro',
  ]
  /** Final de la hoja "Resumen" de una plantilla anterior: un solo grupo "Trabajo". */
  const RESUMEN_ANTERIOR = [
    ['Grupo', 'Invitaciones', 'Lugares', 'Personas confirmadas'],
    ['Amigos en común', 1, 2, 0],
    ['Trabajo', 3, 6, 2],
    ['Otro', 0, 0, 0],
  ]

  it('"Generar códigos y links" pone la lista de grupos nueva en toda la columna', () => {
    const { hoja } = generar()
    expect(hoja.listas).toEqual([{ fila: 2, columna: COL.grupo, numFilas: 999, valores: GRUPOS, permiteOtros: false }])
  })

  it('en "Resumen" cambia "Trabajo" por "Trabajo Leslie" y "Trabajo Octavio", con sus fórmulas', () => {
    const entorno = crearEntorno({ resumen: RESUMEN_ANTERIOR })
    entorno.llamar('generarCodigosYLinks')
    const resumen = entorno.hoja('Resumen')
    expect([1, 2, 3, 4, 5].map((fila) => resumen.leer(fila, 1))).toEqual([
      'Grupo',
      'Amigos en común',
      'Trabajo Leslie',
      'Trabajo Octavio',
      'Otro',
    ])
    for (const fila of [3, 4]) {
      expect(resumen.formula(fila, 2)).toBe(`=COUNTIF(Invitados!E2:E1000,A${fila})`)
      expect(resumen.formula(fila, 3)).toBe(`=SUMIF(Invitados!E2:E1000,A${fila},Invitados!B2:B1000)`)
      expect(resumen.formula(fila, 4)).toBe(
        `=SUMIFS(Invitados!L2:L1000,Invitados!E2:E1000,A${fila},Invitados!K2:K1000,"Confirmado")`,
      )
    }

    // Volver a correrlo no agrega más filas.
    entorno.llamar('generarCodigosYLinks')
    expect(resumen.getLastRow()).toBe(5)
  })

  it('avisa qué invitaciones siguen en el grupo anterior "Trabajo" y no las cambia', () => {
    const entorno = crearEntorno({ invitados: [FAMILIA, { nombre: 'Equipo', pases: 2, grupo: 'Trabajo' }] })
    entorno.llamar('generarCodigosYLinks')
    expect(entorno.alertas[0]).toContain('Fila 3: cambia el grupo "Trabajo" por "Trabajo Leslie" o "Trabajo Octavio"')
    expect(entorno.hoja('Invitados').leer(3, COL.grupo)).toBe('Trabajo')
    // Aun así recibe su código.
    expect(entorno.hoja('Invitados').leer(3, COL.codigo)).toMatch(ALFABETO)
  })
})

describe('activarReintentos', () => {
  it('crea un solo disparador cada 15 minutos para reintentarAvisos', () => {
    const entorno = crearEntorno()
    entorno.llamar('activarReintentos')
    entorno.llamar('activarReintentos')
    expect(entorno.disparadores).toEqual([{ funcion: 'reintentarAvisos', minutos: 15 }])
    expect(entorno.alertas).toHaveLength(2)
    expect(entorno.alertas[0]).toContain('15 minutos')
  })
})

describe('probarAvisos', () => {
  it('manda un correo y un WhatsApp de prueba a cada novio y muestra el resultado', () => {
    const entorno = crearEntorno()
    entorno.llamar('probarAvisos')
    expect(entorno.correos.map((correo) => correo.to)).toEqual(['leslie@correo.invalid', 'octavio@correo.invalid'])
    expect(entorno.correos[0].subject).toContain('Prueba')
    expect(entorno.peticiones).toHaveLength(2)
    expect(entorno.alertas).toHaveLength(1)
    for (const linea of [
      'Correo a leslie@correo.invalid: enviado',
      'Correo a octavio@correo.invalid: enviado',
      'WhatsApp a +5215511111111: enviado',
      'WhatsApp a +5215522222222: enviado',
    ]) {
      expect(entorno.alertas[0]).toContain(linea)
    }
    // Las pruebas no se anotan en "Avisos".
    expect(entorno.libro.getSheetByName('Avisos')).toBeNull()
  })

  it('dice qué falló', () => {
    const entorno = crearEntorno()
    entorno.control.respuestaHttp = (peticion) =>
      datosDe(peticion).apikey === '9081726'
        ? { codigo: 201, texto: '{"status":"error","comment":"Invalid APIkey"}' }
        : { codigo: 200, texto: '{"status":"success"}' }
    entorno.llamar('probarAvisos')
    expect(entorno.alertas[0]).toContain('WhatsApp a +5215511111111: falló')
    expect(entorno.alertas[0]).toContain('TextMeBot: Invalid APIkey')
    expect(entorno.alertas[0]).toContain('WhatsApp a +5215522222222: enviado')
  })

  it('sin configuración dice qué propiedades faltan y no envía nada', () => {
    const entorno = crearEntorno({ propiedades: {} })
    entorno.llamar('probarAvisos')
    expect(entorno.correos).toHaveLength(0)
    expect(entorno.peticiones).toHaveLength(0)
    for (const propiedad of ['CORREOS_NOVIOS', 'WHATSAPP_NOVIOS', 'URL_SITIO']) {
      expect(entorno.alertas[0]).toContain(propiedad)
    }
  })
})

describe('archivos de apps-script/codigo', () => {
  it('el manifiesto usa la hora de la Ciudad de México y publica la app web para cualquiera', () => {
    const manifiesto = JSON.parse(readFileSync(join(DIRECTORIO_CODIGO, 'appsscript.json'), 'utf8'))
    expect(manifiesto).toMatchObject({
      timeZone: 'America/Mexico_City',
      runtimeVersion: 'V8',
      webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' },
    })
  })

  it('solo hay .js y el manifiesto (lo que Apps Script acepta)', () => {
    const archivos = readdirSync(DIRECTORIO_CODIGO).filter((archivo) => !archivo.startsWith('.'))
    expect(archivos.length).toBeGreaterThan(1)
    for (const archivo of archivos) expect(archivo).toMatch(/^(appsscript\.json|[A-Za-z]+\.js)$/)
  })

  it('el código no trae correos, teléfonos ni claves (el repo es público)', () => {
    for (const archivo of readdirSync(DIRECTORIO_CODIGO).filter((nombre) => nombre.endsWith('.js'))) {
      const codigo = readFileSync(join(DIRECTORIO_CODIGO, archivo), 'utf8')
      expect(codigo, archivo).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i)
      expect(codigo, archivo).not.toMatch(/\d{10,}/)
    }
  })
})
