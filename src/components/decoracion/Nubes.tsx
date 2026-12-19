import { useId } from 'react'

interface PropsNubes {
  className?: string
}

/** Cada nube es un grupo de círculos superpuestos, en blanco o cielo muy claro. */
const grupos: { cx: number; cy: number; r: number; blanco: boolean }[][] = [
  [
    { cx: 90, cy: 130, r: 58, blanco: true },
    { cx: 150, cy: 150, r: 74, blanco: false },
    { cx: 215, cy: 125, r: 60, blanco: true },
    { cx: 265, cy: 150, r: 52, blanco: false },
  ],
  [
    { cx: 520, cy: 140, r: 66, blanco: false },
    { cx: 585, cy: 120, r: 56, blanco: true },
    { cx: 650, cy: 145, r: 78, blanco: false },
    { cx: 710, cy: 125, r: 58, blanco: true },
    { cx: 760, cy: 150, r: 46, blanco: false },
  ],
  [
    { cx: 940, cy: 135, r: 62, blanco: true },
    { cx: 1005, cy: 155, r: 80, blanco: false },
    { cx: 1075, cy: 130, r: 64, blanco: true },
    { cx: 1130, cy: 150, r: 50, blanco: false },
  ],
]

const opacidades = [0.9, 0.8, 0.7]

/** Nubes suaves de acuarela para los bordes de algunas secciones. */
export function Nubes({ className }: PropsNubes) {
  const idFiltro = `desenfoque-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`

  return (
    <svg
      viewBox="0 0 1200 200"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <filter id={idFiltro} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>
      {grupos.map((grupo, indice) => (
        <g key={`grupo-${indice}`} filter={`url(#${idFiltro})`} opacity={opacidades[indice]}>
          {grupo.map((circulo) => (
            <circle
              key={`${circulo.cx}-${circulo.cy}`}
              cx={circulo.cx}
              cy={circulo.cy}
              r={circulo.r}
              fill={circulo.blanco ? '#FFFFFF' : 'var(--cielo-muy-claro)'}
            />
          ))}
        </g>
      ))}
    </svg>
  )
}
