import { evento } from '../../config/evento'
import { Eucalipto } from '../decoracion/Eucalipto'
import { Seccion } from '../Seccion'
import styles from './Bienvenida.module.css'

interface PropsBienvenida {
  /** Nombre de la familia invitada (fase 2: llega del enlace personal). */
  familia?: string
  /** Pases reservados para esa familia. */
  pases?: number
}

/** Saludo inicial; con familia y pases muestra un saludo personalizado. */
export function Bienvenida({ familia, pases }: PropsBienvenida) {
  const personalizado = familia !== undefined || pases !== undefined

  return (
    <Seccion id="bienvenida" fondo="marfil">
      <div className={styles.marco}>
        <Eucalipto className={styles.rama} />
        <div className={styles.texto}>
          <p className={styles.nombres}>
            {evento.novios.novia} <span className={styles.y}>&</span> {evento.novios.novio}
          </p>
          {personalizado ? (
            <>
              {familia !== undefined ? (
                <h2 id="bienvenida-titulo" className={styles.querida}>
                  Querida familia {familia}
                </h2>
              ) : null}
              {pases !== undefined && (
                <p className={styles.pases} id={familia === undefined ? 'bienvenida-titulo' : undefined}>
                  Hemos reservado{' '}
                  <strong>{pases === 1 ? '1 lugar' : `${pases} lugares`}</strong>{' '}
                  {pases === 1 ? 'para ti' : 'para ustedes'}.
                </p>
              )}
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
