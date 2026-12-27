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
      'galeria',
      'confirmacion',
      'regalos',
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

  it('"Nuestra historia" cuenta la historia real, sin textos de relleno', () => {
    const { container } = render(<App />)
    const seccion = container.querySelector('section#nuestra-historia')
    expect(evento.historia).toHaveLength(2)
    for (const parrafo of evento.historia) expect(seccion).toHaveTextContent(parrafo)
    expect(seccion).toHaveTextContent('Ingeniería en Sistemas Computacionales')
    expect(seccion).toHaveTextContent('en época de Día de Muertos, durante una caminata por Reforma')
    expect(seccion).not.toHaveTextContent(/beso|broma/i)
    expect(container).not.toHaveTextContent(/aquí irá|y aquí, otro/i)
  })

  it('la galería muestra las 4 fotos con su texto, medidas y carga diferida', () => {
    const { container } = render(<App />)
    expect(screen.getByRole('heading', { name: 'Galería' })).toBeInTheDocument()
    expect(evento.textosFotos.galeria).toEqual([
      'Leslie y Octavio abrazados frente a un bosque',
      'Leslie y Octavio se besan mientras muestran el anillo de compromiso',
      'Leslie y Octavio frente a frente entre muros de piedra antiguos',
      'Leslie y Octavio se miran, apoyados en un muro de piedra',
    ])
    const imagenes = [...container.querySelectorAll('section#galeria img')]
    expect(imagenes.map((img) => img.getAttribute('alt'))).toEqual(evento.textosFotos.galeria)
    expect(imagenes.map((img) => img.getAttribute('src'))).toEqual(evento.fotos.galeria)
    // Orden: horizontal, vertical, vertical, horizontal.
    expect(imagenes.map((img) => [img.getAttribute('width'), img.getAttribute('height')])).toEqual([
      ['1500', '1000'],
      ['1000', '1500'],
      ['1000', '1500'],
      ['1500', '1000'],
    ])
    for (const img of imagenes) expect(img).toHaveAttribute('loading', 'lazy')
  })

  it('la portada y "Nuestra historia" declaran las medidas reales de sus fotos', () => {
    const { container } = render(<App />)
    const medidas = (selector: string) =>
      [...container.querySelectorAll(selector)].map((img) => [img.getAttribute('width'), img.getAttribute('height')])
    expect(medidas('header img')).toEqual([['1662', '2493']])
    expect(medidas('section#nuestra-historia img')).toEqual([
      ['1200', '1600'],
      ['1200', '1600'],
    ])
  })

  it('la foto horizontal de la portada es solo para pantallas anchas y horizontales', () => {
    const { container } = render(<App />)
    const fuentes = [...container.querySelectorAll('header picture source')]
    expect(fuentes).toHaveLength(1)
    expect(fuentes[0]).toHaveAttribute('srcset', evento.fotos.portadaEscritorio)
    expect(fuentes[0]).toHaveAttribute('media', '(min-width: 768px) and (orientation: landscape)')
    expect(container.querySelector('header img')).toHaveAttribute('src', evento.fotos.portadaMovil)
  })

  it('entre "Itinerario" y "Código de vestimenta" va una foto de los novios', () => {
    const { container } = render(<App />)
    expect(evento.textosFotos.interludio).toBe('Leslie y Octavio apoyados en un muro, frente a un edificio antiguo con cúpulas y campanario')
    const img = screen.getByAltText(evento.textosFotos.interludio)
    expect(img).toHaveAttribute('src', evento.fotos.interludio)
    expect(img).toHaveAttribute('width', '1200')
    expect(img).toHaveAttribute('height', '800')
    expect(img).toHaveAttribute('loading', 'lazy')
    const itinerario = container.querySelector('section#itinerario') as Element
    const vestimenta = container.querySelector('section#vestimenta') as Element
    expect(itinerario.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(vestimenta.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
    // Va entre las dos secciones, no dentro de ninguna.
    expect(itinerario.contains(img) || vestimenta.contains(img)).toBe(false)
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
    // La portada, las dos de "Nuestra historia", la de después de "Código de vestimenta" y las cuatro de la galería.
    expect(imagenes).toHaveLength(8)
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

  it('muestra la fecha límite de confirmación y ya no hay mesa de regalos', () => {
    const { container } = render(<App />)
    expect(screen.getByText(evento.confirmacion.fechaLimiteTexto)).toBeInTheDocument()
    expect(container.querySelector('section#mesa-de-regalos')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Mesa de regalos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ver mesa' })).not.toBeInTheDocument()
    expect(container).not.toHaveTextContent('Liverpool')
    expect(container).not.toHaveTextContent('Amazon')
  })

  it('sin variables de datos bancarios no hay apoyo económico, y Regalos muestra la lluvia de sobres', () => {
    const { container } = render(<App />)
    const regalos = container.querySelector('section#regalos') as HTMLElement
    expect(regalos).not.toBeNull()
    expect(regalos).toHaveTextContent(evento.regalos.textoSobres)
    expect(container.querySelector('section#apoyo-economico')).toBeNull()
    expect(container).not.toHaveTextContent(evento.regalos.textoApoyo)
    expect(container).not.toHaveTextContent(evento.regalos.textoApoyoVarias)
  })

  it('sin contactos de WhatsApp no muestra enlaces a wa.me', () => {
    const { container } = render(<App />)
    expect(evento.contactoWhatsApp).toHaveLength(0)
    expect(container.querySelector('a[href^="https://wa.me/"]')).toBeNull()
  })
})
