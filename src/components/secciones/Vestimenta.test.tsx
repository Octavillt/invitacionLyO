import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { evento } from '../../config/evento'
import { tonoDePiel } from '../../lib/contraste'
import { Vestimenta } from './Vestimenta'

const { ella: paletaElla, el: paletaEl } = evento.vestimenta

/** Colores de relleno de todas las piezas de una prenda (vestido o traje). */
const rellenos = (contenedor: HTMLElement, prenda: 'vestido' | 'traje'): string[] =>
  [...contenedor.querySelectorAll(`[data-prenda="${prenda}"]`)].map((pieza) => pieza.getAttribute('fill') ?? '')

/** Colores de relleno de las partes de piel (cabeza, cuello, brazos, manos, pierna) de una figura. */
const piel = (figura: RegExp): string[] =>
  [...screen.getByRole('img', { name: figura }).querySelectorAll('[data-piel]')].map((parte) => parte.getAttribute('fill') ?? '')
const pielElla = () => piel(/^Ella:/)
const pielEl = () => piel(/^Él:/)
const tono = (hex: string) => tonoDePiel(hex, evento.vestimenta.pieles)

const grupoElla = () => screen.getByRole('group', { name: 'Colores que sí para ella' })
const grupoEl = () => screen.getByRole('group', { name: 'Colores que sí para él' })

describe('Vestimenta', () => {
  afterEach(() => {
    cleanup()
  })

  it('muestra el código, la descripción, la instrucción y los colores que no', () => {
    render(<Vestimenta />)
    expect(screen.getByRole('heading', { level: 2, name: 'Código de vestimenta' })).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.codigo)).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.descripcion)).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.instruccion)).toBeInTheDocument()
    expect(screen.getByText(evento.vestimenta.evitar)).toBeInTheDocument()
  })

  it('cada figura tiene su paleta "Colores que sí", con su propio grupo de radios', () => {
    render(<Vestimenta />)
    for (const [grupo, paleta] of [
      [grupoElla(), paletaElla],
      [grupoEl(), paletaEl],
    ] as const) {
      const opciones = within(grupo).getAllByRole('radio') as HTMLInputElement[]
      expect(opciones).toHaveLength(paleta.colores.length)
      // En el orden de la paleta, con el hexadecimal como valor.
      expect(opciones.map((opcion) => opcion.value)).toEqual(paleta.colores.map((color) => color.hex))
      expect(new Set(opciones.map((opcion) => opcion.name)).size).toBe(1)
      for (const color of paleta.colores) {
        expect(within(grupo).getByRole('radio', { name: color.nombre })).toBeInTheDocument()
      }
    }
    const nombreElla = (within(grupoElla()).getAllByRole('radio')[0] as HTMLInputElement).name
    const nombreEl = (within(grupoEl()).getAllByRole('radio')[0] as HTMLInputElement).name
    expect(nombreElla).not.toBe(nombreEl)
  })

  it('el nombre de cada color se ve debajo de su muestra, como en la referencia', () => {
    render(<Vestimenta />)
    for (const [grupo, paleta] of [
      [grupoElla(), paletaElla],
      [grupoEl(), paletaEl],
    ] as const) {
      for (const color of paleta.colores) {
        const etiqueta = within(grupo).getByRole('radio', { name: color.nombre }).closest('label') as HTMLElement
        const muestra = etiqueta.querySelector('[data-muestra]') as HTMLElement
        expect(muestra, color.nombre).not.toBeNull()
        expect(muestra.getAttribute('data-muestra')).toBe(color.hex)
        // El nombre es texto visible (no solo para lectores de pantalla) y va después de la muestra.
        const nombre = within(etiqueta).getByText(color.nombre)
        expect(nombre).not.toHaveClass('solo-lectores')
        expect(muestra.compareDocumentPosition(nombre) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      }
    }
  })

  it('empieza con ella en Azul petróleo y él en Gris claro', () => {
    const { container } = render(<Vestimenta />)
    expect(within(grupoElla()).getByRole('radio', { name: 'Azul petróleo' })).toBeChecked()
    expect(within(grupoEl()).getByRole('radio', { name: 'Gris claro' })).toBeChecked()
    expect(screen.getByRole('img', { name: 'Ella: vestido largo color Azul petróleo' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Él: traje color Gris claro' })).toBeInTheDocument()
    const vestido = rellenos(container, 'vestido')
    const traje = rellenos(container, 'traje')
    expect(vestido.length).toBeGreaterThanOrEqual(1)
    // El traje lleva al menos dos piezas: saco y pantalón.
    expect(traje.length).toBeGreaterThanOrEqual(2)
    expect(new Set(vestido)).toEqual(new Set(['#1F4E5A']))
    expect(new Set(traje)).toEqual(new Set(['#B9BDC2']))
    const pies = [...container.querySelectorAll('figcaption')].map((pie) => pie.textContent ?? '')
    expect(pies).toHaveLength(2)
    expect(pies[0]).toContain('Ella')
    expect(pies[0]).toContain('Azul petróleo')
    expect(pies[1]).toContain('Él')
    expect(pies[1]).toContain('Gris claro')
  })

  it('al elegir un color para ella cambia solo su vestido', () => {
    const { container } = render(<Vestimenta />)
    fireEvent.click(within(grupoElla()).getByRole('radio', { name: 'Dorado' }))
    expect(within(grupoElla()).getByRole('radio', { name: 'Dorado' })).toBeChecked()
    expect(within(grupoElla()).getByRole('radio', { name: 'Azul petróleo' })).not.toBeChecked()
    expect(screen.getByRole('img', { name: 'Ella: vestido largo color Dorado' })).toBeInTheDocument()
    expect(new Set(rellenos(container, 'vestido'))).toEqual(new Set(['#C6A664']))
    expect(new Set(rellenos(container, 'traje'))).toEqual(new Set(['#B9BDC2']))
    expect(container.querySelectorAll('figcaption')[0]).toHaveTextContent('Dorado')
  })

  it('al elegir un color para él cambia solo su traje', () => {
    const { container } = render(<Vestimenta />)
    fireEvent.click(within(grupoEl()).getByRole('radio', { name: 'Negro' }))
    expect(within(grupoEl()).getByRole('radio', { name: 'Negro' })).toBeChecked()
    expect(screen.getByRole('img', { name: 'Él: traje color Negro' })).toBeInTheDocument()
    expect(new Set(rellenos(container, 'traje'))).toEqual(new Set(['#1C1C1E']))
    expect(new Set(rellenos(container, 'vestido'))).toEqual(new Set(['#1F4E5A']))
    expect(container.querySelectorAll('figcaption')[1]).toHaveTextContent('Negro')
  })

  it('la piel de cada figura no es gris, contrasta con su prenda y cambia al cambiar el color', () => {
    const { container } = render(<Vestimenta />)
    expect(pielElla().length).toBeGreaterThanOrEqual(4)
    expect(pielEl().length).toBeGreaterThanOrEqual(2)
    // Ya no queda ninguna pieza en gris de maniquí.
    expect(container.querySelector('[fill="#E6EAEE"]')).toBeNull()
    // Al inicio: ella en Azul petróleo (oscuro) y él en Gris claro (claro), con tonos distintos.
    expect(new Set(pielElla())).toEqual(new Set([tono('#1F4E5A')]))
    expect(new Set(pielEl())).toEqual(new Set([tono('#B9BDC2')]))
    expect(tono('#1F4E5A')).not.toBe(tono('#B9BDC2'))
    // Ella en Dorado (claro): cambia su piel; la de él no.
    fireEvent.click(within(grupoElla()).getByRole('radio', { name: 'Dorado' }))
    expect(new Set(pielElla())).toEqual(new Set([tono('#C6A664')]))
    expect(tono('#C6A664')).not.toBe(tono('#1F4E5A'))
    expect(new Set(pielEl())).toEqual(new Set([tono('#B9BDC2')]))
    // Él en Negro (oscuro): cambia su piel.
    fireEvent.click(within(grupoEl()).getByRole('radio', { name: 'Negro' }))
    expect(new Set(pielEl())).toEqual(new Set([tono('#1C1C1E')]))
    expect(tono('#1C1C1E')).not.toBe(tono('#B9BDC2'))
  })

  it('un mismo nombre de color (Azul marino) en las dos paletas no se mezcla', () => {
    const { container } = render(<Vestimenta />)
    fireEvent.click(within(grupoElla()).getByRole('radio', { name: 'Azul marino' }))
    expect(within(grupoElla()).getByRole('radio', { name: 'Azul marino' })).toBeChecked()
    expect(within(grupoEl()).getByRole('radio', { name: 'Azul marino' })).not.toBeChecked()
    expect(within(grupoEl()).getByRole('radio', { name: 'Gris claro' })).toBeChecked()
    expect(new Set(rellenos(container, 'traje'))).toEqual(new Set(['#B9BDC2']))
  })
})
