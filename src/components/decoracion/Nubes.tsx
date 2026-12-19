import { useId } from 'react'

interface PropsNubes {
  className?: string
}

/** Elipses blancas superpuestas: [cx, cy, rx, ry, opacidad]. */
const NUBES: [number, number, number, number, number][] = [
  [60, 150, 140, 55, 0.95],
  [230, 140, 120, 60, 0.85],
  [400, 155, 150, 50, 0.9],
  [580, 135, 130, 62, 0.8],
  [760, 150, 150, 55, 0.95],
  [940, 140, 125, 60, 0.85],
  [1120, 152, 150, 52, 0.9],
]

/** Banda de nubes de acuarela para el borde inferior de una sección. */
export function Nubes({ className }: PropsNubes) {
  const idFiltro = `desenfoque-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  return (
    <svg viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <defs>
        <filter id={idFiltro} x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <g filter={`url(#${idFiltro})`}>
        <rect x="-50" y="170" width="1300" height="60" fill="#FFFFFF" opacity="0.9" />
        {NUBES.map(([cx, cy, rx, ry, opacidad]) => (
          <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity={opacidad} />
        ))}
      </g>
    </svg>
  )
}
