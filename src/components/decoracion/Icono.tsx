import type { ReactElement } from 'react'

export type NombreIcono =
  | 'anillos'
  | 'copas'
  | 'corazon'
  | 'cena'
  | 'musica'
  | 'ubicacion'
  | 'calendario'
  | 'regalo'
  | 'reloj'
  | 'sobre'
  | 'billetera'

interface PropsIcono {
  nombre: NombreIcono
  /** Tamaño en píxeles del lienzo cuadrado. */
  tamaño?: number
  className?: string
}

const formas: Record<NombreIcono, ReactElement> = {
  anillos: (
    <>
      <circle cx="9" cy="14" r="5.5" />
      <circle cx="15" cy="14" r="5.5" />
    </>
  ),
  copas: (
    <>
      <path d="M7 3h10l-1.2 8.5a3.8 3.8 0 0 1-7.6 0L7 3Z" />
      <path d="M12 15v4" />
      <path d="M8.5 21h7" />
    </>
  ),
  corazon: (
    <path d="M12 20.5s-7.4-4.6-9.5-9.2A5.3 5.3 0 0 1 12 7a5.3 5.3 0 0 1 9.5 4.3C19.4 15.9 12 20.5 12 20.5Z" />
  ),
  cena: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="3.2" />
    </>
  ),
  musica: (
    <>
      <path d="M9 17.5V6l10-2.5V15" />
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="16.5" cy="15" r="2.5" />
    </>
  ),
  ubicacion: (
    <>
      <path d="M12 21.5s-7-6-7-11.5a7 7 0 0 1 14 0c0 5.5-7 11.5-7 11.5Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  calendario: (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="2" />
      <path d="M8 3.5v4M16 3.5v4M4 10.5h16" />
    </>
  ),
  regalo: (
    <>
      <rect x="4" y="10" width="16" height="10" rx="1.5" />
      <path d="M4 10h16M12 10v10" />
      <path d="M12 10s-4.2 0-5.2-2C6 6.3 7.4 4.5 9.4 4.5 12 4.5 12 10 12 10Z" />
      <path d="M12 10s4.2 0 5.2-2c.8-1.7-.6-3.5-2.6-3.5C12 4.5 12 10 12 10Z" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4.2l2.6 2.4" />
    </>
  ),
  sobre: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4.5 7 7.5 5.5L19.5 7" />
    </>
  ),
  billetera: (
    <>
      <path d="M18.5 8.5V6A1.5 1.5 0 0 0 17 4.5H5.5a2 2 0 0 0 0 4H19a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H5.5a2 2 0 0 1-2-2v-11" />
      <path d="M20.5 12h-4a2 2 0 0 0 0 4h4" />
    </>
  ),
}

/** Icono de línea simple; hereda el color del texto (currentColor). */
export function Icono({ nombre, tamaño = 24, className }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamaño}
      height={tamaño}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {formas[nombre]}
    </svg>
  )
}
