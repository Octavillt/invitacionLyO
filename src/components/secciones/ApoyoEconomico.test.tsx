import { cleanup, render, screen } from '@testing-library/react'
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
  })

  it('muestra el texto y los datos sin tocar nada: no es un desplegable', () => {
    const { container } = render(<ApoyoEconomico datos={DATOS} />)
    const texto = screen.getByText(evento.regalos.textoApoyo)
    expect(texto).toBeVisible()
    expect(screen.getByText('Banco de Ejemplo')).toBeVisible()
    expect(screen.getByText('Titular de Ejemplo')).toBeVisible()
    expect(screen.getByText('0021 8000 0000 0000 00')).toBeVisible()
    // Primero el texto, luego los datos.
    expect(texto.compareDocumentPosition(screen.getByText('Banco de Ejemplo')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // El único botón es el de copiar.
    expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Copiar CLABE' })])
    expect(container.querySelector('[aria-expanded], [hidden], details')).toBeNull()
  })

  it('sin datos bancarios no se muestra la sección', () => {
    const { container } = render(<ApoyoEconomico datos={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
