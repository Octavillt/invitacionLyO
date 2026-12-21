interface PropsFigura {
  /** Color de la prenda principal (hexadecimal de la paleta). */
  color: string
  /** Nombre accesible del dibujo, p. ej. "Ella: vestido largo color Salvia". */
  etiqueta: string
  className?: string
}

export function FiguraElla({ color, etiqueta, className }: PropsFigura) {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={etiqueta} className={className}>
      <ellipse cx="60" cy="292" rx="34" ry="5" fill="#3E4750" fillOpacity={0.08} />
      <g stroke="#3E4750" strokeOpacity={0.45} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round">
        {/* Cuello, hombros y brazos. */}
        <path
          fill="#E6EAEE"
          d="M54 40 Q55 53 50 55 L37 59 Q31 61 31 70 L27 110 Q23 126 23 151
             C20 158 21 165 25 172 Q28 175 28 170 L29 155 Q37 128 37 111 L42 82
             Q60 103 78 82 L83 111 Q83 128 91 155 L92 170 Q92 175 95 172 C99 165 100 158 97 151
             Q97 126 93 110 L89 70 Q89 61 83 59 L70 55 Q65 53 66 40 Z"
        />
        <path fill="#E6EAEE" d="M47 29 C47 10 73 10 73 29 C73 39 65 48 60 48 S47 39 47 29 Z" />
        <ellipse cx="60" cy="12" rx="9" ry="8" fill="#3E4750" />
        <path fill="#3E4750" d="M47 34 C41 21 49 14 60 14 C74 14 77 25 73 34 Q70 24 64 21 Q58 28 49 29 Z" />

        <path fill="#3E4750" d="M44 277 L55 278 L54 286 Q48 290 37 287 Q37 284 44 277 Z
                                M76 277 L65 278 L66 286 Q72 290 83 287 Q83 284 76 277 Z" />
        {/* Tirantes y escote en V. */}
        <path
          data-prenda="vestido"
          fill={color}
          d="M40 58 L43 57 L47 72 Q54 76 60 86 Q66 76 73 72 L77 57 L80 58 L77 74
             C85 86 73 98 74 111 Q60 114 46 111 C47 98 35 86 43 74 Z"
        />
        <path
          data-prenda="vestido"
          fill={color}
          d="M46 111 Q60 114 74 111 C88 133 90 217 113 277 Q60 289 7 277 C30 217 32 133 46 111 Z"
        />
      </g>
      <path
        fill="#3E4750"
        fillOpacity={0.08}
        d="M49 120 Q41 219 23 280 L37 282 Q45 208 49 120 Z
           M60 145 L54 283 H64 Z M72 120 Q79 232 86 282 L100 280 Q82 211 72 120 Z"
      />
    </svg>
  )
}

export function FiguraEl({ color, etiqueta, className }: PropsFigura) {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={etiqueta} className={className}>
      <ellipse cx="60" cy="292" rx="34" ry="5" fill="#3E4750" fillOpacity={0.08} />
      <g stroke="#3E4750" strokeOpacity={0.45} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round">
        <path fill="#E6EAEE" d="M52 36 L51 54 L60 61 L69 54 L68 36 Z" />
        <path fill="#E6EAEE" d="M46 24 C46 5 74 5 74 24 L72 36 Q66 45 60 45 Q54 45 48 36 Z" />
        <path fill="#3E4750" d="M46 30 Q41 14 49 13 C51 6 65 6 75 12 L73 16 Q77 19 74 30 L70 20
                                Q59 23 51 19 Z" />

        {/* Zapatos y pantalón recto. */}
        <path fill="#3E4750" d="M36 272 H54 L55 287 Q42 290 26 287 Q25 283 36 278 Z
                                M84 272 H66 L65 287 Q78 290 94 287 Q95 283 84 278 Z" />
        <path
          data-prenda="traje"
          fill={color}
          d="M36 137 H84 L86 276 Q76 279 65 276 L60 166 L55 276 Q44 279 34 276 Z"
        />
        <path fill="#E6EAEE" d="M19 150 Q16 164 23 174 Q26 177 27 171 L29 152 Z
                                M101 150 Q104 164 97 174 Q94 177 93 171 L91 152 Z" />
        <path
          data-prenda="traje"
          fill={color}
          d="M33 60 Q25 60 24 71 L17 152 L30 153 L39 87 Z
             M87 60 Q95 60 96 71 L103 152 L90 153 L81 87 Z"
        />
        {/* Camisa, corbata y cuello. */}
        <path fill="#FFFFFF" d="M49 52 H71 L76 76 L60 122 L44 76 Z" />
        <path fill="#3E4750" d="M55 56 H65 L62 63 L65 99 L60 116 L55 99 L58 63 Z" />
        <path fill="#FFFFFF" d="M51 48 L60 55 L53 64 L47 54 Z M69 48 L60 55 L67 64 L73 54 Z" />
        {/* Saco, solapas, pañuelo y botón. */}
        <path
          data-prenda="traje"
          fill={color}
          d="M32 60 L48 54 L60 116 L72 54 L88 60 Q88 85 83 112 L87 154
             Q64 160 60 137 Q56 160 33 154 L37 112 Q32 85 32 60 Z"
        />
        <path
          data-prenda="traje"
          fill={color}
          d="M49 51 L38 69 L45 72 L40 76 L60 116 Z M71 51 L82 69 L75 72 L80 76 L60 116 Z"
        />
        <path fill="#FFFFFF" d="M72 91 L77 86 L79 88 L82 86 L83 91 Z" />
        <path fill="none" d="M71 91 H84 M60 116 V137" />
        <circle cx="60" cy="119" r="2" fill="#3E4750" />
      </g>
      <path fill="#3E4750" fillOpacity={0.08} d="M47 163 L42 277 H47 Z M73 163 L78 277 H73 Z" />
    </svg>
  )
}
