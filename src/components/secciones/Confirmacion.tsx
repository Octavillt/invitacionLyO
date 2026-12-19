import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Nubes } from '../decoracion/Nubes'
import { Seccion } from '../Seccion'
import styles from './Confirmacion.module.css'

/** Aviso de confirmación; el formulario real llega en la fase 2. */
export function Confirmacion() {
  return (
    <Seccion id="confirmacion" titulo="Confirma tu asistencia" fondo="cielo">
      <Nubes className={styles.nubes} />
      <p className={styles.texto}>{evento.confirmacion.texto}</p>
      <p className={styles.limite}>
        <Icono nombre="calendario" tamaño={18} className={styles.icono} />
        Fecha límite: <strong>{evento.confirmacion.fechaLimiteTexto}</strong>
      </p>
      <div className={styles.recuadro} role="note">
        <p>Muy pronto podrás confirmar desde tu invitación personal.</p>
      </div>
    </Seccion>
  )
}
