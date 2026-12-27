import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { evento } from '../../config/evento'
import { ApoyoEconomico } from './ApoyoEconomico'

const DATOS = {
  banco: 'Banco de Ejemplo',
  titular: 'Titular de Ejemplo',
  clabe: '002180000000000000',
}

const SEGUNDA = {
  banco: 'Otro Banco de Ejemplo',
  titular: 'Otro Titular de Ejemplo',
  clabe: '638180000000000000',
}

describe('ApoyoEconomico', () => {
  afterEach(() => {
    cleanup()
  })

  it('es una sección con su propio título', () => {
    const { container } = render(<ApoyoEconomico cuentas={[DATOS]} />)
    expect(container.querySelector('section#apoyo-economico')).toHaveAttribute('aria-labelledby', 'apoyo-economico-titulo')
    const titulo = screen.getByRole('heading', { level: 2, name: evento.regalos.tituloApoyo })
    expect(titulo).toHaveAttribute('id', 'apoyo-economico-titulo')
    // Como las tarjetas de Ceremonia y Recepción: el ícono decorativo va justo antes del título.
    expect(titulo.previousElementSibling?.tagName.toLowerCase()).toBe('svg')
    expect(titulo.previousElementSibling).toHaveAttribute('aria-hidden', 'true')
  })

  it('el texto está siempre a la vista y los datos bancarios empiezan ocultos detrás de un botón', () => {
    render(<ApoyoEconomico cuentas={[DATOS]} />)
    expect(screen.getByText(evento.regalos.textoApoyo)).toBeVisible()
    const boton = screen.getByRole('button', { name: evento.regalos.botonDatos })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById(boton.getAttribute('aria-controls') ?? '')).not.toBeVisible()
    expect(screen.queryByText('Banco de Ejemplo')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar CLABE' })).not.toBeInTheDocument()
  })

  it('al tocar el botón se despliegan los datos, y al tocarlo otra vez se ocultan', () => {
    render(<ApoyoEconomico cuentas={[DATOS]} />)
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
    const { container } = render(<ApoyoEconomico cuentas={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('con una sola cuenta el texto habla en singular', () => {
    render(<ApoyoEconomico cuentas={[DATOS]} />)
    expect(screen.getByText(evento.regalos.textoApoyo)).toBeVisible()
    expect(screen.queryByText(evento.regalos.textoApoyoVarias)).not.toBeInTheDocument()
  })

  it('con dos cuentas el texto habla en plural y un solo botón las despliega, en orden', () => {
    render(<ApoyoEconomico cuentas={[DATOS, SEGUNDA]} />)
    expect(screen.getByText(evento.regalos.textoApoyoVarias)).toBeVisible()
    expect(screen.queryByText(evento.regalos.textoApoyo)).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: evento.regalos.botonDatos }))
    // Cada cuenta es un grupo con nombre: así se distinguen los botones "Copiar CLABE" con lector de pantalla.
    const grupos = screen.getAllByRole('group')
    expect(grupos).toHaveLength(2)
    expect(grupos[0]).toHaveAccessibleName('Banco de Ejemplo, Titular de Ejemplo')
    expect(grupos[1]).toHaveAccessibleName('Otro Banco de Ejemplo, Otro Titular de Ejemplo')
    expect(within(grupos[0]).getByText('0021 8000 0000 0000 00')).toBeVisible()
    expect(within(grupos[1]).getByText('6381 8000 0000 0000 00')).toBeVisible()
  })

  it('cada cuenta copia su propio número y avisa junto a sus datos', async () => {
    const escribir = vi.fn<(texto: string) => Promise<void>>(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: escribir }, configurable: true })
    render(<ApoyoEconomico cuentas={[DATOS, SEGUNDA]} />)
    fireEvent.click(screen.getByRole('button', { name: evento.regalos.botonDatos }))
    const [primera, segunda] = screen.getAllByRole('group')
    await act(async () => {
      fireEvent.click(within(segunda).getByRole('button', { name: 'Copiar CLABE' }))
    })
    expect(escribir).toHaveBeenLastCalledWith('638180000000000000')
    expect(within(segunda).getByRole('status')).toHaveTextContent('CLABE copiada')
    expect(within(primera).getByRole('status')).toHaveTextContent('')
    await act(async () => {
      fireEvent.click(within(primera).getByRole('button', { name: 'Copiar CLABE' }))
    })
    expect(escribir).toHaveBeenLastCalledWith('002180000000000000')
    expect(within(primera).getByRole('status')).toHaveTextContent('CLABE copiada')
  })
})
