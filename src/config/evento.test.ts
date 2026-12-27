import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contraste, tonoDePiel } from '../lib/contraste'
import { evento, type LugarEvento } from './evento'

// Mismos nombres que el tipo NombreIcono de src/components/decoracion/Icono.tsx.
const ICONOS = ['anillos', 'copas', 'corazon', 'cena', 'musica', 'ubicacion', 'calendario', 'regalo', 'reloj']
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/
const carpetaPublica = resolve(__dirname, '../../public')

/** "viernes, 19 de febrero de 2027" → "viernes 19 de febrero de 2027" (sin coma, en minúsculas). */
const normalizar = (texto: string) => texto.replaceAll(',', '').toLowerCase().trim()

describe('src/config/evento.ts', () => {
  it('la fecha es ISO con zona horaria explícita y válida', () => {
    expect(evento.fecha).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/)
    expect(Number.isNaN(new Date(evento.fecha).getTime())).toBe(false)
  })

  it('datos reales de la boda: viernes 19 de febrero de 2027, 18:00 en la parroquia', () => {
    expect(evento.fecha).toBe('2027-02-19T18:00:00-06:00')
    expect(evento.ceremonia.hora).toBe('18:00')
    expect(evento.ceremonia.lugar).toBe('Parroquia del Señor de la Misericordia')
    expect(evento.ceremonia.mapsUrl).toBe('https://share.google/jBqyolONIFatjjrk4')
    expect(evento.confirmacion.fechaLimite).toBe('2027-01-19')
    expect(evento.novios.nombres).toBe('Leslie & Octavio')
    expect(evento.novios.novia).toBe('Leslie Arumir Ramirez')
    expect(evento.novios.novio).toBe('Octavio Israel Villafranco Tellez')
  })

  it('direcciones reales de la ceremonia y la recepción en Lindavista, CDMX', () => {
    expect(evento.ceremonia.direccion).toBe('Av. Insurgentes Nte. 1580, Lindavista, Gustavo A. Madero, Ciudad de México')
    expect(evento.recepcion.lugar).toBe('Salón Royal Rizzo Lindavista')
    expect(evento.recepcion.direccion).toBe(
      'Av. Insurgentes Nte. 1970, Lindavista, Gustavo A. Madero, 07300 Ciudad de México, CDMX',
    )
    // Waze y Google Maps buscan con el nombre y la dirección, para no caer en otro lugar del mismo nombre.
    expect(evento.ceremonia.mapsQuery).toContain('Insurgentes Nte. 1580')
    expect(evento.recepcion.mapsQuery).toContain('Royal Rizzo')
    expect(evento.recepcion.mapsQuery).toContain('Insurgentes Nte. 1970')
  })

  it('regalos: sin mesa de regalos; textos discretos y los datos bancarios no viven aquí', () => {
    expect('mesaRegalos' in evento).toBe(false)
    expect(evento.regalos.titulo).toBe('Regalos')
    expect(evento.regalos.texto).toContain('Tu presencia es nuestro mejor regalo')
    expect(evento.regalos.lluviaDeSobres).toBe(true)
    expect(evento.regalos.textoSobres).toBe('El día de la boda habrá lluvia de sobres.')
    expect(evento.regalos.tituloApoyo).toBe('Apoyo económico')
    expect('botonApoyo' in evento.regalos).toBe(false)
    // El apoyo económico es sobre todo para quien no podrá asistir.
    expect(evento.regalos.textoApoyo).toContain('Si no puedes acompañarnos')
    expect(evento.regalos.textoApoyo).toContain('a esta cuenta.')
    // Con dos cuentas configuradas, el mismo texto en plural.
    expect(evento.regalos.textoApoyoVarias).toBe(
      evento.regalos.textoApoyo.replace('a esta cuenta.', 'a cualquiera de estas cuentas.'),
    )
    expect(evento.regalos.botonDatos).toBe('Datos bancarios')
    expect('textoTransferencia' in evento.regalos).toBe(false)
    expect(JSON.stringify(evento)).not.toMatch(/\d{16,18}/)
  })

  it('los textos de fecha coinciden con las fechas (día de la semana incluido)', () => {
    const formato = new Intl.DateTimeFormat('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: evento.zonaHoraria,
    })
    expect(normalizar(evento.fechaTexto)).toBe(normalizar(formato.format(new Date(evento.fecha))))
    const limite = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    expect(normalizar(evento.confirmacion.fechaLimiteTexto)).toContain(
      normalizar(limite.format(new Date(`${evento.confirmacion.fechaLimite}T12:00:00Z`))),
    )
  })

  it('los enlaces directos de mapa (si hay) son https', () => {
    const lugares: LugarEvento[] = [evento.ceremonia, evento.recepcion]
    for (const lugar of lugares) {
      if (lugar.mapsUrl !== undefined) expect(new URL(lugar.mapsUrl).protocol).toBe('https:')
    }
  })

  it('la fecha límite para confirmar es anterior a la boda', () => {
    expect(evento.confirmacion.fechaLimite).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(new Date(`${evento.confirmacion.fechaLimite}T23:59:59-06:00`).getTime()).toBeLessThan(
      new Date(evento.fecha).getTime(),
    )
  })

  it('el itinerario va en orden, con horas HH:MM e iconos existentes', () => {
    const horas = evento.itinerario.map((hito) => hito.hora)
    for (const hora of horas) expect(hora).toMatch(HORA)
    expect([...horas].sort()).toEqual(horas)
    for (const hito of evento.itinerario) expect(ICONOS).toContain(hito.icono)
  })

  it('ceremonia y recepción tienen hora y búsqueda de mapa', () => {
    for (const lugar of [evento.ceremonia, evento.recepcion]) {
      expect(lugar.hora).toMatch(HORA)
      expect(lugar.mapsQuery.trim()).not.toBe('')
    }
  })

  it('la duración del evento es positiva', () => {
    expect(evento.duracionHoras).toBeGreaterThan(0)
  })

  it('vestimenta: tonos de piel cálidos (no gris) que contrastan con cada color de las dos paletas', () => {
    const { pieles, ella, el } = evento.vestimenta
    // Trigueña clara para ropa oscura y morena para ropa clara.
    expect(pieles).toEqual(['#DDA67E', '#9C6440'])
    for (const tono of pieles) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(tono.slice(i, i + 2), 16)) as [number, number, number]
      // Cálido, como piel: más rojo que verde y más verde que azul (el gris de maniquí no lo cumple).
      expect(r, tono).toBeGreaterThan(g)
      expect(g, tono).toBeGreaterThan(b)
    }
    const usados = new Set<string>()
    for (const color of [...ella.colores, ...el.colores]) {
      const piel = tonoDePiel(color.hex, pieles)
      usados.add(piel)
      expect(contraste(piel, color.hex), color.nombre).toBeGreaterThanOrEqual(2)
    }
    // La ropa oscura y la clara usan tonos distintos.
    expect(usados.size).toBe(2)
    expect(tonoDePiel('#1C1C1E', pieles)).toBe('#DDA67E')
    expect(tonoDePiel('#D8C8AE', pieles)).toBe('#9C6440')
  })

  it('vestimenta: "colores que sí" para ella y para él, sin azules claros (son de la corte nupcial)', () => {
    expect(evento.vestimenta.ella.colores).toEqual([
      { nombre: 'Azul marino', hex: '#1F2E4D' },
      { nombre: 'Azul petróleo', hex: '#1F4E5A' },
      { nombre: 'Dorado', hex: '#C6A664' },
      { nombre: 'Plateado', hex: '#BFC3C8' },
      { nombre: 'Gris oscuro', hex: '#4A4E54' },
      { nombre: 'Negro', hex: '#1C1C1E' },
    ])
    expect(evento.vestimenta.el.colores).toEqual([
      { nombre: 'Azul marino', hex: '#1F2E4D' },
      { nombre: 'Gris claro', hex: '#B9BDC2' },
      { nombre: 'Gris oscuro', hex: '#4A4E54' },
      { nombre: 'Beige', hex: '#D8C8AE' },
      { nombre: 'Negro', hex: '#1C1C1E' },
    ])
    expect(evento.vestimenta.ella.inicial).toBe('Azul petróleo')
    expect(evento.vestimenta.el.inicial).toBe('Gris claro')
    for (const paleta of [evento.vestimenta.ella, evento.vestimenta.el]) {
      expect(paleta.colores.map((color) => color.nombre)).toContain(paleta.inicial)
      expect(new Set(paleta.colores.map((color) => color.nombre)).size).toBe(paleta.colores.length)
      for (const color of paleta.colores) {
        expect(color.hex).toMatch(/^#[0-9A-Fa-f]{6}$/)
        expect(color.nombre).not.toMatch(/celeste|azul claro|azul cielo/i)
      }
    }
    expect('colores' in evento.vestimenta).toBe(false)
    expect(evento.vestimenta.descripcion).toBe('Nos encantará verte elegante. El azul cielo lo reservamos para la corte nupcial.')
    expect(evento.vestimenta.descripcion).not.toContain('tonos suaves')
    expect(evento.vestimenta.evitar).toBe('Evita el blanco y el marfil: son para la novia.')
    expect(evento.vestimenta.instruccion.trim()).not.toBe('')
  })

  it('los teléfonos de contacto (si hay) van solo con dígitos y lada internacional', () => {
    for (const contacto of evento.contactoWhatsApp) expect(contacto.telefono).toMatch(/^\d{11,15}$/)
  })

  it('cada foto configurada existe en public/fotos', () => {
    const { portadaMovil, portadaEscritorio, historia, interludio, galeria } = evento.fotos
    expect(Object.keys(evento.fotos).sort()).toEqual(['galeria', 'historia', 'interludio', 'portadaEscritorio', 'portadaMovil'])
    const rutas = [portadaMovil, portadaEscritorio, ...historia, interludio, ...galeria]
    expect(rutas).toHaveLength(9)
    for (const ruta of rutas) {
      expect(ruta.startsWith(`${import.meta.env.BASE_URL}fotos/`)).toBe(true)
      expect(existsSync(resolve(carpetaPublica, ruta.slice(import.meta.env.BASE_URL.length))), ruta).toBe(true)
    }
    expect(existsSync(resolve(carpetaPublica, 'fotos/vista-previa.jpg'))).toBe(true)
  })

  it('la galería usa exactamente galeria-1 a galeria-4, sin fotos sobrantes', () => {
    const enCarpeta = readdirSync(resolve(carpetaPublica, 'fotos')).filter((archivo) => archivo.startsWith('galeria'))
    expect(enCarpeta.sort()).toEqual(['galeria-1.webp', 'galeria-2.webp', 'galeria-3.webp', 'galeria-4.webp'])
    expect(evento.fotos.galeria.map((ruta) => ruta.split('/').pop())).toEqual(enCarpeta.sort())
    expect(evento.textosFotos.galeria).toHaveLength(evento.fotos.galeria.length)
  })
})
