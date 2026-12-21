import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { Regalos } from './Regalos'

const DATOS = {
  banco: 'Banco de Ejemplo',
  titular: 'Titular de Ejemplo',
  clabe: '002180000000000000',
}

describe('Regalos', () => {
  afterEach(() => {
    cleanup()
  })

  it('es una sección con su propio título y los textos de la configuración', () => {
    const { container } = render(<Regalos datos={DATOS} lluviaDeSobres />)
    const seccion = container.querySelector('section#regalos') as HTMLElement
    expect(seccion).toHaveAttribute('aria-labelledby', 'regalos-titulo')
    const titulo = screen.getByRole('heading', { level: 2, name: evento.regalos.titulo })
    expect(titulo).toHaveAttribute('id', 'regalos-titulo')
    expect(screen.getByText(evento.regalos.texto)).toBeInTheDocument()
    expect(screen.getByText(evento.regalos.textoSobres)).toBeInTheDocument()
    expect(screen.getByText(evento.regalos.textoTransferencia)).toBeInTheDocument()
    expect(seccion).not.toHaveTextContent('Mesa de regalos')
  })

  it('los datos bancarios empiezan ocultos detrás de un botón', () => {
    render(<Regalos datos={DATOS} lluviaDeSobres />)
    const boton = screen.getByRole('button', { name: evento.regalos.botonDatos })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    const idPanel = boton.getAttribute('aria-controls') ?? ''
    expect(idPanel).not.toBe('')
    const panel = document.getElementById(idPanel) as HTMLElement
    expect(panel).not.toBeNull()
    expect(panel).not.toBeVisible()
    expect(screen.queryByRole('button', { name: 'Copiar CLABE' })).not.toBeInTheDocument()
  })

  it('al tocar el botón se despliegan los datos, y al tocarlo otra vez se ocultan', () => {
    render(<Regalos datos={DATOS} lluviaDeSobres />)
    const boton = screen.getByRole('button', { name: evento.regalos.botonDatos })
    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(boton.getAttribute('aria-controls') ?? '') as HTMLElement
    expect(panel).toBeVisible()
    expect(screen.getByText('Banco de Ejemplo')).toBeVisible()
    expect(screen.getByText('Titular de Ejemplo')).toBeVisible()
    expect(screen.getByText('0021 8000 0000 0000 00')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Copiar CLABE' })).toBeInTheDocument()
    fireEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(panel).not.toBeVisible()
    expect(screen.queryByRole('button', { name: 'Copiar CLABE' })).not.toBeInTheDocument()
  })

  it('sin datos bancarios no hay botón ni texto de transferencia, pero sí la lluvia de sobres', () => {
    render(<Regalos datos={null} lluviaDeSobres />)
    expect(screen.getByRole('heading', { level: 2, name: evento.regalos.titulo })).toBeInTheDocument()
    expect(screen.getByText(evento.regalos.textoSobres)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText(evento.regalos.textoTransferencia)).not.toBeInTheDocument()
  })

  it('con datos bancarios y sin lluvia de sobres, solo falta el aviso de sobres', () => {
    render(<Regalos datos={DATOS} lluviaDeSobres={false} />)
    expect(screen.queryByText(evento.regalos.textoSobres)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: evento.regalos.botonDatos })).toBeInTheDocument()
  })

  it('sin datos bancarios y sin lluvia de sobres no se muestra la sección', () => {
    const { container } = render(<Regalos datos={null} lluviaDeSobres={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
