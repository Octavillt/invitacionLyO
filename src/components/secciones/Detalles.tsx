import type { LugarEvento } from '../../config/evento'
import { evento } from '../../config/evento'
import { descargarIcs, urlGoogleCalendar } from '../../lib/calendario'
import { urlGoogleMaps, urlWaze } from '../../lib/mapas'
import { Icono } from '../decoracion/Icono'
import { Seccion } from '../Seccion'
import styles from './Detalles.module.css'

interface PropsLugar {
  datos: LugarEvento
}

/** Tarjeta de un lugar (ceremonia o recepción) con enlaces para llegar. */
function TarjetaLugar({ datos }: PropsLugar) {
  return (
    <article className={styles.tarjeta}>
      <Icono nombre="ubicacion" tamaño={30} className={styles.icono} />
      <h3 className={styles.titulo}>{datos.titulo}</h3>
      <p className={styles.hora}>
        <Icono nombre="reloj" tamaño={18} className={styles.iconoMenudo} />
        {datos.hora}
      </p>
      <p className={styles.lugar}>{datos.lugar}</p>
      <p className={styles.direccion}>{datos.direccion}</p>
      <div className={styles.acciones}>
        <a
          className="boton"
          href={datos.mapsUrl ?? urlGoogleMaps(datos.mapsQuery)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Maps
        </a>
        <a className="boton-secundario" href={urlWaze(datos.mapsQuery)} target="_blank" rel="noopener noreferrer">
          Waze
        </a>
      </div>
    </article>
  )
}

/** Ceremonia y recepción, con accesos en mapa y opciones de calendario. */
export function Detalles() {
  return (
    <Seccion id="detalles" titulo="Detalles del evento" fondo="gris">
      <div className={styles.tarjetas}>
        <TarjetaLugar datos={evento.ceremonia} />
        <TarjetaLugar datos={evento.recepcion} />
      </div>
      <div className={styles.calendario}>
        <a className="boton" href={urlGoogleCalendar(evento)} target="_blank" rel="noopener noreferrer">
          <Icono nombre="calendario" tamaño={18} />
          Agregar a Google Calendar
        </a>
        <button type="button" className="boton-secundario" onClick={() => descargarIcs(evento)}>
          Descargar .ics
        </button>
      </div>
    </Seccion>
  )
}
