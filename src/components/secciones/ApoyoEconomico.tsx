import { apoyoEconomico, type ApoyoEconomico as DatosApoyo } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Seccion } from '../Seccion'
import styles from './ApoyoEconomico.module.css'
import { DatosBancarios } from './DatosBancarios'

interface PropsApoyoEconomico {
  /** Datos bancarios; por omisión, los de las variables VITE_APOYO_* (null si no hay). */
  datos?: DatosApoyo | null
}

/** Apoyo económico en una tarjeta discreta, siempre a la vista: texto breve y datos bancarios. Sin datos no se muestra. */
export function ApoyoEconomico({ datos = apoyoEconomico }: PropsApoyoEconomico) {
  if (datos === null) return null
  const { regalos } = evento

  return (
    <Seccion id="apoyo-economico" fondo="marfil" compacta>
      <div className={styles.tarjeta}>
        <h2 id="apoyo-economico-titulo" className={styles.titulo}>
          {regalos.tituloApoyo}
        </h2>
        <p className={styles.texto}>{regalos.textoApoyo}</p>
        <div className={styles.datos}>
          <DatosBancarios datos={datos} />
        </div>
      </div>
    </Seccion>
  )
}
