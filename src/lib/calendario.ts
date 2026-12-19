import type { Evento } from '../config/evento'

const CRLF = '\r\n'
const MS_POR_HORA = 3_600_000
const CODIFICADOR = new TextEncoder()

/** Formatea una fecha como marca de tiempo UTC: AAAAMMDDTHHMMSSZ. */
function formatoUtc(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  return (
    `${fecha.getUTCFullYear()}${dos(fecha.getUTCMonth() + 1)}${dos(fecha.getUTCDate())}` +
    `T${dos(fecha.getUTCHours())}${dos(fecha.getUTCMinutes())}${dos(fecha.getUTCSeconds())}Z`
  )
}

/** Escapa los caracteres especiales de los textos en ICS (coma, punto y coma, saltos). */
function escaparIcs(texto: string): string {
  return texto
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll(/\r?\n/g, '\\n')
}

/** Octetos UTF-8 de un texto (RFC 5545 mide sus líneas en octetos, no en caracteres). */
function octetos(texto: string): number {
  return CODIFICADOR.encode(texto).length
}

/**
 * Dobla las líneas largas de ICS en líneas físicas de 75 octetos o menos
 * (RFC 5545 §3.1), sin partir ningún carácter: recorre la línea por puntos
 * de código y mide cada uno en octetos UTF-8.
 */
function doblarLinea(linea: string): string {
  if (octetos(linea) <= 75) return linea
  const fisicas: string[] = []
  let actual = ''
  let octetosActual = 0
  for (const caracter of linea) {
    const ancho = octetos(caracter)
    // La primera línea física llega a 75 octetos; las siguientes empiezan con
    // un espacio de plegado y cortan en 74 para no pasar de 75 en total.
    if (octetosActual + ancho > (fisicas.length === 0 ? 75 : 74)) {
      fisicas.push(actual)
      actual = ''
      octetosActual = 0
    }
    actual += caracter
    octetosActual += ancho
  }
  fisicas.push(actual)
  return fisicas.map((fisica, indice) => (indice === 0 ? fisica : ` ${fisica}`)).join(CRLF)
}

/** Fecha de inicio y fin del evento según la configuración. */
function rangoFechas(datos: Evento): { inicio: Date; fin: Date } {
  const inicio = new Date(datos.fecha)
  const fin = new Date(inicio.getTime() + datos.duracionHoras * MS_POR_HORA)
  return { inicio, fin }
}

/** Resumen corto del evento para los calendarios: "Boda L & O". */
export function resumenEvento(datos: Evento): string {
  return `Boda ${datos.novios.nombres}`
}

/** URL "Agregar a Google Calendar" con inicio, fin y lugar del evento. */
export function urlGoogleCalendar(datos: Evento): string {
  const { inicio, fin } = rangoFechas(datos)
  const parametros = new URLSearchParams({
    action: 'TEMPLATE',
    text: resumenEvento(datos),
    dates: `${formatoUtc(inicio)}/${formatoUtc(fin)}`,
    details: `Acompáñanos a celebrar nuestra boda · ${datos.fechaTexto}`,
    location: `${datos.ceremonia.lugar}, ${datos.ceremonia.direccion}`,
  })
  return `https://calendar.google.com/calendar/render?${parametros.toString()}`
}

/** Genera el contenido completo de un archivo .ics para el evento. */
export function generarIcs(datos: Evento): string {
  const { inicio, fin } = rangoFechas(datos)
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//invitacionLyO//Invitación de boda//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:boda-lyo-${formatoUtc(inicio)}@invitacionlyo`,
    `DTSTAMP:${formatoUtc(new Date())}`,
    `DTSTART:${formatoUtc(inicio)}`,
    `DTEND:${formatoUtc(fin)}`,
    `SUMMARY:${escaparIcs(resumenEvento(datos))}`,
    `LOCATION:${escaparIcs(`${datos.ceremonia.lugar}, ${datos.ceremonia.direccion}`)}`,
    `DESCRIPTION:${escaparIcs(`Acompáñanos a celebrar nuestra boda · ${datos.fechaTexto}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lineas.map(doblarLinea).join(CRLF) + CRLF
}

/** Crea un Blob con el .ics y lo descarga como "boda-lyo.ics". */
export function descargarIcs(datos: Evento): void {
  const blob = new Blob([generarIcs(datos)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'boda-lyo.ics'
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  // Safari y Firefox cancelan la descarga si la URL se revoca en el mismo
  // instante del clic; se libera un momento después.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
