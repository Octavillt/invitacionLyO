import { evento } from '../../config/evento'
import { Seccion } from '../Seccion'
import styles from './Vestimenta.module.css'

/** Código de vestimenta con muestras de color sugeridas. */
export function Vestimenta() {
  return (
    <Seccion id="vestimenta" titulo="Código de vestimenta" fondo="gris">
      <p className={styles.codigo}>{evento.vestimenta.codigo}</p>
      <p className={styles.descripcion}>{evento.vestimenta.descripcion}</p>
      <div className={styles.muestras}>
        {evento.vestimenta.colores.map((color) => (
          <span
            key={color}
            className={styles.muestra}
            style={{ backgroundColor: color }}
            role="img"
            aria-label="Color sugerido"
          />
        ))}
      </div>
    </Seccion>
  )
}
