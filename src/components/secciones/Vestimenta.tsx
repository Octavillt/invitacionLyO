import { useState } from 'react'
import { evento } from '../../config/evento'
import { FiguraEl, FiguraElla } from '../decoracion/Figuras'
import { Seccion } from '../Seccion'
import styles from './Vestimenta.module.css'

const { colores } = evento.vestimenta

/** Nombre del color de la paleta para un hexadecimal. */
const nombreDe = (hex: string): string => colores.find((color) => color.hex === hex)?.nombre ?? ''

interface PropsPaleta {
  /** Para quién es la paleta: forma el nombre del grupo ("Color para ella"). */
  quien: 'ella' | 'él'
  /** Atributo name de los radios: distinto en cada paleta. */
  grupo: string
  elegido: string
  onElegir: (hex: string) => void
}

/** Paleta de colores con radios nativos: flechas del teclado y lectores de pantalla funcionan solos. */
function Paleta({ quien, grupo, elegido, onElegir }: PropsPaleta) {
  return (
    <fieldset className={styles.paleta}>
      <legend className="solo-lectores">Color para {quien}</legend>
      <div className={styles.opciones}>
        {colores.map((color) => (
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
            <span className="solo-lectores">{color.nombre}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Código de vestimenta con muñecos que se pintan con el color elegido de la paleta. */
export function Vestimenta() {
  const [ella, setElla] = useState<string>(colores[0]?.hex ?? '')
  const [el, setEl] = useState<string>(colores[1]?.hex ?? colores[0]?.hex ?? '')

  return (
    <Seccion id="vestimenta" titulo="Código de vestimenta" fondo="gris">
      <p className={styles.codigo}>{evento.vestimenta.codigo}</p>
      <p className={styles.descripcion}>{evento.vestimenta.descripcion}</p>
      <div className={styles.probador}>
        <p className={styles.instruccion}>{evento.vestimenta.instruccion}</p>
        <div className={styles.figuras}>
          <div className={styles.columna}>
            <figure className={styles.figura}>
              <FiguraElla color={ella} etiqueta={`Ella: vestido largo color ${nombreDe(ella)}`} className={styles.dibujo} />
              <figcaption className={styles.pie}>
                <span className={styles.quien}>Ella</span>
                <span className={styles.color}>{nombreDe(ella)}</span>
              </figcaption>
            </figure>
            <Paleta quien="ella" grupo="color-ella" elegido={ella} onElegir={setElla} />
          </div>
          <div className={styles.columna}>
            <figure className={styles.figura}>
              <FiguraEl color={el} etiqueta={`Él: traje color ${nombreDe(el)}`} className={styles.dibujo} />
              <figcaption className={styles.pie}>
                <span className={styles.quien}>Él</span>
                <span className={styles.color}>{nombreDe(el)}</span>
              </figcaption>
            </figure>
            <Paleta quien="él" grupo="color-el" elegido={el} onElegir={setEl} />
          </div>
        </div>
      </div>
    </Seccion>
  )
}
