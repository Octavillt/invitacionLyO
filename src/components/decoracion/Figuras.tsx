interface PropsFigura {
  /** Color de la prenda principal (hexadecimal de la paleta). */
  color: string
  /** Tono de piel (cabeza, cuello, brazos, manos y pierna), elegido para contrastar con la prenda. */
  piel: string
  /** Nombre accesible del dibujo, p. ej. "Ella: vestido largo color Dorado". */
  etiqueta: string
  className?: string
}

export function FiguraElla({ color, piel, etiqueta, className }: PropsFigura) {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={etiqueta} className={className}>
      <ellipse cx="60" cy="292" rx="34" ry="5" fill="#3E4750" fillOpacity={0.08} />
      <g stroke="#3E4750" strokeOpacity={0.45} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round">
        {/* Cuello, hombros y brazo que sostiene el bolso. */}
        <path
          data-piel
          fill={piel}
          d="M88 64 Q86 57 81 56 L70 53 Q64 51 66 38 H55 Q56 51 50 53 L39 56
             Q33 57 32 67 L27 106 Q22 121 21 146 L18 152 Q17 157 23 160 L27 149
             Q29 131 36 109 L41 77 Q60 105 79 76"
        />
        <path data-piel fill={piel} d="M48 25 C48 6 74 6 74 25 C74 35 66 44 61 44 S48 35 48 25 Z" />

        {/* Pierna adelantada y sandalia de tacón detrás de la abertura. */}
        <path
          data-piel
          fill={piel}
          d="M56 148 H78 Q75 183 78 203 C83 223 79 241 81 265 Q82 275 91 282
             Q95 286 88 286 L82 285 L74 274 Q71 272 74 265 C74 241 64 225 66 206 Z"
        />
        <path fill="#3E4750" d="M73 266 L81 264 L82 267 L73 269 Z M73 271 Q79 279 83 281 L87 278
                                L90 281 L87 284 Q94 283 94 287 Q90 289 82 287 L75 277 L74 288 H72 Z" />
        {/* Corpiño cruzado con tirantes finos y escote en V. */}
        <path
          data-prenda="vestido"
          fill={color}
          d="M41 56 L43 55 L46 70 Q53 73 60 86 Q67 73 74 70 L77 55 L79 56 L77 72
             C85 83 73 93 73 107 Q60 112 47 107 C47 93 35 83 43 72 Z"
        />
        {/* Falda entallada, abierta a un lado desde el muslo. */}
        <path
          data-prenda="vestido"
          fill={color}
          d="M47 107 Q60 112 73 107 C90 132 80 167 83 204 Q86 250 111 282
             Q102 285 96 284 C80 248 85 196 70 158 C70 199 64 250 52 287
             Q28 289 7 282 C41 241 36 189 37 149 Q37 124 47 107 Z"
        />
        {/* Ondas recogidas sobre un hombro. */}
        <path
          fill="#3E4750"
          d="M66 18 Q74 21 73 33 C80 17 71 7 61 8 C48 7 44 18 45 29
             C47 42 34 43 37 55 C40 65 30 70 42 82 C38 72 52 68 47 56
             C43 47 53 44 51 30 Q62 26 66 18 Z"
        />
        {/* Mano en la cintura y bolso de sobre. */}
        <path data-piel fill={piel} d="M79 76 L93 102 L78 116 Q71 119 69 127 Q69 130 72 128 L80 123
                                Q95 115 101 106 Q103 104 102 101 L88 64" />
        <g transform="rotate(12 22 158)">
          <rect x="9" y="151" width="26" height="14" rx="2" fill="#C8A96A" />
          <path fill="none" d="M10 152 L22 159 L34 152" />
          <path data-piel fill={piel} d="M20 148 Q17 153 22 155 Q26 156 26 149" />
        </g>
      </g>
      {/* Pliegues y reflejos satinados sin contorno. */}
      <path
        fill="#000000"
        fillOpacity={0.12}
        d="M43 77 Q48 90 69 106 Q45 97 43 77 Z M47 108 Q57 117 73 108 Q58 112 47 108 Z
           M45 128 C39 171 47 236 17 284 L30 286 Q47 235 45 128 Z
           M69 158 Q63 237 43 287 L51 286 Q67 229 69 158 Z
           M76 155 Q82 248 97 283 L105 283 Q86 249 76 155 Z"
      />
      <path
        fill="#FFFFFF"
        fillOpacity={0.16}
        d="M45 73 Q55 86 60 97 Q44 84 45 73 Z M76 73 Q76 87 49 104 Q66 89 76 73 Z
           M50 116 C46 159 55 237 32 286 L40 287 Q59 221 50 116 Z
           M70 118 Q55 135 42 166 Q46 138 70 118 Z M77 131 Q84 151 81 204 Q77 162 77 131 Z"
      />
    </svg>
  )
}

export function FiguraEl({ color, piel, etiqueta, className }: PropsFigura) {
  return (
    <svg viewBox="0 0 120 300" role="img" aria-label={etiqueta} className={className}>
      <ellipse cx="60" cy="292" rx="34" ry="5" fill="#3E4750" fillOpacity={0.08} />
      <g stroke="#3E4750" strokeOpacity={0.45} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round">
        <path data-piel fill={piel} d="M52 35 L51 53 L60 60 L69 53 L68 35 Z" />
        <path data-piel fill={piel} d="M47 23 C47 4 73 4 73 23 L71 35 Q65 44 60 44 Q55 44 49 35 Z" />
        <path fill="#3E4750" d="M47 29 Q43 16 49 13 C52 6 64 6 75 11 L72 15 Q76 19 73 29 L70 18
                                Q59 23 50 19 Z" />

        {/* Zapatos y pantalón recto. */}
        <path fill="#5A3E2B" d="M38 272 H54 L55 287 Q41 289 27 287 Q25 283 32 281 L38 277 Z
                                M82 272 H66 L65 287 Q79 289 93 287 Q95 283 88 281 L82 277 Z" />
        <path
          data-prenda="traje"
          fill={color}
          d="M37 136 H83 L84 276 Q75 279 66 276 L60 162 L54 276 Q45 279 36 276 Z"
        />
        {/* Manos, puños y mangas. */}
        <path data-piel fill={piel} d="M20 149 Q17 163 24 172 Q28 176 28 169 L29 150 Z
                                M100 149 Q103 163 96 172 Q92 176 92 169 L91 150 Z" />
        <path fill="#FFFFFF" d="M19 147 L30 148 V154 L19 153 Z M101 147 L90 148 V154 L101 153 Z" />
        <path
          data-prenda="traje"
          fill={color}
          d="M32 58 Q25 59 24 70 L20 108 L18 150 L31 151 L33 111 L38 82 Z
             M88 58 Q95 59 96 70 L100 108 L102 150 L89 151 L87 111 L82 82 Z"
        />
        {/* Camisa, corbata y cuello. */}
        <path fill="#FFFFFF" d="M49 52 H71 L76 76 L60 118 L44 76 Z" />
        <path fill="#2B3440" d="M56 55 H64 L62 62 L64 100 L60 114 L56 100 L58 62 Z" />
        <path fill="#FFFFFF" d="M51 47 L60 54 L53 63 L47 53 Z M69 47 L60 54 L67 63 L73 53 Z" />
        {/* Saco, solapas, pañuelo y botón. */}
        <path
          data-prenda="traje"
          fill={color}
          d="M31 58 L48 52 L60 114 L72 52 L89 58 C89 82 81 96 81 112 L85 152
             Q65 159 60 132 Q55 159 35 152 L39 112 C39 96 31 82 31 58 Z"
        />
        <path
          data-prenda="traje"
          fill={color}
          d="M49 50 L37 66 L44 68 L39 72 L60 114 Z M71 50 L83 66 L76 68 L81 72 L60 114 Z"
        />
        <path fill="#FFFFFF" d="M71 88 L75 83 L78 85 L81 82 L82 87 Z" />
        <path fill="none" d="M70 88 L83 87 M60 114 V132 M40 128 L51 126 M80 128 L69 126" />
        <circle cx="60" cy="117" r="2.2" fill="#2B3440" stroke="#FFFFFF" />
      </g>
      {/* Pliegues interiores, solapas satinadas y rayas del pantalón. */}
      <path
        fill="#000000"
        fillOpacity={0.12}
        d="M32 69 L28 150 L31 150 L35 89 Z M88 69 L92 150 L89 150 L85 89 Z
           M39 72 L60 114 L44 90 Z M81 72 L60 114 L76 90 Z
           M60 118 L60 132 Q53 155 37 153 Q55 148 60 118 Z
           M50 156 L46 277 L51 276 Z M70 156 L74 277 L69 276 Z"
      />
      <path
        fill="#FFFFFF"
        fillOpacity={0.16}
        d="M49 52 L39 65 L46 68 L41 72 L59 110 Z M71 52 L81 65 L74 68 L79 72 L61 110 Z
           M29 62 Q24 71 21 148 L25 146 Z M91 62 Q96 71 99 148 L95 146 Z
           M47 159 L40 276 L44 277 Z M73 159 L80 276 L76 277 Z"
      />
    </svg>
  )
}
