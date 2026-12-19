import { apoyoEconomico } from '../../config/apoyo'
import { evento } from '../../config/evento'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import { ApoyoEconomico } from './ApoyoEconomico'
import styles from './MesaRegalos.module.css'

/** Mesas de regalos y aviso de lluvia de sobres. */
export function MesaRegalos() {
  return (
    <Seccion id="mesa-de-regalos" titulo="Mesa de regalos" fondo="marfil">
      <p className={styles.texto}>{evento.mesaRegalos.texto}</p>
      <div className={styles.tarjetas}>
        {evento.mesaRegalos.mesas.map((mesa) => (
          <article key={mesa.tienda} className={styles.tarjeta}>
            <Icono nombre="regalo" tamaño={28} className={styles.icono} />
            <h3 className={styles.tienda}>{mesa.tienda}</h3>
            <p className={styles.numeroEvento}>No. de evento: {mesa.evento}</p>
            <a className="boton-secundario" href={mesa.url} target="_blank" rel="noopener noreferrer">
              Ver mesa
            </a>
          </article>
        ))}
      </div>
      <ApoyoEconomico datos={apoyoEconomico} />
      {evento.mesaRegalos.lluviaDeSobres && (
        <aside className={styles.sobres}>
          <h3 className={styles.tituloSobres}>Lluvia de sobres</h3>
          <p>{evento.mesaRegalos.textoSobres}</p>
        </aside>
      )}
    </Seccion>
  )
}
