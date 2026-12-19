import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CuentaRegresiva } from './CuentaRegresiva'

/** Lee el número que acompaña a cada etiqueta ("Días", "Horas"…). */
function valor(etiqueta: string): string | null {
  return screen.getByText(etiqueta).previousElementSibling?.textContent ?? null
}

describe('CuentaRegresiva', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('muestra el tiempo restante y lo actualiza cada segundo', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-06-11T17:00:00-06:00')) // falta exactamente 1 día
    render(<CuentaRegresiva />)

    expect(valor('Días')).toBe('1')
    expect(valor('Horas')).toBe('0')
    expect(valor('Minutos')).toBe('0')
    expect(valor('Segundos')).toBe('0')

    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(valor('Días')).toBe('0')
    expect(valor('Horas')).toBe('23')
    expect(valor('Minutos')).toBe('59')
    expect(valor('Segundos')).toBe('59')
  })

  it('el día de la boda cambia los contadores por el mensaje de celebración', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2027-06-12T17:00:01-06:00'))
    render(<CuentaRegresiva />)
    expect(screen.getByText('¡Hoy celebramos nuestro amor!')).toBeInTheDocument()
    expect(screen.queryByText('Días')).not.toBeInTheDocument()
  })
})
