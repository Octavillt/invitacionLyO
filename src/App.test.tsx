import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { evento } from './config/evento'

describe('App', () => {
  afterEach(() => {
    cleanup()
  })

  it('muestra los nombres de los novios como único título principal', () => {
    render(<App />)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Leslie & Octavio' })).toBeInTheDocument()
  })

  it('presenta los nombres completos de los novios en la bienvenida', () => {
    render(<App />)
    const bienvenida = document.querySelector('section#bienvenida') as HTMLElement
    expect(bienvenida).toHaveTextContent(evento.novios.novia)
    expect(bienvenida).toHaveTextContent(evento.novios.novio)
  })

  it('el monograma sigue en el pie', () => {
    render(<App />)
    expect(document.querySelector('footer')).toHaveTextContent(evento.novios.monograma)
  })

  it('presenta las secciones en el orden del plan', () => {
    const { container } = render(<App />)
    const ids = [...container.querySelectorAll('section[id]')].map((seccion) => seccion.id)
    expect(ids).toEqual([
      'bienvenida',
      'cuenta-regresiva',
      'nuestra-historia',
      'detalles',
      'itinerario',
      'vestimenta',
      'mesa-de-regalos',
      'confirmacion',
    ])
    expect(container.querySelector('header')).not.toBeNull()
    expect(container.querySelector('main')).not.toBeNull()
    expect(container.querySelector('footer')).not.toBeNull()
  })

  it('las fotos describen a los novios por su nombre', () => {
    const { container } = render(<App />)
    expect(evento.textosFotos.portada).toBe('Leslie y Octavio')
    expect(container.querySelector('header img')).toHaveAttribute('alt', evento.textosFotos.portada)
    expect(evento.textosFotos.historia).toEqual([
      'Leslie y Octavio junto a un muro de piedra',
      'Leslie y Octavio en un jardín entre pinos',
    ])
    const historia = [...container.querySelectorAll('section#nuestra-historia img')].map((img) => img.getAttribute('alt'))
    expect(historia).toEqual(evento.textosFotos.historia)
  })

  it('ya no hay sección de galería', () => {
    const { container } = render(<App />)
    expect(container.querySelector('section#galeria')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Galería' })).not.toBeInTheDocument()
  })

  it('cada sección tiene un nombre accesible que apunta a un elemento existente', () => {
    const { container } = render(<App />)
    for (const seccion of container.querySelectorAll('section')) {
      const idTitulo = seccion.getAttribute('aria-labelledby')
      expect(idTitulo, seccion.id).toBeTruthy()
      expect(container.querySelector(`#${idTitulo}`), seccion.id).not.toBeNull()
    }
  })

  it('todas las imágenes tienen texto alternativo y medidas para evitar saltos', () => {
    const { container } = render(<App />)
    const imagenes = [...container.querySelectorAll('img')]
    // Pocas fotos: la portada y las dos de "Nuestra historia".
    expect(imagenes).toHaveLength(3)
    for (const img of imagenes) {
      expect(img.getAttribute('alt')?.trim(), img.src).toBeTruthy()
      expect(img.getAttribute('width'), img.src).toBeTruthy()
      expect(img.getAttribute('height'), img.src).toBeTruthy()
    }
    // Solo la portada se carga de inmediato.
    const diferidas = imagenes.filter((img) => img.getAttribute('loading') === 'lazy')
    expect(diferidas).toHaveLength(imagenes.length - 1)
  })

  it('los enlaces externos abren en otra pestaña sin exponer la página', () => {
    const { container } = render(<App />)
    for (const enlace of container.querySelectorAll('a[target="_blank"]')) {
      expect(enlace.getAttribute('rel'), enlace.getAttribute('href') ?? '').toContain('noopener')
    }
  })

  it('muestra fecha límite de confirmación y las mesas de regalos', () => {
    render(<App />)
    expect(screen.getByText(evento.confirmacion.fechaLimiteTexto)).toBeInTheDocument()
    for (const mesa of evento.mesaRegalos.mesas) {
      expect(screen.getByRole('heading', { level: 3, name: mesa.tienda })).toBeInTheDocument()
    }
  })

  it('sin variables de datos bancarios no muestra el apoyo económico', () => {
    render(<App />)
    expect(screen.queryByRole('heading', { name: 'Apoyo económico' })).not.toBeInTheDocument()
  })

  it('sin contactos de WhatsApp no muestra enlaces a wa.me', () => {
    const { container } = render(<App />)
    expect(evento.contactoWhatsApp).toHaveLength(0)
    expect(container.querySelector('a[href^="https://wa.me/"]')).toBeNull()
  })
})
