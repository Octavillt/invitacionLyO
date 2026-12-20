import { useState } from 'react'
import { evento } from '../../config/evento'
import { descargarIcs, urlGoogleCalendar } from '../../lib/calendario'
import type { Invitacion } from '../../lib/api'
import { Icono } from '../decoracion/Icono'
import { useInvitacion, type EstadoCarga } from '../contextoInvitacion'
import { Seccion } from '../Seccion'
import { FormularioConfirmacion } from './FormularioConfirmacion'
import { ResumenRespuesta } from './ResumenRespuesta'
import styles from './Confirmacion.module.css'

/** Aviso para los estados en los que todavía no hay invitación que responder. */
function AvisoCarga({ estado, reintentar }: { estado: EstadoCarga; reintentar: () => void }) {
  if (estado.tipo === 'sin-codigo') {
    return (
      <div className={styles.recuadro} role="note">
        <p>Para confirmar, abre el link personal que te enviamos por WhatsApp.</p>
      </div>
    )
  }
  if (estado.tipo === 'sin-api') {
    return (
      <div className={styles.recuadro} role="note">
        <p>Muy pronto podrás confirmar desde tu invitación personal.</p>
      </div>
    )
  }
  if (estado.tipo === 'cargando') {
    return (
      <div className={styles.recuadro} role="status">
        <p>Cargando tu invitación…</p>
      </div>
    )
  }
  if (estado.tipo === 'invalido') {
    return (
      <div className={styles.recuadro} role="alert">
        <p>No encontramos tu invitación. Revisa que el link esté completo, tal como te lo enviamos.</p>
      </div>
    )
  }
  return (
    <div className={styles.recuadro} role="alert">
      <p>No pudimos cargar tu invitación. Revisa tu conexión e inténtalo de nuevo.</p>
      <button type="button" className="boton" onClick={reintentar}>
        Reintentar
      </button>
    </div>
  )
}

/** La invitación ya cargó: formulario, respuesta guardada o aviso de plazo terminado. */
function ConfirmacionLista({ invitacion }: { invitacion: Invitacion }) {
  const [editando, setEditando] = useState(false)
  const [recienEnviada, setRecienEnviada] = useState(false)

  if (!invitacion.abierta) {
    return (
      <div className={`${styles.recuadro} ${styles.izquierda}`}>
        <p className={styles.plazo}>{`El plazo para confirmar terminó el ${evento.confirmacion.fechaLimiteTexto}.`}</p>
        {invitacion.respuesta && (
          <ResumenRespuesta titulo="Tu respuesta" respuesta={invitacion.respuesta} pases={invitacion.pases} />
        )}
      </div>
    )
  }

  if (invitacion.respuesta && !editando) {
    return (
      <div className={`${styles.recuadro} ${styles.izquierda}`} role={recienEnviada ? 'status' : undefined}>
        <ResumenRespuesta
          titulo={recienEnviada ? `¡Gracias, ${invitacion.nombre}!` : 'Ya recibimos tu respuesta'}
          respuesta={invitacion.respuesta}
          pases={invitacion.pases}
          enfocar={recienEnviada}
        />
        <div className={styles.acciones}>
          {invitacion.respuesta.asistira && (
            <>
              <a className="boton" href={urlGoogleCalendar(evento)} target="_blank" rel="noopener noreferrer">
                <Icono nombre="calendario" tamaño={18} />
                Agregar a Google Calendar
              </a>
              <button type="button" className="boton-secundario" onClick={() => descargarIcs(evento)}>
                <Icono nombre="calendario" tamaño={18} />
                Descargar .ics
              </button>
            </>
          )}
          <button
            type="button"
            className="boton-secundario"
            onClick={() => {
              setEditando(true)
              setRecienEnviada(false)
            }}
          >
            Cambiar mi respuesta
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`${styles.recuadro} ${styles.izquierda}`}>
      <FormularioConfirmacion
        invitacion={invitacion}
        alEnviar={() => {
          setEditando(false)
          setRecienEnviada(true)
        }}
        alCancelar={invitacion.respuesta ? () => setEditando(false) : undefined}
      />
    </div>
  )
}

/** Sección de confirmación: muestra el formulario de la invitación del link personal, o su respuesta. */
export function Confirmacion() {
  const { estado, reintentar } = useInvitacion()

  return (
    <Seccion id="confirmacion" titulo="Confirma tu asistencia" fondo="cielo" nubes>
      <p className={styles.texto}>{evento.confirmacion.texto}</p>
      <p className={styles.limite}>
        <Icono nombre="calendario" tamaño={18} className={styles.icono} />
        Fecha límite: <strong>{evento.confirmacion.fechaLimiteTexto}</strong>
      </p>
      {estado.tipo === 'lista' ? (
        <ConfirmacionLista invitacion={estado.invitacion} />
      ) : (
        <AvisoCarga estado={estado} reintentar={reintentar} />
      )}
    </Seccion>
  )
}
