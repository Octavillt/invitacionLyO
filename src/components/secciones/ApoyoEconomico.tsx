import { useState } from 'react'
import { cuentasApoyo, type CuentaApoyo } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import styles from './ApoyoEconomico.module.css'
import { DatosBancarios } from './DatosBancarios'

interface PropsApoyoEconomico {
  /** Por omisión, las cuentas configuradas al compilar. */
  cuentas?: readonly CuentaApoyo[]
}

/** Tarjeta con el mismo estilo que las de Ceremonia y Recepción. Solo se muestra si hay datos bancarios. */
export function ApoyoEconomico({ cuentas = cuentasApoyo }: PropsApoyoEconomico) {
  const [abierto, setAbierto] = useState(false)
  if (cuentas.length === 0) return null
  const { regalos } = evento

  return (
    <Seccion id="apoyo-economico" fondo="gris" compacta>
      <div className={styles.tarjeta}>
        <Icono nombre="billetera" tamaño={30} className={styles.icono} />
        <h2 id="apoyo-economico-titulo" className={styles.titulo}>
          {regalos.tituloApoyo}
        </h2>
        <p className={styles.texto}>{cuentas.length > 1 ? regalos.textoApoyoVarias : regalos.textoApoyo}</p>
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
          {abierto && cuentas.map((cuenta, indice) => (
            <div
              key={`${cuenta.banco}-${cuenta.titular}-${indice}`}
              className={styles.cuenta}
              role="group"
              aria-label={`${cuenta.banco}, ${cuenta.titular}`}
            >
              <DatosBancarios datos={cuenta} />
            </div>
          ))}
        </div>
      </div>
    </Seccion>
  )
}
