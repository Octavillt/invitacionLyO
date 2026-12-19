import { useEffect, useState } from 'react'
import type { ApoyoEconomico as DatosApoyo } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import styles from './ApoyoEconomico.module.css'

/** Una fila de datos de la tarjeta: texto plano o número con botón de copiar. */
interface Fila {
  readonly etiqueta: string
  readonly valor: string
  /** Sufijo del aria-label del botón ("Copiar CLABE"); ausente en filas de texto. */
  readonly clave?: 'CLABE' | 'cuenta' | 'tarjeta'
  /** Aviso que se muestra tras copiar ("CLABE copiada"). */
  readonly aviso?: string
}

interface PropsApoyoEconomico {
  datos: DatosApoyo | null
}

/** Agrupa un número de 4 en 4 dígitos con espacios para leerlo con facilidad. */
const agrupar = (numero: string): string => numero.replace(/(\d{4})(?=\d)/g, '$1 ')

/**
 * Copia texto al portapapeles sin espacios. Si la API del portapapeles no
 * existe o falla (p. ej. sin permiso), respaldo con un <textarea> temporal
 * y document.execCommand('copy').
 */
async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    if (typeof navigator.clipboard?.writeText === 'function') {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // Sin permiso o sin API: se prueba el respaldo de abajo.
  }
  const area = document.createElement('textarea')
  area.value = texto
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let copiado = false
  try {
    copiado = document.execCommand('copy')
  } catch {
    copiado = false
  }
  area.remove()
  return copiado
}

/** Tarjeta de "Apoyo económico" dentro de Mesa de regalos; sin datos no se renderiza. */
export function ApoyoEconomico({ datos }: PropsApoyoEconomico) {
  const [aviso, setAviso] = useState<string | null>(null)

  // El aviso de "… copiada" se limpia a los 2.5 segundos.
  useEffect(() => {
    if (aviso === null) return
    const limpiar = window.setTimeout(() => setAviso(null), 2_500)
    return () => window.clearTimeout(limpiar)
  }, [aviso])

  if (datos === null) return null

  const filas: Fila[] = [
    { etiqueta: 'Banco', valor: datos.banco },
    { etiqueta: 'Titular', valor: datos.titular },
  ]
  if (datos.clabe !== undefined) {
    filas.push({ etiqueta: 'CLABE interbancaria', valor: datos.clabe, clave: 'CLABE', aviso: 'CLABE copiada' })
  }
  if (datos.cuenta !== undefined) {
    filas.push({ etiqueta: 'Número de cuenta', valor: datos.cuenta, clave: 'cuenta', aviso: 'Cuenta copiada' })
  }
  if (datos.tarjeta !== undefined) {
    filas.push({ etiqueta: 'Número de tarjeta', valor: datos.tarjeta, clave: 'tarjeta', aviso: 'Tarjeta copiada' })
  }

  const copiar = async (fila: Fila): Promise<void> => {
    if (await copiarAlPortapapeles(fila.valor)) setAviso(fila.aviso ?? null)
  }

  return (
    <article aria-labelledby="apoyo-titulo" className={styles.tarjeta}>
      <Icono nombre="sobre" tamaño={28} className={styles.icono} />
      <h3 id="apoyo-titulo" className={styles.titulo}>
        {evento.mesaRegalos.apoyo.titulo}
      </h3>
      <p className={styles.texto}>{evento.mesaRegalos.apoyo.texto}</p>
      <dl className={styles.datos}>
        {filas.map((fila) => (
          <div key={fila.etiqueta} className={styles.fila}>
            <dt className={styles.etiqueta}>{fila.etiqueta}</dt>
            <dd className={styles.valor}>
              {fila.clave === undefined ? (
                fila.valor
              ) : (
                <>
                  <span className={styles.numero}>{agrupar(fila.valor)}</span>
                  <button
                    type="button"
                    className={`boton-secundario ${styles.copiar}`}
                    aria-label={`Copiar ${fila.clave}`}
                    onClick={() => void copiar(fila)}
                  >
                    Copiar
                  </button>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {/* Siempre presente: el lector de pantalla anuncia los cambios de texto. */}
      <p role="status" aria-live="polite" className={styles.aviso}>
        {aviso}
      </p>
    </article>
  )
}
