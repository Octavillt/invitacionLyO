/** Resultado del tiempo restante hacia una fecha. */
export interface Restante {
  dias: number
  horas: number
  minutos: number
  segundos: number
  terminado: boolean
}

/**
 * Calcula el tiempo restante entre dos fechas.
 * Cuando el destino ya pasó, `terminado` es true y los valores quedan en 0.
 */
export function calcularRestante(destino: Date, ahora: Date): Restante {
  const diferenciaMs = destino.getTime() - ahora.getTime()
  const terminado = diferenciaMs <= 0
  const segundosTotales = Math.floor(Math.max(diferenciaMs, 0) / 1000)

  return {
    dias: Math.floor(segundosTotales / 86_400),
    horas: Math.floor((segundosTotales % 86_400) / 3_600),
    minutos: Math.floor((segundosTotales % 3_600) / 60),
    segundos: segundosTotales % 60,
    terminado,
  }
}
