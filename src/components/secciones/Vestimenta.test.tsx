import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { Vestimenta } from './Vestimenta'

const NOMBRES = evento.vestimenta.colores.map((color) => color.nombre)

/** Colores de relleno de todas las piezas de una prenda (vestido o traje). */
const rellenos = (contenedor: HTMLElement, prenda: 'vestido' | 'traje'): string[] =>
  [...contenedor.querySelectorAll(`[data-prenda="${prenda}"]`)].map((pieza) => pieza.getAttribute('fill') ?? '')

describe('Vestimenta', () => {
  afterEach(() => {
    cleanup()
  })

  it('muestra el código, la descripción y la instrucción', () => {
    render(<Vestimenta />)
    expect(screen.getByRole('heading', { level: 2, name: 'Código de vestimenta' })).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.codigo)).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.descripcion)).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.instruccion)).toBeInTheDocument()
  })

  it('hay una paleta para ella y otra para él, con un color por opción', () => {
    render(<Vestimenta />)
    const ella = screen.getByRole('group', { name: 'Color para ella' })
    const el = screen.getByRole('group', { name: 'Color para él' })
    for (const grupo of [ella, el]) {
      const opciones = within(grupo).getAllByRole('radio') as HTMLInputElement[]
      expect(opciones).toHaveLength(NOMBRES.length)
      for (const nombre of NOMBRES) expect(within(grupo).getByRole('radio', { name: nombre })).toBeInTheDocument()
      // En el orden de la paleta, con el hexadecimal como valor.
      expect(opciones.map((opcion) => opcion.value)).toEqual(evento.vestimenta.colores.map((color) => color.hex))
      // Cada paleta es su propio grupo de radios (se eligen por separado).
      expect(new Set(opciones.map((opcion) => opcion.getAttribute('name'))).size).toBe(1)
    }
    const nombreElla = within(ella).getAllByRole('radio')[0]?.getAttribute('name')
    const nombreEl = within(el).getAllByRole('radio')[0]?.getAttribute('name')
    expect(nombreElla).not.toBe(nombreEl)
  })

  it('empieza con ella en Gris perla y él en Arena', () => {
    const { container } = render(<Vestimenta />)
    expect(within(screen.getByRole('group', { name: 'Color para ella' })).getByRole('radio', { name: 'Gris perla' })).toBeChecked()
    expect(within(screen.getByRole('group', { name: 'Color para él' })).getByRole('radio', { name: 'Arena' })).toBeChecked()
    expect(screen.getByRole('img', { name: 'Ella: vestido largo color Gris perla' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Él: traje color Arena' })).toBeInTheDocument()
    const vestido = rellenos(container, 'vestido')
    const traje = rellenos(container, 'traje')
    expect(vestido.length).toBeGreaterThanOrEqual(1)
    // El traje lleva al menos dos piezas: saco y pantalón.
    expect(traje.length).toBeGreaterThanOrEqual(2)
    expect(new Set(vestido)).toEqual(new Set(['#D9DEE4']))
    expect(new Set(traje)).toEqual(new Set(['#C9B8A6']))
    const pies = [...container.querySelectorAll('figcaption')].map((pie) => pie.textContent ?? '')
    expect(pies).toHaveLength(2)
    expect(pies[0]).toContain('Ella')
    expect(pies[0]).toContain('Gris perla')
    expect(pies[1]).toContain('Él')
    expect(pies[1]).toContain('Arena')
  })

  it('al elegir un color para ella cambia solo su vestido', () => {
    const { container } = render(<Vestimenta />)
    const ella = screen.getByRole('group', { name: 'Color para ella' })
    fireEvent.click(within(ella).getByRole('radio', { name: 'Salvia' }))
    expect(within(ella).getByRole('radio', { name: 'Salvia' })).toBeChecked()
    expect(within(ella).getByRole('radio', { name: 'Gris perla' })).not.toBeChecked()
    expect(screen.getByRole('img', { name: 'Ella: vestido largo color Salvia' })).toBeInTheDocument()
    expect(new Set(rellenos(container, 'vestido'))).toEqual(new Set(['#B7C4B0']))
    expect(new Set(rellenos(container, 'traje'))).toEqual(new Set(['#C9B8A6']))
    expect(container.querySelectorAll('figcaption')[0]).toHaveTextContent('Salvia')
  })

  it('al elegir un color para él cambia solo su traje', () => {
    const { container } = render(<Vestimenta />)
    const el = screen.getByRole('group', { name: 'Color para él' })
    fireEvent.click(within(el).getByRole('radio', { name: 'Rosa palo' }))
    expect(within(el).getByRole('radio', { name: 'Rosa palo' })).toBeChecked()
    expect(screen.getByRole('img', { name: 'Él: traje color Rosa palo' })).toBeInTheDocument()
    expect(new Set(rellenos(container, 'traje'))).toEqual(new Set(['#D8C3C8']))
    expect(new Set(rellenos(container, 'vestido'))).toEqual(new Set(['#D9DEE4']))
    expect(container.querySelectorAll('figcaption')[1]).toHaveTextContent('Rosa palo')
  })

  it('cada muestra de la paleta se pinta con su color', () => {
    render(<Vestimenta />)
    const ella = screen.getByRole('group', { name: 'Color para ella' })
    for (const color of evento.vestimenta.colores) {
      const etiqueta = within(ella).getByRole('radio', { name: color.nombre }).closest('label') as HTMLElement
      const muestra = etiqueta.querySelector('[data-muestra]') as HTMLElement
      expect(muestra, color.nombre).not.toBeNull()
      expect(muestra.getAttribute('data-muestra')).toBe(color.hex)
    }
  })
})
