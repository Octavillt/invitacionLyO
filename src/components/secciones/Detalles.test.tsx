import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { evento } from '../../config/evento'
import { Detalles } from './Detalles'

describe('Detalles', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('muestra ceremonia y recepción con hora, lugar y dirección', () => {
    render(<Detalles />)
    for (const lugar of [evento.ceremonia, evento.recepcion]) {
      const tarjeta = screen.getByRole('heading', { level: 3, name: lugar.titulo }).closest('article')
      expect(tarjeta).not.toBeNull()
      const dentro = within(tarjeta as HTMLElement)
      expect(dentro.getByText(lugar.hora)).toBeInTheDocument()
      expect(dentro.getByText(lugar.lugar)).toBeInTheDocument()
      expect(dentro.getByText(lugar.direccion)).toBeInTheDocument()
    }
  })

  it('cada lugar abre Google Maps y Waze en otra pestaña con su búsqueda', () => {
    render(<Detalles />)
    const maps = screen.getAllByRole('link', { name: 'Google Maps' })
    const waze = screen.getAllByRole('link', { name: 'Waze' })
    expect(maps).toHaveLength(2)
    expect(waze).toHaveLength(2)
    // La ceremonia usa el enlace exacto que compartieron los novios; la recepción, la búsqueda.
    expect(maps[0]).toHaveAttribute('href', 'https://share.google/jBqyolONIFatjjrk4')
    expect(new URL(maps[1].getAttribute('href') ?? '').searchParams.get('query')).toBe(evento.recepcion.mapsQuery)
    expect(new URL(waze[0].getAttribute('href') ?? '').searchParams.get('q')).toBe(evento.ceremonia.mapsQuery)
    expect(new URL(waze[1].getAttribute('href') ?? '').searchParams.get('q')).toBe(evento.recepcion.mapsQuery)
    for (const enlace of [...maps, ...waze]) {
      expect(enlace).toHaveAttribute('target', '_blank')
      expect(enlace.getAttribute('rel')).toContain('noopener')
    }
  })

  it('ofrece agregar a Google Calendar y descargar el .ics', () => {
    const crear = vi.fn<(blob: Blob) => string>(() => 'blob:prueba')
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: vi.fn() })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<Detalles />)

    const google = screen.getByRole('link', { name: /Agregar a Google Calendar/ })
    expect(google.getAttribute('href')).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/)

    fireEvent.click(screen.getByRole('button', { name: 'Descargar .ics' }))
    expect(crear).toHaveBeenCalledTimes(1)
  })
})
