import { useState } from 'react'
import { evento, type PaletaVestimenta } from '../../config/evento'
import { tonoDePiel } from '../../lib/contraste'
import { FiguraEl, FiguraElla } from '../decoracion/Figuras'
import { Seccion } from '../Seccion'
import styles from './Vestimenta.module.css'

/** Hexadecimal del color inicial de una paleta (o el primero si no lo encuentra). */
const hexInicial = (paleta: PaletaVestimenta): string =>
  (paleta.colores.find((color) => color.nombre === paleta.inicial) ?? paleta.colores[0])?.hex ?? ''

/** Nombre del color de una paleta para un hexadecimal. */
const nombreDe = (paleta: PaletaVestimenta, hex: string): string =>
  paleta.colores.find((color) => color.hex === hex)?.nombre ?? ''

interface PropsPaleta {
  paleta: PaletaVestimenta
  /** Para quién es: completa el nombre del grupo ("Colores que sí para ella"). */
  quien: 'ella' | 'él'
  /** Atributo name de los radios: distinto en cada paleta. */
  grupo: string
  elegido: string
  onElegir: (hex: string) => void
  className?: string
}

/**
 * Paleta "Colores que sí": muestra redonda con su nombre visible debajo.
 * Radios nativos: el dedo, las flechas del teclado y los lectores de pantalla funcionan solos.
 */
function Paleta({ paleta, quien, grupo, elegido, onElegir, className }: PropsPaleta) {
  return (
    <fieldset className={`${styles.paleta} ${className ?? ''}`}>
      <legend className={styles.leyenda}>
        Colores que sí <span className={styles.paraQuien}>para {quien}</span>
      </legend>
      <div className={styles.opciones}>
        {paleta.colores.map((color) => (
          <label key={color.hex} className={styles.opcion}>
            <input
              type="radio"
              name={grupo}
              value={color.hex}
              checked={elegido === color.hex}
              onChange={() => onElegir(color.hex)}
              className={styles.radio}
            />
            <span className={styles.muestra} style={{ backgroundColor: color.hex }} data-muestra={color.hex} aria-hidden="true" />
            <span className={styles.nombre}>{color.nombre}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Código de vestimenta: figuras que se pintan con el color elegido en su paleta "Colores que sí". */
export function Vestimenta() {
  const { ella: paletaElla, el: paletaEl } = evento.vestimenta
  const [ella, setElla] = useState<string>(() => hexInicial(paletaElla))
  const [el, setEl] = useState<string>(() => hexInicial(paletaEl))

  return (
    <Seccion id="vestimenta" titulo="Código de vestimenta" fondo="gris">
      <p className={styles.codigo}>{evento.vestimenta.codigo}</p>
      <p className={styles.descripcion}>{evento.vestimenta.descripcion}</p>
      <div className={styles.probador}>
        <p className={styles.instruccion}>{evento.vestimenta.instruccion}</p>
        <div className={styles.figuras}>
          <figure className={`${styles.figura} ${styles.figuraElla}`}>
            <FiguraElla
              color={ella}
              piel={tonoDePiel(ella, evento.vestimenta.pieles)}
              etiqueta={`Ella: vestido largo color ${nombreDe(paletaElla, ella)}`}
              className={styles.dibujo}
            />
            <figcaption className={styles.pie}>
              <span className={styles.quien}>Ella</span>
              <span className={styles.color}>{nombreDe(paletaElla, ella)}</span>
            </figcaption>
          </figure>
          <figure className={`${styles.figura} ${styles.figuraEl}`}>
            <FiguraEl
              color={el}
              piel={tonoDePiel(el, evento.vestimenta.pieles)}
              etiqueta={`Él: traje color ${nombreDe(paletaEl, el)}`}
              className={styles.dibujo}
            />
            <figcaption className={styles.pie}>
              <span className={styles.quien}>Él</span>
              <span className={styles.color}>{nombreDe(paletaEl, el)}</span>
            </figcaption>
          </figure>
          <Paleta paleta={paletaElla} quien="ella" grupo="color-ella" elegido={ella} onElegir={setElla} className={styles.paletaElla} />
          <Paleta paleta={paletaEl} quien="él" grupo="color-el" elegido={el} onElegir={setEl} className={styles.paletaEl} />
        </div>
        <p className={styles.evitar}>{evento.vestimenta.evitar}</p>
      </div>
    </Seccion>
  )
}
