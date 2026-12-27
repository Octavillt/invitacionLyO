import { describe, expect, it } from 'vitest'
import { leerCuentasApoyo } from './apoyo'

const COMPLETO = {
  VITE_APOYO_BANCO: '  Banco de Ejemplo ',
  VITE_APOYO_TITULAR: 'Titular de Ejemplo',
  VITE_APOYO_CLABE: '002 180-0000 0000 0000',
  VITE_APOYO_CUENTA: '0123456789',
  VITE_APOYO_TARJETA: '4000 0000 0000 0002',
}

const SEGUNDA = {
  VITE_APOYO_2_BANCO: ' Otro Banco de Ejemplo ',
  VITE_APOYO_2_TITULAR: 'Otro Titular de Ejemplo',
  VITE_APOYO_2_CLABE: '638 180-0000 0000 0000',
}

describe('leerCuentasApoyo (datos bancarios desde variables de entorno, nunca del repo)', () => {
  it('sin variables no hay cuentas', () => {
    expect(leerCuentasApoyo({})).toEqual([])
  })

  it('limpia espacios y guiones y conserva solo los dígitos', () => {
    expect(leerCuentasApoyo(COMPLETO)).toEqual([
      {
        banco: 'Banco de Ejemplo',
        titular: 'Titular de Ejemplo',
        clabe: '002180000000000000',
        cuenta: '0123456789',
        tarjeta: '4000000000000002',
      },
    ])
  })

  it('basta banco, titular y un solo número', () => {
    expect(
      leerCuentasApoyo({
        VITE_APOYO_BANCO: 'Banco',
        VITE_APOYO_TITULAR: 'Titular',
        VITE_APOYO_TARJETA: '4000000000000002',
      }),
    ).toEqual([{ banco: 'Banco', titular: 'Titular', tarjeta: '4000000000000002' }])
  })

  it('sin banco o sin titular no se muestra', () => {
    expect(leerCuentasApoyo({ ...COMPLETO, VITE_APOYO_BANCO: ' ' })).toEqual([])
    expect(leerCuentasApoyo({ ...COMPLETO, VITE_APOYO_TITULAR: undefined })).toEqual([])
  })

  it('descarta números con longitud inválida (CLABE 18, tarjeta 16, cuenta 8 a 20 dígitos)', () => {
    const datos = leerCuentasApoyo({
      ...COMPLETO,
      VITE_APOYO_CLABE: '12345',
      VITE_APOYO_TARJETA: '1234 5678',
      VITE_APOYO_CUENTA: '0123456789',
    })
    expect(datos).toEqual([{ banco: 'Banco de Ejemplo', titular: 'Titular de Ejemplo', cuenta: '0123456789' }])
  })

  it('si ningún número es válido no se muestra', () => {
    expect(
      leerCuentasApoyo({ VITE_APOYO_BANCO: 'Banco', VITE_APOYO_TITULAR: 'Titular', VITE_APOYO_CLABE: 'abc' }),
    ).toEqual([])
  })

  it('con la segunda cuenta (VITE_APOYO_2_*) devuelve las dos, en orden', () => {
    expect(leerCuentasApoyo({ ...SEGUNDA, ...COMPLETO })).toEqual([
      expect.objectContaining({ banco: 'Banco de Ejemplo', titular: 'Titular de Ejemplo', clabe: '002180000000000000' }),
      { banco: 'Otro Banco de Ejemplo', titular: 'Otro Titular de Ejemplo', clabe: '638180000000000000' },
    ])
  })

  it('la segunda cuenta incompleta o sin números válidos se omite y la primera sigue', () => {
    const primera = leerCuentasApoyo(COMPLETO)
    expect(primera).toHaveLength(1)
    expect(leerCuentasApoyo({ ...COMPLETO, ...SEGUNDA, VITE_APOYO_2_BANCO: ' ' })).toEqual(primera)
    expect(leerCuentasApoyo({ ...COMPLETO, ...SEGUNDA, VITE_APOYO_2_TITULAR: undefined })).toEqual(primera)
    expect(leerCuentasApoyo({ ...COMPLETO, ...SEGUNDA, VITE_APOYO_2_CLABE: '12345' })).toEqual(primera)
  })

  it('si solo es válida la segunda cuenta, se muestra esa', () => {
    expect(leerCuentasApoyo({ ...COMPLETO, ...SEGUNDA, VITE_APOYO_BANCO: undefined })).toEqual([
      { banco: 'Otro Banco de Ejemplo', titular: 'Otro Titular de Ejemplo', clabe: '638180000000000000' },
    ])
  })
})
