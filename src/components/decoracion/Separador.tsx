interface PropsSeparador {
  className?: string
}

/** Línea fina de dos tramos con un rombo al centro, bajo los títulos de sección. */
export function Separador({ className }: PropsSeparador) {
  return (
    <svg
      viewBox="0 0 160 12"
      width="160"
      height="12"
      aria-hidden="true"
      className={className}
    >
      <line x1="0" y1="6" x2="60" y2="6" stroke="var(--champana)" strokeWidth="1" />
      <rect x="76" y="2" width="8" height="8" transform="rotate(45 80 6)" fill="var(--champana)" />
      <line x1="100" y1="6" x2="160" y2="6" stroke="var(--champana)" strokeWidth="1" />
    </svg>
  )
}
