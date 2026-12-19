import { useEffect, useMemo, useState } from 'react'
import { evento } from '../../config/evento'
import { calcularRestante, type Restante } from '../../lib/cuentaRegresiva'
import { Nubes } from '../decoracion/Nubes'
import { Seccion } from '../Seccion'
import styles from './CuentaRegresiva.module.css'

const ETIQUETAS: { clave: keyof Omit<Restante, 'terminado'>; texto: string }[] = [
  { clave: 'dias', texto: 'Días' },
  { clave: 'horas', texto: 'Horas' },
  { clave: 'minutos', texto: 'Minutos' },
  { clave: 'segundos', texto: 'Segundos' },
]

/** Cuenta regresiva hacia la fecha de la boda. */
export function CuentaRegresiva() {
  const destino = useMemo(() => new Date(evento.fecha), [])
  const [restante, setRestante] = useState<Restante>(() => calcularRestante(destino, new Date()))

  useEffect(() => {
    const temporizador = window.setInterval(() => {
      setRestante(calcularRestante(destino, new Date()))
    }, 1_000)
    return () => {
      window.clearInterval(temporizador)
    }
  }, [destino])

  return (
    <Seccion id="cuenta-regresiva" titulo="Cuenta regresiva" fondo="cielo">
      <Nubes className={styles.nubes} />
      {restante.terminado ? (
        <p className={styles.mensaje}>¡Hoy celebramos nuestro amor!</p>
      ) : (
        <div className={styles.tarjetas}>
          {ETIQUETAS.map(({ clave, texto }) => (
            <div key={clave} className={styles.tarjeta}>
              <span className={styles.numero}>{restante[clave]}</span>
              <span className={styles.etiqueta}>{texto}</span>
            </div>
          ))}
        </div>
      )}
    </Seccion>
  )
}
