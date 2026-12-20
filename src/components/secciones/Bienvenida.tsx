import { evento } from '../../config/evento'
import { useInvitacion } from '../contextoInvitacion'
import { Eucalipto } from '../decoracion/Eucalipto'
import { Seccion } from '../Seccion'
import styles from './Bienvenida.module.css'

/** Saludo inicial; con el link personal saluda por nombre y muestra sus lugares reservados. */
export function Bienvenida() {
  const { estado } = useInvitacion()
  const invitacion = estado.tipo === 'lista' ? estado.invitacion : null

  return (
    <Seccion id="bienvenida" fondo="marfil">
      <div className={styles.marco}>
        <Eucalipto className={styles.rama} />
        <div className={styles.texto}>
          <p className={styles.nombres}>
            {evento.novios.novia} <span className={styles.y}>&</span> {evento.novios.novio}
          </p>
          {invitacion ? (
            <>
              <p className={styles.para}>Esta invitación es para</p>
              <h2 id="bienvenida-titulo" className={styles.querida}>
                {invitacion.nombre}
              </h2>
              <p className={styles.pases}>
                Hemos reservado <strong>{invitacion.pases === 1 ? '1 lugar' : `${invitacion.pases} lugares`}</strong>{' '}
                {invitacion.pases === 1 ? 'para ti' : 'para ustedes'}.
              </p>
            </>
          ) : (
            <p id="bienvenida-titulo" className={styles.saludo}>
              {evento.saludoGeneral}
            </p>
          )}
        </div>
        <Eucalipto className={styles.rama} volteado />
      </div>
    </Seccion>
  )
}
