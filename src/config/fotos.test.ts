// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const carpeta = resolve(import.meta.dirname, '../../public/fotos')

const ESPERADAS: Record<string, readonly [number, number]> = {
  'portada-movil.webp': [1662, 2493],
  'portada-escritorio.webp': [2320, 1305],
  'historia-1.webp': [1200, 1600],
  'historia-2.webp': [1200, 1600],
  'interludio.webp': [1200, 800],
  'galeria-1.webp': [1500, 1000],
  'galeria-2.webp': [1000, 1500],
  'galeria-3.webp': [1000, 1500],
  'galeria-4.webp': [1500, 1000],
  'vista-previa.jpg': [1200, 630],
}

/** Las portadas llenan la pantalla y necesitan más detalle; el resto pesa menos de 300 KB. */
const limiteKb = (archivo: string) => (archivo.startsWith('portada-') ? 400 : 300)

interface InfoImagen {
  ancho: number
  alto: number
  metadatos: string[]
}

/** Recorre los bloques RIFF de un WebP: medidas y bloques de metadatos (EXIF/XMP). */
function leerWebp(buf: Buffer): InfoImagen {
  expect(buf.toString('ascii', 0, 4)).toBe('RIFF')
  expect(buf.toString('ascii', 8, 12)).toBe('WEBP')
  let ancho = 0
  let alto = 0
  const metadatos: string[] = []
  for (let o = 12; o + 8 <= buf.length; ) {
    const id = buf.toString('ascii', o, o + 4)
    const tam = buf.readUInt32LE(o + 4)
    const datos = o + 8
    if (id === 'VP8X') {
      ancho = 1 + buf.readUIntLE(datos + 4, 3)
      alto = 1 + buf.readUIntLE(datos + 7, 3)
    } else if (id === 'VP8 ' && !ancho) {
      ancho = buf.readUInt16LE(datos + 6) & 0x3fff
      alto = buf.readUInt16LE(datos + 8) & 0x3fff
    } else if (id === 'VP8L' && !ancho) {
      const bits = buf.readUInt32LE(datos + 1)
      ancho = 1 + (bits & 0x3fff)
      alto = 1 + ((bits >> 14) & 0x3fff)
    } else if (id === 'EXIF' || id === 'XMP ') {
      metadatos.push(id)
    }
    o = datos + tam + (tam & 1)
  }
  return { ancho, alto, metadatos }
}

/** Recorre los marcadores de un JPEG: medidas (SOF) y bloques APP1 de EXIF/XMP. */
function leerJpeg(buf: Buffer): InfoImagen {
  expect(buf.readUInt16BE(0)).toBe(0xffd8)
  let ancho = 0
  let alto = 0
  const metadatos: string[] = []
  for (let o = 2; o + 4 <= buf.length; ) {
    if (buf[o] !== 0xff) break
    const marcador = buf[o + 1]
    if (marcador === 0xda) break
    const tam = buf.readUInt16BE(o + 2)
    if (marcador >= 0xc0 && marcador <= 0xc3) {
      alto = buf.readUInt16BE(o + 5)
      ancho = buf.readUInt16BE(o + 7)
    }
    if (marcador === 0xe1) {
      const firma = buf.toString('latin1', o + 4, o + 4 + 30)
      if (firma.startsWith('Exif')) metadatos.push('EXIF')
      else if (firma.startsWith('http://ns.adobe.com/xap')) metadatos.push('XMP')
    }
    o += 2 + tam
  }
  return { ancho, alto, metadatos }
}

describe('fotos del sitio (public/fotos)', () => {
  it('están exactamente las 10 imágenes esperadas', () => {
    expect(readdirSync(carpeta).filter((f) => !f.startsWith('.')).sort()).toEqual(Object.keys(ESPERADAS).sort())
  })

  for (const [archivo, [ancho, alto]] of Object.entries(ESPERADAS)) {
    it(`${archivo}: mide ${ancho}×${alto}, pesa menos de ${limiteKb(archivo)} KB y no trae metadatos (ubicación, cámara)`, () => {
      const ruta = resolve(carpeta, archivo)
      const buf = readFileSync(ruta)
      const info = archivo.endsWith('.webp') ? leerWebp(buf) : leerJpeg(buf)
      expect({ ancho: info.ancho, alto: info.alto }).toEqual({ ancho, alto })
      expect(info.metadatos).toEqual([])
      expect(statSync(ruta).size).toBeLessThan(limiteKb(archivo) * 1024)
    })
  }
})

describe('documentación de las fotos', () => {
  it('ya no menciona fotos de muestra de Unsplash', () => {
    for (const doc of ['../../docs/fotos.md', '../../README.md']) {
      const texto = readFileSync(resolve(import.meta.dirname, doc), 'utf8')
      expect(texto, doc).not.toMatch(/unsplash/i)
      expect(texto, doc).not.toMatch(/fotos (de muestra|temporales)/i)
    }
  })
})
