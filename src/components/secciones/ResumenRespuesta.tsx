import { useEffect, useRef } from 'react'
import type { RespuestaGuardada } from '../../lib/api'
import styles from './Confirmacion.module.css'

interface PropsResumen {
  titulo: string
  respuesta: RespuestaGuardada
  pases: number
  /** Pasa el foco al título (después de enviar, para lectores de pantalla). */
  enfocar?: boolean
}

export function ResumenRespuesta({ titulo, respuesta, pases, enfocar = false }: PropsResumen) {
  const refTitulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (enfocar) refTitulo.current?.focus()
  }, [enfocar])

  return (
    <div className={styles.resumen}>
      <h3 ref={refTitulo} tabIndex={-1} className={styles.tituloResumen}>
        {titulo}
      </h3>
      {respuesta.asistira ? (
        <p>{`${respuesta.asistentes === 1 ? 'Asistirá' : 'Asistirán'} ${respuesta.asistentes} de ${pases}: ${respuesta.nombres.join(', ')}.`}</p>
      ) : (
        <p>Lamentamos que no puedan acompañarnos. Gracias por avisarnos.</p>
      )}
      {respuesta.asistira && respuesta.restricciones !== '' && <p>{`Restricciones alimentarias: ${respuesta.restricciones}`}</p>}
      {respuesta.mensaje !== '' && <p>{`Tu mensaje: “${respuesta.mensaje}”`}</p>}
    </div>
  )
}
