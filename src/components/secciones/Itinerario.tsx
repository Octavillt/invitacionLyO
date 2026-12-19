import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import styles from './Itinerario.module.css'

/** Línea de tiempo vertical del día, con un ícono por momento. */
export function Itinerario() {
  return (
    <Seccion id="itinerario" titulo="Itinerario" fondo="marfil">
      <ol className={styles.lineaTiempo}>
        {evento.itinerario.map((hito) => (
          <li key={`${hito.hora}-${hito.titulo}`} className={styles.hito}>
            <span className={styles.hora}>{hito.hora}</span>
            <span className={styles.circulo}>
              <Icono nombre={hito.icono} tamaño={20} />
            </span>
            <span className={styles.titulo}>{hito.titulo}</span>
          </li>
        ))}
      </ol>
    </Seccion>
  )
}
