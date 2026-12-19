import { describe, expect, it } from 'vitest'
import { urlGoogleMaps, urlWaze } from './mapas'

describe('mapas', () => {
  it('arma la búsqueda de Google Maps con el lugar codificado', () => {
    const url = new URL(urlGoogleMaps('Zócalo, Ciudad de México'))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/search/')
    expect(url.searchParams.get('api')).toBe('1')
    expect(url.searchParams.get('query')).toBe('Zócalo, Ciudad de México')
  })

  it('arma la navegación de Waze con el lugar codificado', () => {
    const url = new URL(urlWaze('Bosque de Chapultepec & Lago'))
    expect(url.origin + url.pathname).toBe('https://waze.com/ul')
    expect(url.searchParams.get('q')).toBe('Bosque de Chapultepec & Lago')
    expect(url.searchParams.get('navigate')).toBe('yes')
  })
})
