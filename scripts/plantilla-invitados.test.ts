// @vitest-environment node
import { resolve } from 'node:path'
import ExcelJS from 'exceljs'
import { beforeAll, describe, expect, it } from 'vitest'

const ARCHIVO = resolve(__dirname, '../docs/plantilla-invitados.xlsx')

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

const libro = new ExcelJS.Workbook()
const encabezados = (hoja: ExcelJS.Worksheet) =>
  (hoja.getRow(1).values as unknown[]).slice(1).map((v) => String(v ?? '').trim())
const formula = (celda: ExcelJS.Cell) => (celda.formula ?? '').replaceAll(' ', '')

describe('docs/plantilla-invitados.xlsx', () => {
  beforeAll(async () => {
    await libro.xlsx.readFile(ARCHIVO)
  })

  it('tiene las hojas Invitados, Respuestas, Resumen e Instrucciones, en ese orden', () => {
    expect(libro.worksheets.map((h) => h.name)).toEqual(['Invitados', 'Respuestas', 'Resumen', 'Instrucciones'])
  })

  it('Invitados: encabezados exactos, fila 1 fija y sin datos de personas', () => {
    const hoja = libro.getWorksheet('Invitados') as ExcelJS.Worksheet
    expect(encabezados(hoja)).toEqual(ENCABEZADOS_INVITADOS)
    expect(hoja.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 })
    expect(hoja.actualRowCount).toBe(1) // el repo es público: la plantilla va vacía
  })

  it('Invitados: validaciones de pases, grupo, enviada y estado', () => {
    const hoja = libro.getWorksheet('Invitados') as ExcelJS.Worksheet
    for (const fila of [2, 500]) {
      const pases = hoja.getCell(`B${fila}`).dataValidation
      expect(pases).toMatchObject({ type: 'whole', operator: 'between' })
      expect(pases.formulae?.map(String)).toEqual(['1', '20'])

      const grupo = hoja.getCell(`E${fila}`).dataValidation
      expect(grupo.type).toBe('list')
      expect(String(grupo.formulae?.[0])).toBe(`"${GRUPOS.join(',')}"`)

      expect(String(hoja.getCell(`F${fila}`).dataValidation.formulae?.[0])).toBe('"Sí,No"')
      expect(String(hoja.getCell(`K${fila}`).dataValidation.formulae?.[0])).toBe('"Pendiente,Confirmado,No asiste"')
    }
  })

  it('Invitados: teléfono y código como texto (no pierden dígitos)', () => {
    const hoja = libro.getWorksheet('Invitados') as ExcelJS.Worksheet
    expect(hoja.getColumn(3).numFmt).toBe('@')
    expect(hoja.getColumn(8).numFmt).toBe('@')
  })

  it('Respuestas: encabezados exactos', () => {
    expect(encabezados(libro.getWorksheet('Respuestas') as ExcelJS.Worksheet)).toEqual(ENCABEZADOS_RESPUESTAS)
  })

  it('Resumen: totales con fórmulas sobre Invitados', () => {
    const hoja = libro.getWorksheet('Resumen') as ExcelJS.Worksheet
    const porEtiqueta = new Map<string, ExcelJS.Cell>()
    hoja.eachRow((fila) => porEtiqueta.set(String(fila.getCell(1).value ?? '').trim(), fila.getCell(2)))

    const esperadas: Record<string, string> = {
      Invitaciones: 'COUNTA(Invitados!A2:A1000)',
      'Lugares reservados': 'SUM(Invitados!B2:B1000)',
      'Invitaciones enviadas': 'COUNTIF(Invitados!F2:F1000,"Sí")',
      Confirmadas: 'COUNTIF(Invitados!K2:K1000,"Confirmado")',
      'Personas confirmadas': 'SUMIF(Invitados!K2:K1000,"Confirmado",Invitados!L2:L1000)',
      'No asistirán': 'COUNTIF(Invitados!K2:K1000,"No asiste")',
    }
    for (const [etiqueta, esperada] of Object.entries(esperadas)) {
      const celda = porEtiqueta.get(etiqueta)
      expect(celda, etiqueta).toBeDefined()
      expect(formula(celda as ExcelJS.Cell), etiqueta).toBe(esperada.replaceAll(' ', ''))
    }
    expect(formula(porEtiqueta.get('Pendientes de responder') as ExcelJS.Cell)).not.toBe('')

    // Desglose por grupo: una fila por cada grupo de la lista.
    for (const grupo of GRUPOS) {
      const celda = porEtiqueta.get(grupo)
      expect(celda, grupo).toBeDefined()
      expect(formula(celda as ExcelJS.Cell), grupo).toContain('Invitados!E2:E1000')
    }
  })

  it('Instrucciones: explica cómo llenarla e importarla a Google Sheets', () => {
    const hoja = libro.getWorksheet('Instrucciones') as ExcelJS.Worksheet
    const texto: string[] = []
    hoja.eachRow((fila) => fila.eachCell((celda) => texto.push(String(celda.value ?? ''))))
    const todo = texto.join('\n')
    expect(todo).toContain('Nombre en la invitación')
    expect(todo).toContain('Google')
    expect(todo).toMatch(/no (las )?modifiques|no (las )?edites/i)
  })
})
