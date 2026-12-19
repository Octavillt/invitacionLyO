import { describe, expect, it } from 'vitest'
import { leerApoyoEconomico } from './apoyo'

const COMPLETO = {
  VITE_APOYO_BANCO: '  Banco de Ejemplo ',
  VITE_APOYO_TITULAR: 'Titular de Ejemplo',
  VITE_APOYO_CLABE: '002 180-0000 0000 0000',
  VITE_APOYO_CUENTA: '0123456789',
  VITE_APOYO_TARJETA: '4000 0000 0000 0002',
}

describe('leerApoyoEconomico (datos bancarios desde variables de entorno, nunca del repo)', () => {
  it('sin variables no hay apoyo económico', () => {
    expect(leerApoyoEconomico({})).toBeNull()
  })

  it('limpia espacios y guiones y conserva solo los dígitos', () => {
    expect(leerApoyoEconomico(COMPLETO)).toEqual({
      banco: 'Banco de Ejemplo',
      titular: 'Titular de Ejemplo',
      clabe: '002180000000000000',
      cuenta: '0123456789',
      tarjeta: '4000000000000002',
    })
  })

  it('basta banco, titular y un solo número', () => {
    expect(
      leerApoyoEconomico({
        VITE_APOYO_BANCO: 'Banco',
        VITE_APOYO_TITULAR: 'Titular',
        VITE_APOYO_TARJETA: '4000000000000002',
      }),
    ).toEqual({ banco: 'Banco', titular: 'Titular', tarjeta: '4000000000000002' })
  })

  it('sin banco o sin titular no se muestra', () => {
    expect(leerApoyoEconomico({ ...COMPLETO, VITE_APOYO_BANCO: ' ' })).toBeNull()
    expect(leerApoyoEconomico({ ...COMPLETO, VITE_APOYO_TITULAR: undefined })).toBeNull()
  })

  it('descarta números con longitud inválida (CLABE 18, tarjeta 16, cuenta 8 a 20 dígitos)', () => {
    const datos = leerApoyoEconomico({
      ...COMPLETO,
      VITE_APOYO_CLABE: '12345',
      VITE_APOYO_TARJETA: '1234 5678',
      VITE_APOYO_CUENTA: '0123456789',
    })
    expect(datos).toEqual({ banco: 'Banco de Ejemplo', titular: 'Titular de Ejemplo', cuenta: '0123456789' })
  })

  it('si ningún número es válido no se muestra', () => {
    expect(
      leerApoyoEconomico({ VITE_APOYO_BANCO: 'Banco', VITE_APOYO_TITULAR: 'Titular', VITE_APOYO_CLABE: 'abc' }),
    ).toBeNull()
  })
})
