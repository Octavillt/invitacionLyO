import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { evento } from '../../config/evento'
import { ApoyoEconomico } from './ApoyoEconomico'

const DATOS = {
  banco: 'Banco de Ejemplo',
  titular: 'Titular de Ejemplo',
  clabe: '002180000000000000',
  cuenta: '0123456789',
  tarjeta: '4000000000000002',
}

describe('ApoyoEconomico', () => {
  let escribir: ReturnType<typeof vi.fn<(texto: string) => Promise<void>>>

  beforeEach(() => {
    escribir = vi.fn<(texto: string) => Promise<void>>(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: escribir }, configurable: true })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('sin datos no muestra nada', () => {
    const { container } = render(<ApoyoEconomico datos={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('muestra título, texto, banco, titular y los números agrupados para leerlos fácil', () => {
    render(<ApoyoEconomico datos={DATOS} />)
    expect(screen.getByRole('heading', { level: 3, name: evento.mesaRegalos.apoyo.titulo })).toBeInTheDocument()
    expect(screen.getByText(evento.mesaRegalos.apoyo.texto)).toBeInTheDocument()
    expect(screen.getByText('Banco de Ejemplo')).toBeInTheDocument()
    expect(screen.getByText('Titular de Ejemplo')).toBeInTheDocument()
    expect(screen.getByText('0021 8000 0000 0000 00')).toBeInTheDocument()
    expect(screen.getByText('0123 4567 89')).toBeInTheDocument()
    expect(screen.getByText('4000 0000 0000 0002')).toBeInTheDocument()
  })

  it('copia la CLABE sin espacios y avisa', async () => {
    render(<ApoyoEconomico datos={DATOS} />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar CLABE' }))
    })
    expect(escribir).toHaveBeenCalledWith('002180000000000000')
    expect(screen.getByRole('status')).toHaveTextContent('CLABE copiada')
  })

  it('copia la cuenta y la tarjeta con su propio aviso', async () => {
    render(<ApoyoEconomico datos={DATOS} />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar cuenta' }))
    })
    expect(escribir).toHaveBeenLastCalledWith('0123456789')
    expect(screen.getByRole('status')).toHaveTextContent('Cuenta copiada')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar tarjeta' }))
    })
    expect(escribir).toHaveBeenLastCalledWith('4000000000000002')
    expect(screen.getByRole('status')).toHaveTextContent('Tarjeta copiada')
  })

  it('solo muestra los números que existen', () => {
    render(<ApoyoEconomico datos={{ banco: 'Banco', titular: 'Titular', clabe: '002180000000000000' }} />)
    expect(screen.getByRole('button', { name: 'Copiar CLABE' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar cuenta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar tarjeta' })).not.toBeInTheDocument()
  })
})
