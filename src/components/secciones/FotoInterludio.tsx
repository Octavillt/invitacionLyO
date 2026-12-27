import { evento } from '../../config/evento'
import { useAparecer } from '../../hooks/useAparecer'
import styles from './FotoInterludio.module.css'

/**
 * Foto de los novios entre "Itinerario" y "Código de vestimenta", con marco blanco.
 * La banda pasa del marfil de la sección anterior al gris de la siguiente.
 */
export function FotoInterludio() {
  const referencia = useAparecer<HTMLElement>()
  return (
    <div className={styles.interludio}>
      <figure className={`${styles.marco} aparecer`} ref={referencia}>
        <img
          src={evento.fotos.interludio}
          alt={evento.textosFotos.interludio}
          width={1200}
          height={800}
          loading="lazy"
          decoding="async"
        />
      </figure>
    </div>
  )
}
