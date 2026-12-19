import { evento } from '../../config/evento'
import { Seccion } from '../Seccion'
import styles from './NuestraHistoria.module.css'

/** Frase, breve historia de los novios y dos fotografías con marco. */
export function NuestraHistoria() {
  return (
    <Seccion id="nuestra-historia" titulo="Nuestra historia" fondo="marfil">
      <blockquote className={styles.cita}>
        <p>“{evento.frase}”</p>
        <cite className={styles.autor}>— {evento.autorFrase}</cite>
      </blockquote>
      <div className={styles.parrafos}>
        {evento.historia.map((parrafo) => (
          <p key={parrafo}>{parrafo}</p>
        ))}
      </div>
      <div className={styles.fotos}>
        {evento.fotos.historia.map((src, indice) => (
          <figure key={src} className={styles.marco}>
            <img
              src={src}
              alt={`Fotografía de los novios ${indice + 1}`}
              width={900}
              height={1200}
              loading="lazy"
            />
          </figure>
        ))}
      </div>
    </Seccion>
  )
}
