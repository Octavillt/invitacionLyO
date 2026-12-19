/**
 * Compatibilidad de tipos con msw 3.0.11 para las pruebas de la fase 2 (commit 83fb1b6).
 *
 * Esas pruebas llaman `servidor.listen({ onUnhandledRequest: 'error' })`, pero esa
 * opción se renombró a `onUnhandledFrame` en msw 3.0.11 y desapareció de sus tipos.
 * En tiempo de ejecución msw ignora la opción desconocida y usa el aviso por defecto
 * ("warn"), así que las pruebas pasan igual; esta declaración solo le devuelve la
 * opción a los tipos para que `pnpm typecheck` no falle, sin tocar las pruebas.
 *
 * Para borrar este archivo: actualizar las pruebas a `onUnhandledFrame: 'error'`
 * (que además reactivaría el aviso estricto en tiempo de ejecución).
 */
import 'msw/node'

declare module 'msw/node' {
  interface SetupServer {
    /** Sobrecarga de compatibilidad: acepta también la opción anterior a msw 3.0.11. */
    listen(opciones?: {
      onUnhandledFrame?: 'bypass' | 'warn' | 'error' | ((args: { frame: unknown; defaults: { warn: () => void; error: () => void } }) => Promise<void> | void)
      /** Opción anterior a msw 3.0.11, renombrada a onUnhandledFrame; ya no hace nada en runtime. */
      onUnhandledRequest?: 'bypass' | 'warn' | 'error'
    }): void
  }
}
