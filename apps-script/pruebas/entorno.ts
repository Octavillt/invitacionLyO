/**
 * Entorno falso de Google Apps Script para probar el código de apps-script/codigo
 * tal como se sube: cada archivo .js corre (en orden alfabético) dentro de un
 * contexto aislado de node:vm, con versiones falsas de los servicios que usa.
 *
 * Solo existen los servicios y métodos de abajo; si el código usa otro, la
 * prueba falla con "is not a function". Las celdas imitan a Google Sheets:
 *  - un texto que empieza con ' se guarda sin el apóstrofo y como texto literal;
 *  - un texto que empieza con = o + se vuelve fórmula;
 *  - un texto que parece número se vuelve número.
 * Los datos iniciales de cada hoja se cargan tal cual (como texto escrito por los novios).
 */
import { randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

export const DIRECTORIO_CODIGO = fileURLToPath(new URL('../codigo', import.meta.url))

export const ENCABEZADOS_INVITADOS = [
  'Nombre en la invitación',
  'Pases',
  'Teléfono (WhatsApp)',
  'Correo',
  'Grupo',
  'Invitación enviada',
  'Notas',
  'Código',
  'Link personal',
  'Enviar por WhatsApp',
  'Estado',
  'Asistentes',
  'Nombres de asistentes',
  'Restricciones alimentarias',
  'Mensaje para los novios',
  'Fecha de respuesta',
]

export const ENCABEZADOS_RESPUESTAS = [
  'Fecha',
  'Código',
  'Nombre en la invitación',
  'Asiste',
  'Asistentes',
  'Nombres de asistentes',
  'Restricciones alimentarias',
  'Mensaje para los novios',
  'Tipo',
]

export const ENCABEZADOS_AVISOS = ['Fecha', 'Canal', 'Destino', 'Asunto', 'Texto', 'Estado', 'Intentos', 'Último error']

export const ENCABEZADOS_ENVIOS = ['Fecha', 'Tipo', 'Código', 'Invitación', 'Enviado desde', 'Estado', 'Error']

/** Columnas de "Invitados" (1 = A). */
export const COL = {
  nombre: 1,
  pases: 2,
  telefono: 3,
  correo: 4,
  grupo: 5,
  enviada: 6,
  notas: 7,
  codigo: 8,
  link: 9,
  whatsapp: 10,
  estado: 11,
  asistentes: 12,
  nombres: 13,
  restricciones: 14,
  mensaje: 15,
  fecha: 16,
} as const

export type Celda = string | number | boolean | Date

export const AHORA = '2026-12-20T10:00:00-06:00'
export const URL_HOJA = 'https://docs.google.com/spreadsheets/d/libro-de-prueba/edit'

export const PROPIEDADES_COMPLETAS: Record<string, string> = {
  CORREOS_NOVIOS: 'leslie@correo.invalid, octavio@correo.invalid',
  WHATSAPP_NOVIOS: '+5215511111111:9081726, +5215522222222:3645207',
  URL_SITIO: 'https://invitacionlyo.online/',
}

export interface FilaInvitado {
  nombre: string
  pases: number | string
  telefono?: string
  correo?: string
  grupo?: string
  enviada?: string
  notas?: string
  codigo?: string
  link?: string
  estado?: string
  asistentes?: number | string
  nombres?: string
  restricciones?: string
  mensaje?: string
  fecha?: Date | string
}

/** Invitación pendiente de 4 lugares (el caso principal de las pruebas). */
export const FAMILIA: FilaInvitado = {
  nombre: 'Familia Pérez López',
  pases: 4,
  telefono: '5512345678',
  codigo: 'K7M2QX9A',
  estado: 'Pendiente',
}

/** Invitación pendiente de 1 lugar. */
export const TIA: FilaInvitado = {
  nombre: 'Tía Lupe',
  pases: 1,
  telefono: '5587654321',
  codigo: 'TLUPE234',
  estado: 'Pendiente',
}

/** Invitación que ya confirmó 3 personas. */
export const CONFIRMADOS: FilaInvitado = {
  nombre: 'Juan y Ana',
  pases: 3,
  codigo: 'JUANYANA',
  estado: 'Confirmado',
  asistentes: 3,
  nombres: 'Juan Ruiz\nAna Gómez\nSofía Ruiz',
  restricciones: 'Vegetariana',
  mensaje: '¡Felicidades!',
  fecha: new Date('2026-12-18T09:30:00-06:00'),
}

/** Invitación que respondió que no asiste. */
export const NO_ASISTE: FilaInvitado = {
  nombre: 'Familia Soto',
  pases: 2,
  codigo: 'HSKD7W3E',
  estado: 'No asiste',
  asistentes: 0,
  nombres: '',
  restricciones: '',
  mensaje: 'Los queremos mucho',
  fecha: new Date('2026-12-19T20:15:00-06:00'),
}

export const INVITADOS_BASE = [FAMILIA, TIA, CONFIRMADOS, NO_ASISTE]

export function filaInvitado(fila: FilaInvitado): Celda[] {
  return [
    fila.nombre,
    fila.pases,
    fila.telefono ?? '',
    fila.correo ?? '',
    fila.grupo ?? '',
    fila.enviada ?? '',
    fila.notas ?? '',
    fila.codigo ?? '',
    fila.link ?? '',
    '',
    fila.estado ?? '',
    fila.asistentes ?? '',
    fila.nombres ?? '',
    fila.restricciones ?? '',
    fila.mensaje ?? '',
    fila.fecha ?? '',
  ]
}

const ETIQUETA_HIPERVINCULO = /^=HYPERLINK\(".*",\s*"(.*)"\)$/

export class HojaFalsa {
  readonly nombre: string
  /** Valores por fila (índice 0 = fila 1 de la hoja). */
  readonly celdas: Celda[][] = []
  /** Fórmulas por celda, con clave "fila,columna" (1 = A). */
  readonly formulas = new Map<string, string>()
  /** Listas desplegables puestas con setDataValidation. */
  readonly listas: { fila: number; columna: number; numFilas: number; valores: string[]; permiteOtros: boolean }[] = []

  constructor(nombre: string, filas: Celda[][] = []) {
    this.nombre = nombre
    filas.forEach((fila, indice) => fila.forEach((valor, columna) => this.cargar(indice + 1, columna + 1, valor)))
  }

  /** Carga un valor tal cual, como si los novios lo hubieran escrito en una columna con formato de texto. */
  cargar(fila: number, columna: number, valor: Celda) {
    while (this.celdas.length < fila) this.celdas.push([])
    const renglon = this.celdas[fila - 1]
    while (renglon.length < columna) renglon.push('')
    renglon[columna - 1] = valor instanceof Date ? new Date(valor.getTime()) : valor
  }

  getName() {
    return this.nombre
  }

  getLastRow() {
    for (let fila = this.celdas.length; fila >= 1; fila--) {
      if ((this.celdas[fila - 1] ?? []).some((valor) => valor !== '')) return fila
    }
    return 0
  }

  /** Una plantilla recién subida tiene 1000 filas. */
  getMaxRows() {
    return 1000
  }

  /** Inserta una fila vacía después de `fila` y recorre las de abajo (no reescribe las referencias de las fórmulas). */
  insertRowAfter(fila: number) {
    this.celdas.splice(fila, 0, [])
    const recorridas = [...this.formulas].map(([clave, formula]): [string, string] => {
      const [f, c] = clave.split(',').map(Number)
      return [`${f > fila ? f + 1 : f},${c}`, formula]
    })
    this.formulas.clear()
    for (const [clave, formula] of recorridas) this.formulas.set(clave, formula)
    return this
  }

  getLastColumn() {
    return this.celdas.reduce((maximo, fila) => {
      let ultima = 0
      fila.forEach((valor, indice) => {
        if (valor !== '') ultima = indice + 1
      })
      return Math.max(maximo, ultima)
    }, 0)
  }

  getRange(fila: number, columna: number, numFilas = 1, numColumnas = 1) {
    if (![fila, columna, numFilas, numColumnas].every((n) => Number.isInteger(n) && n >= 1)) {
      throw new Error(`getRange(${fila}, ${columna}, ${numFilas}, ${numColumnas}): usa números enteros desde 1`)
    }
    return new RangoFalso(this, fila, columna, numFilas, numColumnas)
  }

  getDataRange() {
    return this.getRange(1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1))
  }

  appendRow(valores: Celda[]) {
    const fila = this.getLastRow() + 1
    valores.forEach((valor, indice) => this.escribir(fila, indice + 1, valor))
    return this
  }

  /** Valor de una celda (1 = A), como lo devolvería getValues. */
  leer(fila: number, columna: number): Celda {
    const valor = this.celdas[fila - 1]?.[columna - 1] ?? ''
    return valor instanceof Date ? new Date(valor.getTime()) : valor
  }

  /** Fila completa (1 = primera fila) con tantas columnas como el encabezado. */
  fila(numero: number): Celda[] {
    const ancho = Math.max(this.getLastColumn(), 1)
    return Array.from({ length: ancho }, (_, indice) => this.leer(numero, indice + 1))
  }

  formula(fila: number, columna: number): string | undefined {
    return this.formulas.get(`${fila},${columna}`)
  }

  escribir(fila: number, columna: number, valor: Celda) {
    while (this.celdas.length < fila) this.celdas.push([])
    const renglon = this.celdas[fila - 1]
    while (renglon.length < columna) renglon.push('')
    const clave = `${fila},${columna}`
    this.formulas.delete(clave)
    if (valor === null || valor === undefined) {
      renglon[columna - 1] = ''
    } else if (typeof valor === 'string' && valor.startsWith("'")) {
      renglon[columna - 1] = valor.slice(1)
    } else if (typeof valor === 'string' && /^[=+]/.test(valor)) {
      this.formulas.set(clave, valor)
      renglon[columna - 1] = ETIQUETA_HIPERVINCULO.exec(valor)?.[1] ?? '#ERROR!'
    } else if (typeof valor === 'string' && /^-?\d+(\.\d+)?$/.test(valor.trim())) {
      renglon[columna - 1] = Number(valor)
    } else {
      renglon[columna - 1] = valor instanceof Date ? new Date(valor.getTime()) : valor
    }
  }
}

export interface ListaFalsa {
  valores: string[]
  permiteOtros: boolean
}

export class RangoFalso {
  private readonly hoja: HojaFalsa
  private readonly fila: number
  private readonly columna: number
  private readonly numFilas: number
  private readonly numColumnas: number

  constructor(hoja: HojaFalsa, fila: number, columna: number, numFilas: number, numColumnas: number) {
    this.hoja = hoja
    this.fila = fila
    this.columna = columna
    this.numFilas = numFilas
    this.numColumnas = numColumnas
  }

  getValues(): Celda[][] {
    return Array.from({ length: this.numFilas }, (_, f) =>
      Array.from({ length: this.numColumnas }, (_, c) => this.hoja.leer(this.fila + f, this.columna + c)),
    )
  }

  getValue(): Celda {
    return this.hoja.leer(this.fila, this.columna)
  }

  setValues(valores: Celda[][]) {
    if (!Array.isArray(valores) || valores.length !== this.numFilas) {
      throw new Error(`setValues: el rango tiene ${this.numFilas} filas y los datos ${valores?.length}`)
    }
    valores.forEach((fila, f) => {
      if (!Array.isArray(fila) || fila.length !== this.numColumnas) {
        throw new Error(`setValues: el rango tiene ${this.numColumnas} columnas y los datos ${fila?.length}`)
      }
      fila.forEach((valor, c) => this.hoja.escribir(this.fila + f, this.columna + c, valor))
    })
    return this
  }

  setValue(valor: Celda) {
    for (let f = 0; f < this.numFilas; f++) {
      for (let c = 0; c < this.numColumnas; c++) this.hoja.escribir(this.fila + f, this.columna + c, valor)
    }
    return this
  }

  setDataValidation(regla: ListaFalsa) {
    this.hoja.listas.push({ fila: this.fila, columna: this.columna, numFilas: this.numFilas, ...regla })
    return this
  }

  setFormula(formula: string) {
    if (!formula.startsWith('=')) throw new Error('setFormula: la fórmula debe empezar con =')
    return this.setValue(formula)
  }
}

export class LibroFalso {
  readonly hojas = new Map<string, HojaFalsa>()
  /** Avisos pasajeros (toast) que se han mostrado. */
  readonly avisosPasajeros: string[] = []

  toast(mensaje: string) {
    this.avisosPasajeros.push(mensaje)
  }

  agregar(nombre: string, filas: Celda[][] = []) {
    const hoja = new HojaFalsa(nombre, filas)
    this.hojas.set(nombre, hoja)
    return hoja
  }

  getSheetByName(nombre: string) {
    return this.hojas.get(nombre) ?? null
  }

  insertSheet(nombre: string) {
    if (this.hojas.has(nombre)) throw new Error(`Ya existe una hoja llamada "${nombre}"`)
    return this.agregar(nombre)
  }

  getUrl() {
    return URL_HOJA
  }
}

export interface CorreoEnviado {
  to: string
  subject: string
  body: string
  [clave: string]: unknown
}

export interface PeticionHttp {
  url: string
  opciones: Record<string, unknown> | undefined
}

export interface RespuestaHttp {
  codigo: number
  texto: string
}

export interface OpcionesEntorno {
  invitados?: FilaInvitado[]
  propiedades?: Record<string, string>
  ahora?: string
  /** Filas de la hoja "Avisos" (sin encabezado). Sin esta opción la hoja no existe. */
  avisos?: Celda[][]
  /** Filas de la hoja "Envíos" (sin encabezado). Sin esta opción la hoja no existe. */
  envios?: Celda[][]
  /** Contenido de la hoja "Resumen". */
  resumen?: Celda[][]
}

type Funcion = (...args: unknown[]) => unknown

interface SalidaFalsa {
  getContent(): string
  getMimeType(): string
}

interface EstadoCandado {
  disponible: boolean
  retenido: boolean
  adquisiciones: number
}

function candadoFalso(estado: EstadoCandado) {
  return {
    tryLock() {
      if (!estado.disponible) return false
      estado.retenido = true
      estado.adquisiciones++
      return true
    },
    waitLock() {
      if (!estado.disponible) throw new Error('Lock timeout: another process was holding the lock for too long.')
      estado.retenido = true
      estado.adquisiciones++
    },
    releaseLock() {
      estado.retenido = false
    },
    hasLock: () => estado.retenido,
  }
}

export function crearEntorno(opciones: OpcionesEntorno = {}) {
  const libro = new LibroFalso()
  libro.agregar('Invitados', [ENCABEZADOS_INVITADOS, ...(opciones.invitados ?? INVITADOS_BASE).map(filaInvitado)])
  libro.agregar('Respuestas', [ENCABEZADOS_RESPUESTAS])
  libro.agregar('Resumen', opciones.resumen ?? [['Invitaciones', '']])
  if (opciones.avisos) libro.agregar('Avisos', [ENCABEZADOS_AVISOS, ...opciones.avisos])
  if (opciones.envios) libro.agregar('Envíos', [ENCABEZADOS_ENVIOS, ...opciones.envios])

  const correos: CorreoEnviado[] = []
  const peticiones: PeticionHttp[] = []
  /** Pausas de Utilities.sleep y cuántas peticiones HTTP iban al hacerlas. */
  const pausas: { milisegundos: number; trasPeticiones: number }[] = []
  const alertas: string[] = []
  const menus: { nombre: string; elementos: [string, string][] }[] = []
  const disparadores: { funcion: string; minutos: number }[] = []
  const candado = { disponible: true, retenido: false, adquisiciones: 0 }
  /** Candado del documento: evita dos tandas de envío a la vez sin frenar las respuestas de los invitados. */
  const candadoDocumento = { disponible: true, retenido: false, adquisiciones: 0 }
  const propiedades = new Map(Object.entries(opciones.propiedades ?? PROPIEDADES_COMPLETAS))
  /** CacheService falso: cada valor caduca según el reloj de las pruebas (control.ahora). */
  const cache = new Map<string, { valor: string; caduca: number }>()
  const control = {
    ahora: opciones.ahora ?? AHORA,
    cuotaCorreo: 100,
    /** Devuelve un mensaje para que sendEmail lance un error con él, o null para enviarlo. */
    fallaCorreo: (() => null) as (para: string) => string | null,
    /** Respuesta de UrlFetchApp.fetch; un Error hace que fetch lo lance. */
    respuestaHttp: (() => ({ codigo: 200, texto: '{"status":"success"}' })) as (
      peticion: PeticionHttp,
    ) => RespuestaHttp | Error,
    /** Botón que se elige en los diálogos de Sí/No. */
    respuestaDialogo: 'YES' as 'YES' | 'NO' | 'CLOSE',
    /** Se llama en cada pausa: sirve para adelantar el reloj o cambiar la hoja a media tanda. */
    alPausar: (() => {}) as (milisegundos: number) => void,
  }
  /** Preguntas de Sí/No que se han mostrado (las demás alertas van en `alertas`). */
  const preguntas: string[] = []

  const ui = {
    createMenu(nombre: string) {
      const menu = { nombre, elementos: [] as [string, string][] }
      const constructor = {
        addItem(etiqueta: string, funcion: string) {
          menu.elementos.push([etiqueta, funcion])
          return constructor
        },
        addSeparator() {
          return constructor
        },
        addToUi() {
          menus.push(menu)
        },
      }
      return constructor
    },
    ButtonSet: { OK: { botones: 'OK' }, OK_CANCEL: { botones: 'OK_CANCEL' }, YES_NO: { botones: 'YES_NO' } },
    Button: { OK: 'OK', CANCEL: 'CANCEL', YES: 'YES', NO: 'NO', CLOSE: 'CLOSE' },
    alert(...args: unknown[]) {
      const texto = args.filter((arg) => typeof arg === 'string').join('\n')
      if (args.includes(ui.ButtonSet.YES_NO)) {
        preguntas.push(texto)
        return control.respuestaDialogo
      }
      alertas.push(texto)
      return 'OK'
    },
  }

  const servicios: Record<string, unknown> = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => libro,
      getUi: () => ui,
      flush: () => {},
      newDataValidation() {
        const regla: ListaFalsa = { valores: [], permiteOtros: true }
        const constructor = {
          requireValueInList(valores: string[]) {
            regla.valores = [...valores]
            return constructor
          },
          setAllowInvalid(permite: boolean) {
            regla.permiteOtros = permite
            return constructor
          },
          setHelpText: () => constructor,
          build: () => regla,
        }
        return constructor
      },
    },
    MailApp: {
      sendEmail(opcionesCorreo: unknown) {
        if (typeof opcionesCorreo !== 'object' || opcionesCorreo === null) {
          throw new Error('Usa MailApp.sendEmail({ to, subject, body })')
        }
        const correo = opcionesCorreo as CorreoEnviado
        const error = control.fallaCorreo(correo.to)
        if (error) throw new Error(error)
        if (control.cuotaCorreo < 1) throw new Error('Service invoked too many times for one day: email.')
        control.cuotaCorreo--
        correos.push({ ...correo })
      },
      getRemainingDailyQuota: () => control.cuotaCorreo,
    },
    UrlFetchApp: {
      fetch(url: string, opcionesFetch?: Record<string, unknown>) {
        const peticion = { url, opciones: opcionesFetch }
        peticiones.push(peticion)
        const respuesta = control.respuestaHttp(peticion)
        if (respuesta instanceof Error) throw respuesta
        return { getResponseCode: () => respuesta.codigo, getContentText: () => respuesta.texto }
      },
    },
    PropertiesService: {
      getScriptProperties() {
        const almacen = {
          getProperty: (clave: string) => propiedades.get(clave) ?? null,
          setProperty(clave: string, valor: string) {
            propiedades.set(clave, String(valor))
            return almacen
          },
          deleteProperty(clave: string) {
            propiedades.delete(clave)
            return almacen
          },
          getProperties: () => Object.fromEntries(propiedades),
        }
        return almacen
      },
    },
    LockService: {
      getScriptLock: () => candadoFalso(candado),
      getDocumentLock: () => candadoFalso(candadoDocumento),
    },
    CacheService: {
      getScriptCache: () => ({
        get(clave: string) {
          const guardado = cache.get(clave)
          if (!guardado) return null
          if (Date.parse(control.ahora) >= guardado.caduca) {
            cache.delete(clave)
            return null
          }
          return guardado.valor
        },
        /** Como el real: sin segundos caduca a los 600 s; el máximo es 21 600 s (6 h). */
        put(clave: string, valor: string, segundos = 600) {
          const vigencia = Math.min(Math.max(Number(segundos) || 600, 1), 21600)
          cache.set(clave, { valor: String(valor), caduca: Date.parse(control.ahora) + vigencia * 1000 })
        },
        remove(clave: string) {
          cache.delete(clave)
        },
      }),
    },
    Utilities: {
      getUuid: () => randomUUID(),
      sleep(milisegundos: number) {
        // Se anota cuántas peticiones iban, para saber entre cuáles se hizo la pausa.
        pausas.push({ milisegundos, trasPeticiones: peticiones.length })
        control.alPausar(milisegundos)
      },
    },
    ContentService: {
      MimeType: { JSON: 'application/json', TEXT: 'text/plain' },
      createTextOutput(texto = ''): SalidaFalsa & { setMimeType(tipo: string): SalidaFalsa } {
        let mime = 'text/plain'
        const salida = {
          getContent: () => texto,
          getMimeType: () => mime,
          setMimeType(tipo: string) {
            mime = tipo
            return salida
          },
        }
        return salida
      },
    },
    ScriptApp: {
      newTrigger(funcion: string) {
        const disparador = { funcion, minutos: 0 }
        const constructor = {
          timeBased: () => constructor,
          everyMinutes(minutos: number) {
            disparador.minutos = minutos
            return constructor
          },
          create() {
            disparadores.push(disparador)
            return { getHandlerFunction: () => funcion }
          },
        }
        return constructor
      },
      getProjectTriggers: () => disparadores.map((d) => ({ getHandlerFunction: () => d.funcion, original: d })),
      deleteTrigger(disparador: { original: { funcion: string; minutos: number } }) {
        const indice = disparadores.indexOf(disparador.original)
        if (indice >= 0) disparadores.splice(indice, 1)
      },
    },
    console: { log() {}, info() {}, warn() {}, error() {} },
    Date,
  }

  const contexto = vm.createContext(servicios)
  const archivos = readdirSync(DIRECTORIO_CODIGO)
    .filter((archivo) => archivo.endsWith('.js'))
    .sort()
  for (const archivo of archivos) {
    vm.runInContext(readFileSync(join(DIRECTORIO_CODIGO, archivo), 'utf8'), contexto, { filename: archivo })
  }
  const global = contexto as Record<string, unknown>
  // El reloj del código: Utilidades.js declara `function ahora()`; aquí se fija para las pruebas.
  global.ahora = () => new Date(control.ahora)

  function funcion(nombre: string): Funcion {
    const valor = global[nombre]
    if (typeof valor !== 'function') throw new Error(`El código no declara la función global ${nombre}()`)
    return valor as Funcion
  }

  function leerSalida(salida: unknown) {
    const s = salida as SalidaFalsa
    return { cuerpo: JSON.parse(s.getContent()) as Record<string, unknown>, tipo: s.getMimeType() }
  }

  return {
    libro,
    hoja: (nombre: string) => {
      const hoja = libro.getSheetByName(nombre)
      if (!hoja) throw new Error(`No existe la hoja "${nombre}"`)
      return hoja
    },
    correos,
    peticiones,
    pausas,
    alertas,
    preguntas,
    menus,
    disparadores,
    candado,
    candadoDocumento,
    control,
    propiedades,
    cache,
    archivos,
    /** doGet con esos parámetros; devuelve el JSON y su tipo MIME. */
    get(parametros: Record<string, string>) {
      return leerSalida(funcion('doGet')({ parameter: parametros, parameters: {} }))
    },
    /** doPost como lo manda el sitio (text/plain con JSON); acepta un texto crudo. */
    post(cuerpo: unknown) {
      const contents = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
      return leerSalida(
        funcion('doPost')({ parameter: {}, postData: { contents, type: 'text/plain', length: contents.length } }),
      )
    },
    llamar(nombre: string, ...args: unknown[]) {
      return funcion(nombre)(...args)
    },
  }
}

export type Entorno = ReturnType<typeof crearEntorno>

/** Datos que una petición manda en el cuerpo (como los WhatsApp de TextMeBot). */
export function datosDe(peticion: PeticionHttp): Record<string, unknown> {
  return { ...(peticion.opciones?.payload as Record<string, unknown> | undefined) }
}

/** Fila de "Invitados" que tiene ese código (1 = encabezado). */
export function filaConCodigo(entorno: Entorno, codigo: string) {
  const hoja = entorno.hoja('Invitados')
  for (let fila = 2; fila <= hoja.getLastRow(); fila++) {
    if (hoja.leer(fila, COL.codigo) === codigo) return fila
  }
  throw new Error(`No hay fila con el código ${codigo}`)
}
