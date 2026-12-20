import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { EstadoInvitacion } from '../lib/api'
import { ErrorDeApi } from '../lib/api'
import { evento } from '../config/evento'
import type { ClientePanel, DatosPanel, InvitadoPanel } from '../lib/apiPanel'
import {
  calcularTotales,
  contarPorEstado,
  enlaceRecordatorio,
  filtrarInvitados,
  formatearFecha,
  generarCsv,
  listarGrupos,
  listarMensajes,
  listarRestricciones,
  nombreArchivoCsv,
  textoFilasOmitidas,
  type FiltroEstado,
  type Filtros,
} from './resumen'
import styles from './Panel.module.css'

/** Clave con la que el PIN queda guardado solo durante la sesión de la pestaña. */
const CLAVE = 'panel-lyo-pin'

const ETIQUETAS: Record<EstadoInvitacion, string> = {
  confirmado: 'Confirmado',
  no_asiste: 'No asiste',
  pendiente: 'Pendiente',
}

interface PropsPanel {
  cliente: ClientePanel | null
  almacen?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

/** Aviso con el que se explica cada error del servidor (la sesión nunca se guarda si falla el acceso). */
function textoDeError(error: unknown): string {
  if (error instanceof ErrorDeApi && error.codigo === 'pin_incorrecto') {
    const restantes = error.intentosRestantes
    if (restantes === null) return 'PIN incorrecto.'
    return restantes === 1 ? 'PIN incorrecto. Te queda 1 intento.' : `PIN incorrecto. Te quedan ${restantes} intentos.`
  }
  if (error instanceof ErrorDeApi && error.codigo === 'bloqueado') {
    return 'Demasiados intentos fallidos. Espera 15 minutos y vuelve a intentarlo.'
  }
  if (error instanceof ErrorDeApi && error.codigo === 'panel_no_configurado') {
    return 'El panel aún no tiene PIN. Agrega la propiedad PIN_PANEL en Apps Script (mínimo 6 caracteres).'
  }
  if (error instanceof ErrorDeApi && error.codigo === 'sin_conexion') {
    return 'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.'
  }
  return 'Algo salió mal en el servidor. Intenta de nuevo en un momento.'
}

/** Errores que significan que el PIN ya no sirve: hay que volver a pedirlo. */
function esErrorDePin(error: unknown): boolean {
  return (
    error instanceof ErrorDeApi &&
    (error.codigo === 'pin_incorrecto' || error.codigo === 'bloqueado' || error.codigo === 'panel_no_configurado')
  )
}

/** "1 lugar" / "4 lugares". */
function lugares(cantidad: number): string {
  return cantidad === 1 ? '1 lugar' : `${cantidad} lugares`
}

/** Panel privado de los novios: pide el PIN y muestra totales, invitaciones y mensajes. */
export function Panel({ cliente, almacen = window.sessionStorage }: PropsPanel) {
  const [pin, setPin] = useState('')
  const [valorPin, setValorPin] = useState('')
  const [datos, setDatos] = useState<DatosPanel | null>(null)
  const [aviso, setAviso] = useState('')
  const [consultando, setConsultando] = useState(false)
  const [cargandoSesion, setCargandoSesion] = useState(() => cliente !== null && almacen.getItem(CLAVE) !== null)
  const campoPin = useRef<HTMLInputElement>(null)
  const prefijo = useId()
  const idPin = `${prefijo}pin`

  // Con un PIN guardado en la sesión se entra sin preguntarlo: una sola consulta al montar.
  useEffect(() => {
    const pinGuardado = almacen.getItem(CLAVE)
    if (cliente === null || pinGuardado === null) return
    let ignorar = false
    cliente.obtenerPanel(pinGuardado).then(
      (panel) => {
        if (ignorar) return
        setPin(pinGuardado)
        setDatos(panel)
        setCargandoSesion(false)
      },
      (error: unknown) => {
        if (ignorar) return
        almacen.removeItem(CLAVE)
        setAviso(textoDeError(error))
        setCargandoSesion(false)
      },
    )
    return () => {
      ignorar = true
    }
  }, [almacen, cliente])

  // Un error del acceso devuelve el foco al campo del PIN, ya vacío y habilitado.
  useEffect(() => {
    if (aviso !== '' && !consultando && !cargandoSesion && datos === null) campoPin.current?.focus()
  }, [aviso, cargandoSesion, consultando, datos])

  /** Entrar con el PIN escrito; solo se guarda en la sesión si el servidor lo acepta. */
  async function entrarPanel(envio: FormEvent<HTMLFormElement>) {
    envio.preventDefault()
    if (cliente === null) return
    const pinEscrito = valorPin.trim()
    if (pinEscrito === '') {
      setAviso('Escribe el PIN.')
      return
    }
    setConsultando(true)
    try {
      const panel = await cliente.obtenerPanel(pinEscrito)
      almacen.setItem(CLAVE, pinEscrito)
      setPin(pinEscrito)
      setDatos(panel)
      setValorPin('')
      setAviso('')
    } catch (error: unknown) {
      setValorPin('')
      setAviso(textoDeError(error))
    } finally {
      setConsultando(false)
    }
  }

  /** "Actualizar": vuelve a pedir el panel con el mismo PIN de la sesión. */
  async function actualizar() {
    if (cliente === null || pin === '') return
    setConsultando(true)
    try {
      const panel = await cliente.obtenerPanel(pin)
      setDatos(panel)
      setAviso('')
    } catch (error: unknown) {
      if (esErrorDePin(error)) {
        // El PIN ya no sirve (lo cambiaron o el panel quedó bloqueado): se cierra la sesión.
        almacen.removeItem(CLAVE)
        setPin('')
        setDatos(null)
      }
      setAviso(textoDeError(error))
    } finally {
      setConsultando(false)
    }
  }

  /** "Salir": olvida el PIN de la sesión y vuelve al formulario vacío, sin avisos. */
  function salir() {
    almacen.removeItem(CLAVE)
    setPin('')
    setDatos(null)
    setValorPin('')
    setAviso('')
  }

  /** "Exportar CSV": descarga TODAS las invitaciones (no solo las filtradas). */
  function exportarCsv() {
    if (datos === null) return
    const blob = new Blob([generarCsv(datos.invitados)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = nombreArchivoCsv(new Date(datos.generado))
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    // Como el .ics de la invitación: Safari y Firefox cancelan la descarga si la URL se
    // libera en el mismo instante del clic; se revoca un momento después.
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }

  if (cliente === null) {
    return (
      <main className={styles.panel}>
        <p className={styles.monograma}>L &amp; O</p>
        <h1 className={styles.titulo}>Panel de invitados</h1>
        <p className={styles.sinConexion}>El panel no está conectado al servidor de confirmaciones.</p>
      </main>
    )
  }

  if (cargandoSesion) {
    return (
      <main className={styles.panel}>
        <p className={styles.monograma}>L &amp; O</p>
        <h1 className={styles.titulo}>Panel de invitados</h1>
        <p role="status" className={styles.detalle}>
          Cargando el panel…
        </p>
      </main>
    )
  }

  if (datos === null) {
    return (
      <main className={styles.panel}>
        <p className={styles.monograma}>L &amp; O</p>
        <h1 className={styles.titulo}>Panel de invitados</h1>
        <form className={styles.acceso} noValidate onSubmit={entrarPanel}>
          <label className={styles.etiqueta} htmlFor={idPin}>
            PIN
          </label>
          <input
            className={styles.control}
            id={idPin}
            ref={campoPin}
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            value={valorPin}
            onChange={(cambio) => setValorPin(cambio.target.value)}
            disabled={consultando}
          />
          {aviso !== '' && (
            <p role="alert" className={styles.error}>
              {aviso}
            </p>
          )}
          <button type="submit" className="boton" disabled={consultando}>
            {consultando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className={styles.panel}>
      <p className={styles.monograma}>L &amp; O</p>
      <h1 className={styles.titulo}>Panel de invitados</h1>
      <p className={styles.detalle}>{`Actualizado: ${formatearFecha(datos.generado)}`}</p>
      <div className={styles.acciones}>
        <button type="button" className="boton-secundario" onClick={actualizar} disabled={consultando}>
          {consultando ? 'Actualizando…' : 'Actualizar'}
        </button>
        <button type="button" className="boton" onClick={exportarCsv}>
          Exportar CSV
        </button>
        <button type="button" className="boton-secundario" onClick={salir}>
          Salir
        </button>
      </div>
      {aviso !== '' && (
        <p role="alert" className={styles.error}>
          {aviso}
        </p>
      )}
      {textoFilasOmitidas(datos.omitidas) !== '' && (
        <p className={styles.detalle}>{textoFilasOmitidas(datos.omitidas)}</p>
      )}
      {!datos.abierta && (
        <p className={styles.detalle}>{`El plazo para confirmar terminó el ${evento.confirmacion.fechaLimiteTexto}.`}</p>
      )}
      <Resumen invitados={datos.invitados} />
      <ListaInvitados datos={datos} prefijo={prefijo} />
      <Restricciones invitados={datos.invitados} prefijo={prefijo} />
      <Mensajes invitados={datos.invitados} prefijo={prefijo} />
    </main>
  )
}

/** Las 5 tarjetas de totales del tablero. */
function Resumen({ invitados }: { invitados: readonly InvitadoPanel[] }) {
  const totales = calcularTotales(invitados)
  const enviadasTexto = totales.enviadas === 1 ? '1 enviada' : `${totales.enviadas} enviadas`
  return (
    <section aria-label="Resumen" className={styles.resumen}>
      <TarjetaTotal nombre="Invitaciones" numero={totales.invitaciones} detalle={enviadasTexto} />
      <TarjetaTotal nombre="Confirmadas" numero={totales.confirmadas} />
      <TarjetaTotal nombre="Personas confirmadas" numero={totales.personas} detalle={`de ${lugares(totales.lugares)}`} />
      <TarjetaTotal nombre="No asisten" numero={totales.noAsisten} />
      <TarjetaTotal nombre="Pendientes" numero={totales.pendientes} detalle={lugares(totales.lugaresPendientes)} />
    </section>
  )
}

function TarjetaTotal({ nombre, numero, detalle }: { nombre: string; numero: number; detalle?: string }) {
  return (
    <div role="group" aria-label={nombre} className={styles.tarjetaTotal}>
      <p className={styles.numero}>{numero}</p>
      <p className={styles.etiqueta}>{nombre}</p>
      {detalle !== undefined && <p className={styles.detalle}>{detalle}</p>}
    </div>
  )
}

/** La lista de invitaciones con sus filtros (estado, grupo y búsqueda de texto). */
function ListaInvitados({ datos, prefijo }: { datos: DatosPanel; prefijo: string }) {
  const idInvitaciones = `${prefijo}invitaciones`
  const idGrupo = `${prefijo}grupo`
  const idBuscar = `${prefijo}buscar`
  const nombreEstado = `${prefijo}estado`
  const [filtros, setFiltros] = useState<Filtros>({ estado: 'todos', grupo: '', texto: '' })
  const cuenta = contarPorEstado(datos.invitados)
  const grupos = listarGrupos(datos.invitados)
  const filtradas = filtrarInvitados(datos.invitados, filtros)
  const cambiarEstado = (estado: FiltroEstado) => setFiltros((previo) => ({ ...previo, estado }))

  return (
    <section aria-labelledby={idInvitaciones} className={styles.seccion}>
      <h2 id={idInvitaciones} className={styles.subtitulo}>
        Invitaciones
      </h2>
      <fieldset className={styles.grupoEstado}>
        <legend>Estado</legend>
        <div className={styles.opciones}>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={nombreEstado}
              checked={filtros.estado === 'todos'}
              onChange={() => cambiarEstado('todos')}
            />
            {`Todos (${cuenta.todos})`}
          </label>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={nombreEstado}
              checked={filtros.estado === 'confirmado'}
              onChange={() => cambiarEstado('confirmado')}
            />
            {`Confirmados (${cuenta.confirmado})`}
          </label>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={nombreEstado}
              checked={filtros.estado === 'no_asiste'}
              onChange={() => cambiarEstado('no_asiste')}
            />
            {`No asisten (${cuenta.no_asiste})`}
          </label>
          <label className={styles.opcion}>
            <input
              type="radio"
              name={nombreEstado}
              checked={filtros.estado === 'pendiente'}
              onChange={() => cambiarEstado('pendiente')}
            />
            {`Pendientes (${cuenta.pendiente})`}
          </label>
        </div>
      </fieldset>
      {grupos.length > 0 && (
        <div className={styles.campo}>
          <label className={styles.etiqueta} htmlFor={idGrupo}>
            Grupo
          </label>
          <select
            className={styles.control}
            id={idGrupo}
            value={filtros.grupo}
            onChange={(cambio) => setFiltros((previo) => ({ ...previo, grupo: cambio.target.value }))}
          >
            <option value="">Todos los grupos</option>
            {grupos.map((grupo) => (
              <option key={grupo} value={grupo}>
                {grupo}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className={styles.campo}>
        <label className={styles.etiqueta} htmlFor={idBuscar}>
          Buscar
        </label>
        <input
          className={styles.control}
          id={idBuscar}
          type="search"
          value={filtros.texto}
          onChange={(cambio) => setFiltros((previo) => ({ ...previo, texto: cambio.target.value }))}
        />
      </div>
      <p aria-live="polite" className={styles.detalle}>{`Mostrando ${filtradas.length} de ${datos.invitados.length}`}</p>
      {filtradas.length === 0 ? (
        <p className={styles.detalle}>No hay invitaciones con estos filtros.</p>
      ) : (
        <ul aria-label="Invitados" className={styles.lista}>
          {filtradas.map((invitado, indice) => (
            <TarjetaInvitado key={`${indice}-${invitado.nombre}`} invitado={invitado} />
          ))}
        </ul>
      )}
    </section>
  )
}

function TarjetaInvitado({ invitado }: { invitado: InvitadoPanel }) {
  const enlace = enlaceRecordatorio(invitado)
  const chip =
    invitado.estado === 'confirmado'
      ? styles.confirmado
      : invitado.estado === 'no_asiste'
        ? styles.noAsiste
        : styles.pendiente
  const lugaresTexto =
    invitado.estado === 'confirmado'
      ? invitado.pases === 1
        ? `${invitado.asistentes} de 1 lugar`
        : `${invitado.asistentes} de ${invitado.pases} lugares`
      : lugares(invitado.pases)
  return (
    <li className={styles.tarjeta}>
      <h3 className={styles.nombre}>{invitado.nombre}</h3>
      <p className={styles.encabezadoTarjeta}>
        <span className={chip}>{ETIQUETAS[invitado.estado]}</span>
        <span className={styles.detalle}>{lugaresTexto}</span>
        {invitado.grupo.trim() !== '' && <span className={styles.detalle}>{invitado.grupo}</span>}
      </p>
      {!invitado.enviada && <p className={styles.sinEnviar}>Invitación sin enviar</p>}
      {invitado.nombres.length > 0 && <p className={styles.detalle}>{invitado.nombres.join(', ')}</p>}
      {invitado.restricciones.trim() !== '' && (
        <p className={styles.detalle}>{`Restricciones: ${invitado.restricciones}`}</p>
      )}
      {invitado.mensaje.trim() !== '' && <p className={styles.mensaje}>{invitado.mensaje}</p>}
      {invitado.notas.trim() !== '' && <p className={styles.detalle}>{`Notas: ${invitado.notas}`}</p>}
      {invitado.fecha !== '' && <p className={styles.detalle}>{`Respondió el ${formatearFecha(invitado.fecha)}`}</p>}
      {enlace !== null && (
        <a
          className={`boton ${styles.botonWhatsApp}`}
          href={enlace}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Recordar por WhatsApp a ${invitado.nombre}`}
        >
          Recordar por WhatsApp
        </a>
      )}
    </li>
  )
}

/** Restricciones alimentarias de las invitaciones confirmadas. */
function Restricciones({ invitados, prefijo }: { invitados: readonly InvitadoPanel[]; prefijo: string }) {
  const id = `${prefijo}restricciones`
  const lista = listarRestricciones(invitados)
  return (
    <section aria-labelledby={id} className={styles.seccion}>
      <h2 id={id} className={styles.subtitulo}>
        Restricciones alimentarias
      </h2>
      {lista.length === 0 ? (
        <p className={styles.detalle}>Nadie ha indicado restricciones.</p>
      ) : (
        <ul className={styles.lista}>
          {lista.map((item, indice) => (
            <li key={indice} className={styles.tarjeta}>
              <strong className={styles.nombre}>{item.nombre}</strong>: {item.texto}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Mensajes que dejaron los invitados, del más reciente al más antiguo. */
function Mensajes({ invitados, prefijo }: { invitados: readonly InvitadoPanel[]; prefijo: string }) {
  const id = `${prefijo}mensajes`
  const lista = listarMensajes(invitados)
  return (
    <section aria-labelledby={id} className={styles.seccion}>
      <h2 id={id} className={styles.subtitulo}>
        Mensajes para los novios
      </h2>
      {lista.length === 0 ? (
        <p className={styles.detalle}>Todavía no hay mensajes.</p>
      ) : (
        <ul className={styles.lista}>
          {lista.map((item, indice) => (
            <li key={indice} className={styles.tarjeta}>
              <p className={styles.mensaje}>{item.texto}</p>
              <p className={styles.detalle}>{`— ${item.nombre}, ${formatearFecha(item.fecha)}`}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
