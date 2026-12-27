import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { Regalos } from './Regalos'

describe('Regalos', () => {
  afterEach(() => {
    cleanup()
  })

  it('es una sección con su propio título y los textos de la configuración', () => {
    const { container } = render(<Regalos lluviaDeSobres />)
    const seccion = container.querySelector('section#regalos') as HTMLElement
    expect(seccion).toHaveAttribute('aria-labelledby', 'regalos-titulo')
    const titulo = screen.getByRole('heading', { level: 2, name: evento.regalos.titulo })
    expect(titulo).toHaveAttribute('id', 'regalos-titulo')
    expect(screen.getByText(evento.regalos.texto)).toBeInTheDocument()
    expect(screen.getByText(evento.regalos.textoSobres)).toBeInTheDocument()
    expect(seccion).not.toHaveTextContent('Mesa de regalos')
  })

  it('ya no incluye el apoyo económico, que tiene su propia sección', () => {
    const { container } = render(<Regalos lluviaDeSobres />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(container).not.toHaveTextContent(evento.regalos.tituloApoyo)
    expect(container).not.toHaveTextContent(evento.regalos.textoApoyo)
  })

  it('sin lluvia de sobres no se muestra la sección', () => {
    const { container } = render(<Regalos lluviaDeSobres={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
