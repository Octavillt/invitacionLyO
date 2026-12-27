import { evento } from '../../config/evento'
import { Seccion } from '../Seccion'
import styles from './Galeria.module.css'

/** Orientación de cada foto, en el orden de `evento.fotos.galeria`. */
const ORIENTACIONES = ['horizontal', 'vertical', 'vertical', 'horizontal'] as const

const MEDIDAS = {
  horizontal: { width: 1500, height: 1000 },
  vertical: { width: 1000, height: 1500 },
} as const

/**
 * Cuatro fotos de los novios. En celular: horizontal a lo ancho, dos verticales lado a lado
 * y otra horizontal. En escritorio: vertical | dos horizontales apiladas | vertical.
 */
export function Galeria() {
  return (
    <Seccion id="galeria" titulo="Galería" fondo="marfil">
      <div className={styles.galeria}>
        {evento.fotos.galeria.map((src, indice) => {
          const orientacion = ORIENTACIONES[indice] ?? 'horizontal'
          return (
            <figure key={src} className={`${styles.foto} ${styles[orientacion]}`}>
              <img
                src={src}
                alt={evento.textosFotos.galeria[indice]}
                {...MEDIDAS[orientacion]}
                loading="lazy"
                decoding="async"
              />
            </figure>
          )
        })}
      </div>
    </Seccion>
  )
}
