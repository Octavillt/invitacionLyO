import type { ReactNode } from 'react'
import { useAparecer } from '../hooks/useAparecer'
import { Nubes } from './decoracion/Nubes'
import { Separador } from './decoracion/Separador'
import styles from './Seccion.module.css'

/** Fondos alternables de las secciones. */
export type FondoSeccion = 'marfil' | 'cielo' | 'gris'

interface PropsSeccion {
  /** Identificador del elemento; también forma el id del encabezado `${id}-titulo`. */
  id: string
  /**
   * Título de la sección. Si se omite, el contenido debe traer su propio
   * encabezado con id `${id}-titulo` (requisito de aria-labelledby).
   */
  titulo?: string
  fondo?: FondoSeccion
  /** Menos espacio arriba y abajo, para secciones discretas. */
  compacta?: boolean
  /** Muestra una banda de nubes en el borde inferior, a todo el ancho de la sección. */
  nubes?: boolean
  children: ReactNode
}

/** Marco común de sección: título, separador, contenido centrado y aparición suave. */
export function Seccion({ id, titulo, fondo = 'marfil', compacta = false, nubes = false, children }: PropsSeccion) {
  const referencia = useAparecer<HTMLElement>()
  const clases = [styles.seccion, styles[fondo] ?? '', compacta ? styles.compacta : '', nubes ? styles.conNubes : '', 'aparecer']
    .filter(Boolean)
    .join(' ')

  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className={clases} ref={referencia}>
      {nubes && <Nubes className={styles.nubes} />}
      <div className={styles.contenido}>
        {titulo !== undefined && (
          <>
            <h2 id={`${id}-titulo`} className={styles.titulo}>
              {titulo}
            </h2>
            <Separador className={styles.separador} />
          </>
        )}
        {children}
      </div>
    </section>
  )
}
