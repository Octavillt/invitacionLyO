import { createContext, useContext } from 'react'
import type { DatosRespuesta, Invitacion } from '../lib/api'

export type EstadoCarga =
  | { tipo: 'sin-codigo' }
  | { tipo: 'sin-api' }
  | { tipo: 'invalido' }
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'lista'; invitacion: Invitacion }

export interface ValorInvitacion {
  estado: EstadoCarga
  /** Vuelve a pedir la invitación después de un error de carga. */
  reintentar: () => void
  /** Envía la respuesta. Si falla lanza ErrorDeApi (y ajusta el estado si el plazo terminó o el código ya no existe). */
  enviar: (datos: DatosRespuesta) => Promise<void>
}

export const ContextoInvitacion = createContext<ValorInvitacion>({
  estado: { tipo: 'sin-codigo' },
  reintentar: () => {},
  enviar: async () => {},
})

/** Invitación del link personal; fuera del proveedor se comporta como "sin código". */
export function useInvitacion(): ValorInvitacion {
  return useContext(ContextoInvitacion)
}
