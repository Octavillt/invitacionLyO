import { evento } from '../../config/evento'
import { Seccion } from '../Seccion'
import styles from './Galeria.module.css'

/** Galería de fotografías cuadradas. */
export function Galeria() {
  return (
    <Seccion id="galeria" titulo="Galería" fondo="gris">
      <div className={styles.galeria}>
        {evento.fotos.galeria.map((src, indice) => (
          <img
            key={src}
            src={src}
            alt={`Fotografía de los novios ${indice + 1}`}
            width={1000}
            height={1000}
            loading="lazy"
            className={styles.foto}
          />
        ))}
      </div>
    </Seccion>
  )
}
