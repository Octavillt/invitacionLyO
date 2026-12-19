import { afterEach, describe, expect, it, vi } from 'vitest'
import { evento } from '../config/evento'
import { descargarIcs, generarIcs, resumenEvento, urlGoogleCalendar } from './calendario'

// 2027-02-19 18:00 en el centro de México (UTC-6) = 00:00 UTC del día 20; dura 7 horas.
const INICIO_UTC = '20270220T000000Z'
const FIN_UTC = '20270220T070000Z'

const octetos = (texto: string) => new TextEncoder().encode(texto).length

describe('urlGoogleCalendar', () => {
  it('usa la plantilla de Google Calendar con fechas en UTC', () => {
    const url = new URL(urlGoogleCalendar(evento))
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
    expect(url.searchParams.get('text')).toBe(resumenEvento(evento))
    expect(url.searchParams.get('dates')).toBe(`${INICIO_UTC}/${FIN_UTC}`)
    expect(url.searchParams.get('location')).toContain(evento.ceremonia.lugar)
  })
})

describe('generarIcs', () => {
  const ics = generarIcs(evento)
  const lineasFisicas = ics.split('\r\n')
  // Al desdoblar (RFC 5545 §3.1) se recupera cada propiedad completa.
  const desdoblado = ics.replaceAll(/\r\n[ \t]/g, '')

  it('es un VCALENDAR con un VEVENT y termina en CRLF', () => {
    expect(lineasFisicas[0]).toBe('BEGIN:VCALENDAR')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(desdoblado).toContain('\r\nBEGIN:VEVENT\r\n')
    expect(desdoblado).toContain('\r\nEND:VEVENT\r\n')
  })

  it('no tiene saltos de línea sueltos (solo CRLF)', () => {
    expect(ics.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
  })

  it('incluye inicio, fin, resumen, UID y DTSTAMP', () => {
    expect(desdoblado).toContain(`\r\nDTSTART:${INICIO_UTC}\r\n`)
    expect(desdoblado).toContain(`\r\nDTEND:${FIN_UTC}\r\n`)
    expect(desdoblado).toContain('\r\nSUMMARY:Boda Leslie & Octavio\r\n')
    expect(desdoblado).toMatch(/\r\nUID:[^\r\n]+\r\n/)
    expect(desdoblado).toMatch(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/)
  })

  it('el lugar es la ceremonia y sus comas van escapadas', () => {
    const lugar = /\r\nLOCATION:([^\r\n]*)\r\n/.exec(desdoblado)?.[1] ?? ''
    expect(lugar.startsWith('Parroquia del Señor de la Misericordia')).toBe(true)
    expect(lugar).not.toMatch(/(^|[^\\]),/)
  })

  it('ninguna línea física pasa de 75 octetos (los acentos ocupan 2 octetos en UTF-8)', () => {
    const largas = lineasFisicas.filter((linea) => octetos(linea) > 75)
    expect(largas).toEqual([])
  })
})

describe('descargarIcs', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('descarga "boda-lyo.ics" como text/calendar y libera la URL después, no en el mismo instante', async () => {
    vi.useFakeTimers()
    const crear = vi.fn<(blob: Blob) => string>(() => 'blob:prueba')
    const revocar = vi.fn<(url: string) => void>()
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: revocar })
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('boda-lyo.ics')
      expect(this.href).toBe('blob:prueba')
    })

    descargarIcs(evento)

    expect(clic).toHaveBeenCalledTimes(1)
    const blob = crear.mock.calls[0][0]
    expect(blob.type).toContain('text/calendar')
    expect(await blob.text()).toContain(`DTSTART:${INICIO_UTC}`)
    // Safari y Firefox cancelan la descarga si la URL se revoca en el mismo tick del clic.
    expect(revocar).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revocar).toHaveBeenCalledWith('blob:prueba')
  })
})
