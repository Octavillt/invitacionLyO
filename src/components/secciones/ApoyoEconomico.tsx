import { useState } from 'react'
import { apoyoEconomico, type ApoyoEconomico as DatosApoyo } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import styles from './ApoyoEconomico.module.css'
import { DatosBancarios } from './DatosBancarios'

interface PropsApoyoEconomico {
  /** Datos bancarios; por omisión, los de las variables VITE_APOYO_* (null si no hay). */
  datos?: DatosApoyo | null
}

/** Tarjeta con el mismo estilo que las de Ceremonia y Recepción. Solo se muestra si hay datos bancarios. */
export function ApoyoEconomico({ datos = apoyoEconomico }: PropsApoyoEconomico) {
  const [abierto, setAbierto] = useState(false)
  if (datos === null) return null
  const { regalos } = evento

  return (
    <Seccion id="apoyo-economico" fondo="gris" compacta>
      <div className={styles.tarjeta}>
        <Icono nombre="billetera" tamaño={30} className={styles.icono} />
        <h2 id="apoyo-economico-titulo" className={styles.titulo}>
          {regalos.tituloApoyo}
        </h2>
        <p className={styles.texto}>{regalos.textoApoyo}</p>
        <button
          type="button"
          className={`boton-secundario ${styles.boton}`}
          aria-expanded={abierto}
          aria-controls="apoyo-economico-datos"
          onClick={() => setAbierto((valor) => !valor)}
        >
          {regalos.botonDatos}
          <svg className={styles.flecha} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div id="apoyo-economico-datos" className={styles.datos} hidden={!abierto}>
          {abierto && <DatosBancarios datos={datos} />}
        </div>
      </div>
    </Seccion>
  )
}
