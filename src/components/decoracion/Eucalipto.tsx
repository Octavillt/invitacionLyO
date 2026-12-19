interface PropsEucalipto {
  className?: string
  /** Muestra la rama espejada (escala horizontal invertida). */
  volteado?: boolean
}

const hojas: [number, number, number][] = [
  [35, 36, -35], [50, 50, 25], [65, 29, -35], [80, 43, 25], [95, 22, -35],
  [110, 36, 25], [125, 16, -35], [140, 30, 25], [155, 10, -35], [170, 24, 25],
  [190, 6, -20],
]

/** Rama horizontal de eucalipto para decorar títulos y secciones. */
export function Eucalipto({ className, volteado = false }: PropsEucalipto) {
  return (
    <svg
      viewBox="0 0 200 60"
      aria-hidden="true"
      className={className}
      style={volteado ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M5 50 C 60 40, 120 20, 195 10" stroke="#8FA8B8" strokeWidth="1.4" fill="none" />
      {hojas.map(([cx, cy, rotacion]) => (
        <ellipse
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          rx="9"
          ry="5.5"
          transform={`rotate(${rotacion} ${cx} ${cy})`}
          fill="var(--eucalipto)"
          opacity="0.85"
        />
      ))}
    </svg>
  )
}
