import type { EstadoInvitacion } from '../lib/api'
import type { InvitadoPanel } from '../lib/apiPanel'
import { evento } from '../config/evento'

export type FiltroEstado = 'todos' | EstadoInvitacion

export interface Filtros {
  estado: FiltroEstado
  /** '' = todos los grupos. */
  grupo: string
  texto: string
}

export interface Totales {
  invitaciones: number
  enviadas: number
  lugares: number
  /** Invitaciones confirmadas. */
  confirmadas: number
  /** Personas que asistirán. */
  personas: number
  noAsisten: number
  pendientes: number
  lugaresPendientes: number
}

export function calcularTotales(invitados: readonly InvitadoPanel[]): Totales {
  const totales: Totales = {
    invitaciones: 0,
    enviadas: 0,
    lugares: 0,
    confirmadas: 0,
    personas: 0,
    noAsisten: 0,
    pendientes: 0,
    lugaresPendientes: 0,
  }
  for (const invitado of invitados) {
    totales.invitaciones++
    totales.lugares += invitado.pases
    if (invitado.enviada) totales.enviadas++
    if (invitado.estado === 'confirmado') {
      totales.confirmadas++
      totales.personas += invitado.asistentes
    } else if (invitado.estado === 'no_asiste') {
      totales.noAsisten++
    } else {
      totales.pendientes++
      totales.lugaresPendientes += invitado.pases
    }
  }
  return totales
}

export function contarPorEstado(invitados: readonly InvitadoPanel[]): Record<FiltroEstado, number> {
  const cuenta: Record<FiltroEstado, number> = { todos: invitados.length, confirmado: 0, no_asiste: 0, pendiente: 0 }
  for (const invitado of invitados) cuenta[invitado.estado]++
  return cuenta
}

export function listarGrupos(invitados: readonly InvitadoPanel[]): string[] {
  const grupos = new Set(invitados.map((invitado) => invitado.grupo.trim()).filter(Boolean))
  return [...grupos].sort((a, b) => a.localeCompare(b, 'es-MX'))
}

/** Minúsculas y sin acentos, para buscar "nunez" y encontrar "Núñez". */
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filtrarInvitados(invitados: readonly InvitadoPanel[], filtros: Filtros): InvitadoPanel[] {
  const buscado = normalizar(filtros.texto)
  return invitados.filter(
    (invitado) =>
      (filtros.estado === 'todos' || invitado.estado === filtros.estado) &&
      (filtros.grupo === '' || invitado.grupo.trim() === filtros.grupo) &&
      (buscado === '' || [invitado.nombre, ...invitado.nombres].some((nombre) => normalizar(nombre).includes(buscado))),
  )
}

export function listarRestricciones(invitados: readonly InvitadoPanel[]): { nombre: string; texto: string }[] {
  return invitados
    .filter((invitado) => invitado.estado === 'confirmado' && invitado.restricciones.trim() !== '')
    .map((invitado) => ({ nombre: invitado.nombre, texto: invitado.restricciones }))
}

export function listarMensajes(invitados: readonly InvitadoPanel[]): { nombre: string; texto: string; fecha: string }[] {
  const momento = (fecha: string) => Date.parse(fecha) || 0
  return invitados
    .filter((invitado) => invitado.mensaje.trim() !== '')
    .map((invitado) => ({ nombre: invitado.nombre, texto: invitado.mensaje, fecha: invitado.fecha }))
    .sort((a, b) => momento(b.fecha) - momento(a.fecha))
}

/** Número para wa.me: 52 + 10 dígitos; '' si no es válido (misma regla que la hoja, Menu.js). */
export function numeroWhatsApp(telefono: string): string {
  const digitos = telefono.replace(/\D/g, '')
  if (digitos.length === 10) return '52' + digitos
  if (digitos.length === 12 && digitos.startsWith('52')) return digitos
  return ''
}

export function mensajeRecordatorio(invitado: Pick<InvitadoPanel, 'nombre' | 'pases' | 'link'>): string {
  const varios = invitado.pases > 1
  const fecha = evento.confirmacion.fechaLimiteTexto
  return varios
    ? `¡Hola, ${invitado.nombre}! Les recordamos que pueden confirmar su asistencia a nuestra boda hasta el ${fecha} ` +
        `desde su invitación: ${invitado.link} ¡Nos encantará verlos! Leslie y Octavio`
    : `¡Hola, ${invitado.nombre}! Te recordamos que puedes confirmar tu asistencia a nuestra boda hasta el ${fecha} ` +
        `desde tu invitación: ${invitado.link} ¡Nos encantará verte! Leslie y Octavio`
}

/** Link de wa.me con el recordatorio; null si ya respondió, no tiene teléfono válido o no tiene link. */
export function enlaceRecordatorio(invitado: InvitadoPanel): string | null {
  const numero = numeroWhatsApp(invitado.telefono)
  if (invitado.estado !== 'pendiente' || numero === '' || invitado.link === '') return null
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensajeRecordatorio(invitado))}`
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Partes de la fecha en hora del centro de México (UTC−6 todo el año). */
function enMexico(momento: number) {
  const local = new Date(momento - 6 * 60 * 60 * 1000)
  return {
    anio: local.getUTCFullYear(),
    mes: local.getUTCMonth(),
    dia: local.getUTCDate(),
    hora: local.getUTCHours(),
    minuto: local.getUTCMinutes(),
  }
}

const dos = (numero: number) => String(numero).padStart(2, '0')

/** "18 dic 2026, 09:30" en hora del centro de México; '' si la fecha no es válida. */
export function formatearFecha(iso: string): string {
  const momento = Date.parse(iso)
  if (!iso || Number.isNaN(momento)) return ''
  const f = enMexico(momento)
  return `${f.dia} ${MESES[f.mes]} ${f.anio}, ${dos(f.hora)}:${dos(f.minuto)}`
}

export function nombreArchivoCsv(fecha: Date): string {
  const f = enMexico(fecha.getTime())
  return `invitados-lyo-${f.anio}-${dos(f.mes + 1)}-${dos(f.dia)}.csv`
}

const ESTADOS_CSV: Record<EstadoInvitacion, string> = {
  confirmado: 'Confirmado',
  no_asiste: 'No asiste',
  pendiente: 'Pendiente',
}

/** Celda de CSV: neutraliza fórmulas (=, +, -, @) y pone comillas si hace falta. */
function celdaCsv(valor: string | number): string {
  let texto = String(valor)
  if (/^[=+\-@]/.test(texto)) texto = "'" + texto
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

const ENCABEZADOS_CSV = [
  'Nombre',
  'Grupo',
  'Pases',
  'Teléfono',
  'Correo',
  'Invitación enviada',
  'Estado',
  'Asistentes',
  'Nombres',
  'Restricciones',
  'Mensaje',
  'Fecha de respuesta',
  'Código',
  'Link',
]

/** CSV con BOM (para que Excel lea los acentos) y líneas CRLF. */
export function generarCsv(invitados: readonly InvitadoPanel[]): string {
  const filas = invitados.map((invitado) => [
    invitado.nombre,
    invitado.grupo,
    invitado.pases,
    invitado.telefono,
    invitado.correo,
    invitado.enviada ? 'Sí' : 'No',
    ESTADOS_CSV[invitado.estado],
    invitado.estado === 'pendiente' ? '' : invitado.asistentes,
    invitado.nombres.join('; '),
    invitado.restricciones,
    invitado.mensaje,
    formatearFecha(invitado.fecha),
    invitado.codigo,
    invitado.link,
  ])
  return '\uFEFF' + [ENCABEZADOS_CSV, ...filas].map((fila) => fila.map(celdaCsv).join(',')).join('\r\n') + '\r\n'
}

/** "Revisa los pases de las filas 6, 8 y 11 de la hoja."; '' si no hay filas. */
export function textoFilasOmitidas(filas: readonly number[]): string {
  if (filas.length === 0) return ''
  if (filas.length === 1) return `Revisa los pases de la fila ${filas[0]} de la hoja.`
  const lista = `${filas.slice(0, -1).join(', ')} y ${filas[filas.length - 1]}`
  return `Revisa los pases de las filas ${lista} de la hoja.`
}
