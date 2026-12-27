import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { ApoyoEconomico } from './ApoyoEconomico'

const DATOS = {
  banco: 'Banco de Ejemplo',
  titular: 'Titular de Ejemplo',
  clabe: '002180000000000000',
}

describe('ApoyoEconomico', () => {
  afterEach(() => {
    cleanup()
  })

  it('es una sección con su propio título', () => {
    const { container } = render(<ApoyoEconomico datos={DATOS} />)
    expect(container.querySelector('section#apoyo-economico')).toHaveAttribute('aria-labelledby', 'apoyo-economico-titulo')
    const titulo = screen.getByRole('heading', { level: 2, name: evento.regalos.tituloApoyo })
    expect(titulo).toHaveAttribute('id', 'apoyo-economico-titulo')
    // Como las tarjetas de Ceremonia y Recepción: el ícono decorativo va justo antes del título.
    expect(titulo.previousElementSibling?.tagName.toLowerCase()).toBe('svg')
    expect(titulo.previousElementSibling).toHaveAttribute('aria-hidden', 'true')
  })

  it('el texto está siempre a la vista y los datos bancarios empiezan ocultos detrás de un botón', () => {
    render(<ApoyoEconomico datos={DATOS} />)
    expect(screen.getByText(evento.regalos.textoApoyo)).toBeVisible()
    const boton = screen.getByRole('button', { name: evento.regalos.botonDatos })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(boton.getAttribute('aria-controls') ?? '')).not.toBeVisible()
    expect(screen.queryByText('Banco de Ejemplo')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar CLABE' })).not.toBeInTheDocument()
  })

  it('al tocar el botón se despliegan los datos, y al tocarlo otra vez se ocultan', () => {
    render(<ApoyoEconomico datos={DATOS} />)
    const boton = screen.getByRole('button', { name: evento.regalos.botonDatos })
    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(boton.getAttribute('aria-controls') ?? '') as HTMLElement
    expect(panel).toBeVisible()
    for (const dato of ['Banco de Ejemplo', 'Titular de Ejemplo', '0021 8000 0000 0000 00']) {
      expect(panel).toContainElement(screen.getByText(dato))
    }
    expect(screen.getByRole('button', { name: 'Copiar CLABE' })).toBeVisible()
    // El texto queda fuera del panel: no se oculta con él.
    expect(panel).not.toContainElement(screen.getByText(evento.regalos.textoApoyo))
    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(panel).not.toBeVisible()
    expect(screen.queryByText('Banco de Ejemplo')).not.toBeInTheDocument()
    expect(screen.getByText(evento.regalos.textoApoyo)).toBeVisible()
  })

  it('sin datos bancarios no se muestra la sección', () => {
    const { container } = render(<ApoyoEconomico datos={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
