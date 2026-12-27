import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import styles from './Regalos.module.css'

interface PropsRegalos {
  /** Aviso de lluvia de sobres; por omisión, el de la configuración. */
  lluviaDeSobres?: boolean
}

/** Regalos, al final y discreto: texto breve y lluvia de sobres. */
export function Regalos({ lluviaDeSobres = evento.regalos.lluviaDeSobres }: PropsRegalos) {
  if (!lluviaDeSobres) return null
  const { regalos } = evento

  return (
    <Seccion id="regalos" fondo="marfil" compacta>
      <Icono nombre="sobre" tamaño={26} className={styles.icono} />
      <h2 id="regalos-titulo" className={styles.titulo}>
        {regalos.titulo}
      </h2>
      <p className={styles.texto}>{regalos.texto}</p>
      <p className={styles.texto}>{regalos.textoSobres}</p>
    </Seccion>
  )
}
