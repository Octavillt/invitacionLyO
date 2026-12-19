import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { Bienvenida } from './Bienvenida'

describe('Bienvenida', () => {
  afterEach(() => {
    cleanup()
  })

  it('sin datos del invitado muestra el saludo general y la sección queda etiquetada', () => {
    render(<Bienvenida />)
    expect(screen.getByText(evento.saludoGeneral)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: evento.saludoGeneral })).toBeInTheDocument()
  })

  it('saluda a la familia y muestra sus lugares en plural', () => {
    render(<Bienvenida familia="Pérez" pases={4} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Querida familia Pérez' })).toBeInTheDocument()
    expect(screen.getByText('4 lugares')).toBeInTheDocument()
    expect(screen.getByText(/para ustedes/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Querida familia Pérez' })).toBeInTheDocument()
  })

  it('usa singular cuando hay un solo lugar', () => {
    render(<Bienvenida familia="Ramírez" pases={1} />)
    expect(screen.getByText('1 lugar')).toBeInTheDocument()
    expect(screen.getByText(/para ti/)).toBeInTheDocument()
  })
})
