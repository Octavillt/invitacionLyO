import { describe, expect, it } from 'vitest'
import { ALFABETO_CODIGO, leerCodigo } from './codigo'

describe('leerCodigo (parámetro ?i= del link personal)', () => {
  it('sin parámetro i, o vacío, no hay código', () => {
    expect(leerCodigo('')).toEqual({ tipo: 'sin-codigo' })
    expect(leerCodigo('?utm_source=whatsapp')).toEqual({ tipo: 'sin-codigo' })
    expect(leerCodigo('?i=')).toEqual({ tipo: 'sin-codigo' })
    expect(leerCodigo('?i=%20%20')).toEqual({ tipo: 'sin-codigo' })
  })

  it('acepta 8 caracteres del alfabeto, sin importar mayúsculas ni espacios alrededor', () => {
    expect(leerCodigo('?i=K7M2QX9A')).toEqual({ tipo: 'valido', codigo: 'K7M2QX9A' })
    expect(leerCodigo('?i=k7m2qx9a')).toEqual({ tipo: 'valido', codigo: 'K7M2QX9A' })
    expect(leerCodigo('?i=%20K7M2QX9A%20&utm_source=wa')).toEqual({ tipo: 'valido', codigo: 'K7M2QX9A' })
    expect(leerCodigo('i=K7M2QX9A')).toEqual({ tipo: 'valido', codigo: 'K7M2QX9A' })
  })

  it('rechaza códigos mal formados (para no consultar al servidor)', () => {
    for (const malo of ['?i=K7M2QX9', '?i=K7M2QX9AB', '?i=K7M2QX0A', '?i=K7M2QXIA', '?i=K7M2QX1A', '?i=K7M2QXOA', '?i=K7M2-X9A', '?i=%3Cscript%3E']) {
      expect(leerCodigo(malo), malo).toEqual({ tipo: 'invalido' })
    }
  })

  it('el alfabeto tiene 32 caracteres y evita los que se confunden (0/O, 1/I)', () => {
    expect(ALFABETO_CODIGO).toHaveLength(32)
    expect(new Set(ALFABETO_CODIGO).size).toBe(32)
    for (const confuso of '01IO') expect(ALFABETO_CODIGO).not.toContain(confuso)
  })
})
