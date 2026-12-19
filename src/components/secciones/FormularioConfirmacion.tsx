import { useId, useState, type ChangeEvent, type FormEvent } from 'react'
import { ErrorDeApi, type Invitacion } from '../../lib/api'
import { borradorDesde, borradorVacio, validarRespuesta, type BorradorRespuesta, type ErroresRespuesta } from '../../lib/validacion'
import { useInvitacion } from '../contextoInvitacion'
import styles from './Confirmacion.module.css'

interface PropsFormulario {
  invitacion: Invitacion
  /** Se llama cuando la respuesta se envió y quedó guardada. */
  alEnviar: () => void
  /** Vuelve a la respuesta guardada sin enviar nada. */
  alCancelar?: () => void
}

/** Formulario de confirmación: pregunta si asistirán, cuántos y con qué nombres. */
export function FormularioConfirmacion({ invitacion, alEnviar, alCancelar }: PropsFormulario) {
  const { enviar } = useInvitacion()
  const prefijo = useId()
  const idSi = `${prefijo}si`
  const idNo = `${prefijo}no`
  const idErrorAsistira = `${prefijo}error-asistira`
  const idAsistentes = `${prefijo}asistentes`
  const idErrorAsistentes = `${prefijo}error-asistentes`
  const idNombre = (indice: number) => `${prefijo}nombre-${indice}`
  const idErrorNombre = (indice: number) => `${prefijo}error-nombre-${indice}`
  const idRestricciones = `${prefijo}restricciones`
  const idErrorRestricciones = `${prefijo}error-restricciones`
  const idMensaje = `${prefijo}mensaje`
  const idErrorMensaje = `${prefijo}error-mensaje`

  const [borrador, setBorrador] = useState<BorradorRespuesta>(() =>
    invitacion.respuesta ? borradorDesde(invitacion.respuesta) : borradorVacio(),
  )
  const [errores, setErrores] = useState<ErroresRespuesta>({})
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  const marcarAsistira = (asistira: boolean) => {
    setBorrador((previo) => ({ ...previo, asistira }))
    setErrores((previo) => ({ ...previo, asistira: undefined }))
  }

  const cambiarAsistentes = (cambio: ChangeEvent<HTMLSelectElement>) => {
    const asistentes = Number(cambio.target.value)
    setBorrador((previo) => {
      const nombres = [...previo.nombres]
      while (nombres.length < asistentes) nombres.push('')
      return { ...previo, asistentes, nombres }
    })
    setErrores((previo) => ({ ...previo, asistentes: undefined }))
  }

  const cambiarNombre = (indice: number) => (cambio: ChangeEvent<HTMLInputElement>) => {
    setBorrador((previo) => {
      const nombres = [...previo.nombres]
      nombres[indice] = cambio.target.value
      return { ...previo, nombres }
    })
    setErrores((previo) => ({
      ...previo,
      nombres: previo.nombres?.map((error, posicion) => (posicion === indice ? undefined : error)),
    }))
  }

  const cambiarRestricciones = (cambio: ChangeEvent<HTMLTextAreaElement>) => {
    setBorrador((previo) => ({ ...previo, restricciones: cambio.target.value }))
    setErrores((previo) => ({ ...previo, restricciones: undefined }))
  }

  const cambiarMensaje = (cambio: ChangeEvent<HTMLTextAreaElement>) => {
    setBorrador((previo) => ({ ...previo, mensaje: cambio.target.value }))
    setErrores((previo) => ({ ...previo, mensaje: undefined }))
  }

  /** Pasa el foco al primer campo con error: asistencia, asistentes, nombre, restricciones o mensaje. */
  function enfocarPrimerError(erroresFormulario: ErroresRespuesta) {
    let id: string | undefined
    if (erroresFormulario.asistira) {
      id = idSi
    } else if (erroresFormulario.asistentes) {
      id = idAsistentes
    } else {
      const indice = erroresFormulario.nombres?.findIndex((error) => error !== undefined) ?? -1
      if (indice >= 0) id = idNombre(indice)
      else if (erroresFormulario.restricciones) id = idRestricciones
      else if (erroresFormulario.mensaje) id = idMensaje
    }
    if (id) document.getElementById(id)?.focus()
  }

  async function enviarFormulario(envio: FormEvent<HTMLFormElement>) {
    envio.preventDefault()
    const resultado = validarRespuesta(borrador, invitacion.pases)
    if (!resultado.valido) {
      setErrores(resultado.errores)
      enfocarPrimerError(resultado.errores)
      return
    }
    setEnviando(true)
    setErrorEnvio(null)
    try {
      await enviar(resultado.datos)
      alEnviar()
    } catch (error) {
      setEnviando(false)
      if (error instanceof ErrorDeApi && error.codigo === 'sin_conexion') {
        setErrorEnvio('No pudimos enviar tu respuesta. Revisa tu conexión e inténtalo de nuevo.')
      } else if (error instanceof ErrorDeApi && error.codigo === 'excede_pases') {
        setErrorEnvio(
          invitacion.pases === 1
            ? 'Solo tenemos 1 lugar reservado para ti.'
            : `Solo tenemos ${invitacion.pases} lugares reservados para ustedes.`,
        )
      } else {
        setErrorEnvio('Algo salió mal al enviar tu respuesta. Inténtalo de nuevo en unos minutos.')
      }
    }
  }

  return (
    <form noValidate onSubmit={enviarFormulario}>
      <fieldset className={styles.grupo} aria-describedby={errores.asistira ? idErrorAsistira : undefined}>
        <legend>¿Podrán acompañarnos?</legend>
        <div className={styles.opciones}>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={`${prefijo}asistira`}
              id={idSi}
              checked={borrador.asistira === true}
              onChange={() => marcarAsistira(true)}
            />
            Sí, con gusto
          </label>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={`${prefijo}asistira`}
              id={idNo}
              checked={borrador.asistira === false}
              onChange={() => marcarAsistira(false)}
            />
            No, lamentablemente
          </label>
        </div>
        {errores.asistira && (
          <p id={idErrorAsistira} className={styles.error}>
            {errores.asistira}
          </p>
        )}
      </fieldset>

      {borrador.asistira === true && (
        <>
          {invitacion.pases > 1 && (
            <div className={styles.campo}>
              <label htmlFor={idAsistentes}>¿Cuántas personas asistirán?</label>
              <select
                id={idAsistentes}
                value={String(borrador.asistentes)}
                onChange={cambiarAsistentes}
                aria-invalid={errores.asistentes ? 'true' : undefined}
                aria-describedby={errores.asistentes ? idErrorAsistentes : undefined}
              >
                {Array.from({ length: invitacion.pases }, (_, indice) => indice + 1).map((asistentes) => (
                  <option key={asistentes} value={String(asistentes)}>
                    {asistentes === 1 ? '1 persona' : `${asistentes} personas`}
                  </option>
                ))}
              </select>
              {errores.asistentes && (
                <p id={idErrorAsistentes} className={styles.error}>
                  {errores.asistentes}
                </p>
              )}
            </div>
          )}

          {Array.from({ length: borrador.asistentes }, (_, indice) => indice).map((indice) => {
            const errorNombre = errores.nombres?.[indice]
            return (
              <div key={indice} className={styles.campo}>
                <label htmlFor={idNombre(indice)}>{`Nombre de la persona ${indice + 1}`}</label>
                <input
                  type="text"
                  id={idNombre(indice)}
                  value={borrador.nombres[indice] ?? ''}
                  onChange={cambiarNombre(indice)}
                  autoComplete={indice === 0 ? 'name' : 'off'}
                  aria-invalid={errorNombre ? 'true' : undefined}
                  aria-describedby={errorNombre ? idErrorNombre(indice) : undefined}
                />
                {errorNombre && (
                  <p id={idErrorNombre(indice)} className={styles.error}>
                    {errorNombre}
                  </p>
                )}
              </div>
            )
          })}

          <div className={styles.campo}>
            <label htmlFor={idRestricciones}>Restricciones alimentarias (opcional)</label>
            <textarea
              id={idRestricciones}
              rows={2}
              placeholder="Alergias, vegetariano, sin gluten…"
              value={borrador.restricciones}
              onChange={cambiarRestricciones}
              aria-invalid={errores.restricciones ? 'true' : undefined}
              aria-describedby={errores.restricciones ? idErrorRestricciones : undefined}
            />
            {errores.restricciones && (
              <p id={idErrorRestricciones} className={styles.error}>
                {errores.restricciones}
              </p>
            )}
          </div>
        </>
      )}

      <div className={styles.campo}>
        <label htmlFor={idMensaje}>Mensaje para los novios (opcional)</label>
        <textarea
          id={idMensaje}
          rows={3}
          value={borrador.mensaje}
          onChange={cambiarMensaje}
          aria-invalid={errores.mensaje ? 'true' : undefined}
          aria-describedby={errores.mensaje ? idErrorMensaje : undefined}
        />
        {errores.mensaje && (
          <p id={idErrorMensaje} className={styles.error}>
            {errores.mensaje}
          </p>
        )}
      </div>

      {errorEnvio && (
        <p role="alert" className={styles.errorEnvio}>
          {errorEnvio}
        </p>
      )}

      <div className={styles.acciones}>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar confirmación'}
        </button>
        {alCancelar && (
          <button type="button" className="boton-secundario" onClick={alCancelar} disabled={enviando}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
