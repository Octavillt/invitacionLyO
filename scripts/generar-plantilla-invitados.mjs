/**
 * Genera docs/plantilla-invitados.xlsx: la hoja de cálculo de invitados que
 * los novios subirán a Google Sheets y llenarán. Las columnas H a P y las
 * hojas "Respuestas" y "Resumen" las usa después el backend (Apps Script),
 * así que los nombres de columnas y hojas no pueden variar.
 *
 * Uso: pnpm plantilla
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'

const ARCHIVO_SALIDA = resolve(dirname(fileURLToPath(import.meta.url)), '../docs/plantilla-invitados.xlsx')

/** Colores de la paleta de la invitación (en ARGB que entiende exceljs). */
const AZUL = 'FF264A6E'
const GRIS_TEXTO = 'FF3E4750'
const RELLENO_NOVIOS = 'FFCFE6F6' // cielo claro: columnas A a G
const RELLENO_SISTEMA = 'FFE6EAEE' // gris claro: lo llena el sistema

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

const ENCABEZADOS_INVITADOS = [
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

const ENCABEZADOS_RESPUESTAS = [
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

const INSTRUCCIONES = [
  '1) Cómo subirla: en Google Drive, toca "Nuevo" → "Subir archivo" y elige este archivo; luego ábrelo con Hojas de cálculo de Google y usa Archivo → "Guardar como Hojas de cálculo de Google".',
  '2) Una fila por invitación (una familia, una pareja o una persona). "Nombre en la invitación" se escribe tal como debe aparecer en la invitación: "Familia Pérez López", "Juan y Ana", "Tía Lupe".',
  '3) "Pases": cuántos lugares tiene esa invitación (de 1 a 20).',
  '4) "Teléfono (WhatsApp)": 10 dígitos, sin espacios ni guiones (ej. 5512345678); lo usamos para enviarles la invitación por WhatsApp.',
  '5) "Correo", "Grupo" y "Notas" son opcionales; "Notas" es solo para ustedes.',
  '6) "Invitación enviada": se marca sola si la mandan desde el menú Invitación; si la mandan por su cuenta, márquenla en "Sí".',
  '7) Las columnas H a P (Código, Link personal, Enviar por WhatsApp, Estado, Asistentes…) y la hoja "Respuestas" las llena el sistema: no las modifiques.',
  '8) La hoja "Resumen" se calcula sola.',
]

/** Primera fila con espacio para datos: debajo del encabezado fijo. */
const FILA_INICIO_DATOS = 2
/** Última fila que queda preparada con validaciones y formatos. */
const FILA_FIN_DATOS = 1000

/** Encabezado de una columna que llenan los novios (A a G). */
const estiloEncabezadoNovios = () => ({
  font: { bold: true, color: { argb: AZUL } },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: RELLENO_NOVIOS } },
  alignment: { vertical: 'middle', wrapText: true },
})

/** Encabezado de una columna que llena el sistema (H a P, y Respuestas). */
const estiloEncabezadoSistema = () => ({
  font: { italic: true, color: { argb: GRIS_TEXTO } },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: RELLENO_SISTEMA } },
  alignment: { vertical: 'middle', wrapText: true },
})

/** Etiqueta o título de la hoja "Resumen". */
const estiloTituloResumen = () => ({ font: { bold: true, color: { argb: AZUL } } })

/** Escribe la fila 1 de encabezados con el estilo que corresponde a cada columna. */
function fijarEncabezados(hoja, encabezados, estilo) {
  const fila = hoja.getRow(1)
  encabezados.forEach((texto, indice) => {
    const celda = fila.getCell(indice + 1)
    celda.value = texto
    celda.style = estilo(indice)
  })
  fila.height = 30
}

/** Hoja "Invitados": una fila por invitación; A a G las llenan los novios. */
function hojaInvitados(libro) {
  const hoja = libro.addWorksheet('Invitados')
  hoja.views = [{ state: 'frozen', ySplit: 1 }]
  hoja.autoFilter = 'A1:P1'
  fijarEncabezados(hoja, ENCABEZADOS_INVITADOS, (indice) =>
    indice < 7 ? estiloEncabezadoNovios() : estiloEncabezadoSistema(),
  )

  const anchos = [30, 8, 18, 28, 24, 18, 30, 12, 34, 20, 14, 12, 34, 26, 34, 18]
  anchos.forEach((ancho, indice) => {
    hoja.getColumn(indice + 1).width = ancho
  })

  // Teléfono (C) y código (H) como texto: no pierden dígitos ni ceros.
  hoja.getColumn(3).numFmt = '@'
  hoja.getColumn(8).numFmt = '@'

  hoja.getCell('H1').note = 'Columnas H a P: las llena el sistema, no las modifiques'

  const validaciones = {
    B: {
      type: 'whole',
      operator: 'between',
      allowBlank: true,
      formulae: [1, 20],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Pases no válidos',
      error: 'Escribe un número entero entre 1 y 20.',
    },
    E: {
      type: 'list',
      allowBlank: true,
      formulae: [`"${GRUPOS.join(',')}"`],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Grupo no válido',
      error: 'Elige un grupo de la lista desplegable.',
    },
    F: {
      type: 'list',
      allowBlank: true,
      formulae: ['"Sí,No"'],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Valor no válido',
      error: 'Elige "Sí" o "No" de la lista desplegable.',
    },
    K: {
      type: 'list',
      allowBlank: true,
      formulae: ['"Pendiente,Confirmado,No asiste"'],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Estado no válido',
      error: 'Elige un estado de la lista desplegable.',
    },
  }
  for (const [columna, validacion] of Object.entries(validaciones)) {
    for (let fila = FILA_INICIO_DATOS; fila <= FILA_FIN_DATOS; fila++) {
      hoja.getCell(`${columna}${fila}`).dataValidation = validacion
    }
  }
  return hoja
}

/** Hoja "Respuestas": la llena el sistema con cada confirmación recibida. */
function hojaRespuestas(libro) {
  const hoja = libro.addWorksheet('Respuestas')
  hoja.views = [{ state: 'frozen', ySplit: 1 }]
  fijarEncabezados(hoja, ENCABEZADOS_RESPUESTAS, () => estiloEncabezadoSistema())
  const anchos = [20, 12, 30, 12, 12, 34, 26, 34, 14]
  anchos.forEach((ancho, indice) => {
    hoja.getColumn(indice + 1).width = ancho
  })
  return hoja
}

/** Hoja "Resumen": totales y desglose por grupo, calculados con fórmulas. */
function hojaResumen(libro) {
  const hoja = libro.addWorksheet('Resumen')

  const totales = [
    ['Invitaciones', 'COUNTA(Invitados!A2:A1000)'],
    ['Lugares reservados', 'SUM(Invitados!B2:B1000)'],
    ['Invitaciones enviadas', 'COUNTIF(Invitados!F2:F1000,"Sí")'],
    ['Confirmadas', 'COUNTIF(Invitados!K2:K1000,"Confirmado")'],
    ['Personas confirmadas', 'SUMIF(Invitados!K2:K1000,"Confirmado",Invitados!L2:L1000)'],
    ['No asistirán', 'COUNTIF(Invitados!K2:K1000,"No asiste")'],
  ]
  totales.forEach(([etiqueta, formula], indice) => {
    const fila = hoja.getRow(indice + 1)
    fila.getCell(1).value = etiqueta
    fila.getCell(1).style = estiloTituloResumen()
    fila.getCell(2).value = { formula }
  })

  // Pendientes = Invitaciones − Confirmadas − No asistirán (celdas de la columna B).
  const fila = (etiqueta) => totales.findIndex(([nombre]) => nombre === etiqueta) + 1
  const pendientes = hoja.getRow(totales.length + 1)
  pendientes.getCell(1).value = 'Pendientes de responder'
  pendientes.getCell(1).style = estiloTituloResumen()
  pendientes.getCell(2).value = {
    formula: `B${fila('Invitaciones')}-B${fila('Confirmadas')}-B${fila('No asistirán')}`,
  }

  // Una fila en blanco y el desglose por grupo.
  const titulo = hoja.getRow(totales.length + 3)
  titulo.getCell(1).value = 'Por grupo'
  titulo.getCell(1).style = { font: { bold: true, size: 13, color: { argb: AZUL } } }

  const filaEncabezados = hoja.getRow(totales.length + 4)
  const encabezados = ['Grupo', 'Invitaciones', 'Lugares', 'Personas confirmadas']
  encabezados.forEach((texto, indice) => {
    const celda = filaEncabezados.getCell(indice + 1)
    celda.value = texto
    celda.style = estiloTituloResumen()
  })

  GRUPOS.forEach((grupo, indice) => {
    const numeroFila = totales.length + 5 + indice
    const fila = hoja.getRow(numeroFila)
    fila.getCell(1).value = grupo
    fila.getCell(2).value = { formula: `COUNTIF(Invitados!E2:E1000,A${numeroFila})` }
    fila.getCell(3).value = { formula: `SUMIF(Invitados!E2:E1000,A${numeroFila},Invitados!B2:B1000)` }
    fila.getCell(4).value = {
      formula: `SUMIFS(Invitados!L2:L1000,Invitados!E2:E1000,A${numeroFila},Invitados!K2:K1000,"Confirmado")`,
    }
  })

  const anchos = [26, 18, 18, 22]
  anchos.forEach((ancho, indice) => {
    hoja.getColumn(indice + 1).width = ancho
  })
  return hoja
}

/** Hoja "Instrucciones": cómo llenar y subir la plantilla, una idea por fila. */
function hojaInstrucciones(libro) {
  const hoja = libro.addWorksheet('Instrucciones')
  hoja.getColumn(1).width = 110
  INSTRUCCIONES.forEach((texto, indice) => {
    const celda = hoja.getRow(indice + 1).getCell(1)
    celda.value = texto
    celda.alignment = { wrapText: true, vertical: 'top' }
  })
  return hoja
}

const libro = new ExcelJS.Workbook()
hojaInvitados(libro)
hojaRespuestas(libro)
hojaResumen(libro)
hojaInstrucciones(libro)

await libro.xlsx.writeFile(ARCHIVO_SALIDA)
console.log(`Plantilla de invitados generada en ${ARCHIVO_SALIDA}`)
