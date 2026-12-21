import { useState } from 'react'
import { apoyoEconomico, type ApoyoEconomico } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import { DatosBancarios } from './DatosBancarios'
import styles from './Regalos.module.css'

interface PropsRegalos {
  /** Datos bancarios; por omisión, los de las variables VITE_APOYO_* (null si no hay). */
  datos?: ApoyoEconomico | null
  /** Aviso de lluvia de sobres; por omisión, el de la configuración. */
  lluviaDeSobres?: boolean
}

/** Regalos, al final y discreto: texto breve, lluvia de sobres y apoyo económico desplegable. */
export function Regalos({ datos = apoyoEconomico, lluviaDeSobres = evento.regalos.lluviaDeSobres }: PropsRegalos) {
  const [abierto, setAbierto] = useState(false)
  if (datos === null && !lluviaDeSobres) return null
  const { regalos } = evento

  return (
    <Seccion id="regalos" fondo="marfil" compacta>
      <Icono nombre="sobre" tamaño={26} className={styles.icono} />
      <h2 id="regalos-titulo" className={styles.titulo}>
        {regalos.titulo}
      </h2>
      <p className={styles.texto}>{regalos.texto}</p>
      {lluviaDeSobres && <p className={styles.texto}>{regalos.textoSobres}</p>}
      {datos !== null && (
        <>
          <button
            type="button"
            className={styles.boton}
            aria-expanded={abierto}
            aria-controls="regalos-datos"
            onClick={() => setAbierto((valor) => !valor)}
          >
            {regalos.botonApoyo}
            <svg className={styles.flecha} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
              <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div id="regalos-datos" className={styles.panel} hidden={!abierto}>
            {abierto && (
              <>
                <p className={styles.textoApoyo}>{regalos.textoApoyo}</p>
                <DatosBancarios datos={datos} />
              </>
            )}
          </div>
        </>
      )}
    </Seccion>
  )
}
