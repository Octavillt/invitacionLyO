import { evento } from '../../config/evento'
import styles from './Pie.module.css'

/** Cierre de la invitación: monograma, fecha y contactos de WhatsApp. */
export function Pie() {
  return (
    <footer className={styles.pie}>
      <p className={styles.monograma}>{evento.novios.monograma}</p>
      <p className={styles.fecha}>{evento.fechaTexto}</p>
      <p className={styles.amor}>Con amor, {evento.novios.nombres}</p>
      {evento.contactoWhatsApp.length > 0 && (
        <div className={styles.contactos}>
          {evento.contactoWhatsApp.map((contacto) => (
            <a
              key={contacto.telefono}
              className={styles.contacto}
              href={`https://wa.me/${contacto.telefono}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {contacto.nombre}
            </a>
          ))}
        </div>
      )}
    </footer>
  )
}
