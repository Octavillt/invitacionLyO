import type { Evento } from '../config/evento'

const CRLF = '\r\n'
const MS_POR_HORA = 3_600_000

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

/** Dobla las líneas largas de ICS en segmentos de 75 octetos o menos. */
function doblarLinea(linea: string): string {
  if (linea.length <= 74) return linea
  const segmentos: string[] = [linea.slice(0, 74)]
  let resto = linea.slice(74)
  while (resto.length > 0) {
    segmentos.push(` ${resto.slice(0, 73)}`)
    resto = resto.slice(73)
  }
  return segmentos.join(CRLF)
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
  URL.revokeObjectURL(url)
}
