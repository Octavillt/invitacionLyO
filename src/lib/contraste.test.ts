import { describe, expect, it } from 'vitest'
import { contraste, luminancia, tonoDePiel } from './contraste'

describe('contraste', () => {
  it('luminancia relativa (WCAG 2) de negro, blanco y un gris medio', () => {
    expect(luminancia('#000000')).toBe(0)
    expect(luminancia('#FFFFFF')).toBeCloseTo(1, 5)
    expect(luminancia('#ffffff')).toBeCloseTo(1, 5)
    expect(luminancia('#808080')).toBeCloseTo(0.2159, 3)
  })

  it('razón de contraste entre dos colores, en cualquier orden', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contraste('#FFFFFF', '#000000')).toBeCloseTo(21, 5)
    expect(contraste('#1C1C1E', '#1C1C1E')).toBeCloseTo(1, 5)
  })

  it('tonoDePiel elige, de los tonos dados, el que más contrasta con la prenda', () => {
    const tonos = ['#EEEEEE', '#333333']
    expect(tonoDePiel('#111111', tonos)).toBe('#EEEEEE')
    expect(tonoDePiel('#DDDDDD', tonos)).toBe('#333333')
  })
})
