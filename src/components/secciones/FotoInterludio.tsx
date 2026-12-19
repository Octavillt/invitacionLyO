import { evento } from '../../config/evento'
import { useAparecer } from '../../hooks/useAparecer'
import styles from './FotoInterludio.module.css'

/**
 * Foto de los novios entre "Código de vestimenta" y "Mesa de regalos", con marco blanco.
 * La banda pasa del gris de la sección anterior al marfil de la siguiente.
 */
export function FotoInterludio() {
  const referencia = useAparecer<HTMLElement>()
  return (
    <div className={styles.interludio}>
      <figure className={`${styles.marco} aparecer`} ref={referencia}>
        <img
          src={evento.fotos.interludio}
          alt={evento.textosFotos.interludio}
          width={639}
          height={426}
          loading="lazy"
          decoding="async"
        />
      </figure>
    </div>
  )
}
