/** Enlace de búsqueda de un lugar en Google Maps. */
export function urlGoogleMaps(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** Enlace de navegación hacia un lugar en Waze. */
export function urlWaze(query: string): string {
  return `https://waze.com/ul?q=${encodeURIComponent(query)}&navigate=yes`
}
