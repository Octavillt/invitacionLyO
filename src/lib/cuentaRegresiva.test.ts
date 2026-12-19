import { describe, expect, it } from 'vitest'
import { calcularRestante } from './cuentaRegresiva'

const destino = new Date('2027-06-12T17:00:00-06:00')

describe('calcularRestante', () => {
  it('descompone la diferencia en días, horas, minutos y segundos', () => {
    const ahora = new Date('2027-06-10T15:58:30-06:00') // faltan 2 d 1 h 1 min 30 s
    expect(calcularRestante(destino, ahora)).toEqual({
      dias: 2,
      horas: 1,
      minutos: 1,
      segundos: 30,
      terminado: false,
    })
  })

  it('ignora las fracciones de segundo (redondea hacia abajo)', () => {
    const ahora = new Date(destino.getTime() - 1_500)
    expect(calcularRestante(destino, ahora)).toMatchObject({ dias: 0, horas: 0, minutos: 0, segundos: 1 })
  })

  it('marca terminado y deja todo en cero cuando llega la fecha', () => {
    expect(calcularRestante(destino, destino)).toEqual({
      dias: 0,
      horas: 0,
      minutos: 0,
      segundos: 0,
      terminado: true,
    })
  })

  it('no da valores negativos cuando la fecha ya pasó', () => {
    const despues = new Date(destino.getTime() + 86_400_000)
    const restante = calcularRestante(destino, despues)
    expect(restante.terminado).toBe(true)
    expect(Math.min(restante.dias, restante.horas, restante.minutos, restante.segundos)).toBe(0)
  })
})
