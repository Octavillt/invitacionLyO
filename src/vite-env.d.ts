/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Datos bancarios de la tarjeta de apoyo económico: NUNCA en el repo, solo en el hosting. */
  readonly VITE_APOYO_BANCO?: string
  readonly VITE_APOYO_TITULAR?: string
  readonly VITE_APOYO_CLABE?: string
  readonly VITE_APOYO_CUENTA?: string
  readonly VITE_APOYO_TARJETA?: string
  /** Segunda cuenta de apoyo económico (opcional). */
  readonly VITE_APOYO_2_BANCO?: string
  readonly VITE_APOYO_2_TITULAR?: string
  readonly VITE_APOYO_2_CLABE?: string
  readonly VITE_APOYO_2_CUENTA?: string
  readonly VITE_APOYO_2_TARJETA?: string
  /** URL de la aplicación web de Apps Script (termina en /exec). Sin ella no se puede confirmar. */
  readonly VITE_API_URL?: string
}
