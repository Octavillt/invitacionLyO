import { evento } from '../../config/evento'
import styles from './Portada.module.css'

/** Portada a pantalla completa con la fotografía de los novios. */
export function Portada() {
  return (
    <header className={styles.portada}>
      <picture>
        <source media="(min-width: 768px)" srcSet={evento.fotos.portadaEscritorio} />
        <img
          src={evento.fotos.portadaMovil}
          alt="Fotografía de los novios"
          width={1080}
          height={1350}
          fetchPriority="high"
          className={styles.foto}
        />
      </picture>
      <div className={styles.velo} aria-hidden="true" />
      <div className={styles.contenido}>
        <p className={styles.titular}>{evento.titular}</p>
        <h1 className={styles.monograma}>{evento.novios.monograma}</h1>
        <span className={styles.linea} aria-hidden="true" />
        <p className={styles.fecha}>{evento.fechaTexto}</p>
      </div>
      <a className={styles.desliza} href="#bienvenida">
        Desliza
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 9l7 7 7-7" />
        </svg>
      </a>
    </header>
  )
}
