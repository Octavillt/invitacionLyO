import { useEffect, useRef } from 'react'

/**
 * Observa un elemento y, al entrar en pantalla (umbral 0.15),
 * le agrega la clase "visible" una sola vez para animar su aparición.
 */
export function useAparecer<T extends HTMLElement>() {
  const referencia = useRef<T | null>(null)

  useEffect(() => {
    const elemento = referencia.current
    if (!elemento) return

    // Sin IntersectionObserver disponible (p. ej. en pruebas) el elemento aparece de inmediato.
    if (typeof IntersectionObserver === 'undefined') {
      elemento.classList.add('visible')
      return
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('visible')
            observador.unobserve(entrada.target)
          }
        }
      },
      { threshold: 0.15 },
    )

    observador.observe(elemento)
    return () => {
      observador.disconnect()
    }
  }, [])

  return referencia
}
