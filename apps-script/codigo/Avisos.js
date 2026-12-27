/** "asistirán 2 de 4" / "asistirá 1 de 1" / "no podrá asistir". */
function resumenAsistencia(asistira, asistentes, pases) {
  if (!asistira) return 'no podrá asistir'
  return (asistentes === 1 ? 'asistirá ' : 'asistirán ') + asistentes + ' de ' + pases
}

function describirAnterior(anterior, pases) {
  if (!anterior) return 'sin datos'
  if (!anterior.asistira) return 'no podía asistir'
  return resumenAsistencia(true, anterior.asistentes, pases) + ' (' + anterior.nombres.join(', ') + ')'
}

/** Asunto, cuerpo del correo y texto del WhatsApp de una respuesta. */
function textosDeAviso(aviso) {
  const { invitado, datos } = aviso
  const asunto =
    (aviso.esCambio ? 'Cambio de respuesta: ' : 'Confirmación: ') +
    invitado.nombre + ' — ' + resumenAsistencia(datos.asistira, datos.asistentes, invitado.pases)
  const detalle = []
  if (datos.asistira) {
    detalle.push('Asistentes: ' + datos.nombres.join(', '))
    if (datos.restricciones) detalle.push('Restricciones alimentarias: ' + datos.restricciones)
  }
  if (datos.mensaje) detalle.push('Mensaje: “' + datos.mensaje + '”')
  if (aviso.esCambio) detalle.push('Respuesta anterior: ' + describirAnterior(aviso.anterior, invitado.pases))
  const conteo =
    'Llevan ' + plural(aviso.totales.personas, 'persona confirmada', 'personas confirmadas') +
    ' y ' + plural(aviso.totales.pendientes, 'invitación sin responder', 'invitaciones sin responder') + '.'
  const cuerpo = [asunto, '', ...detalle, '', conteo, '', 'Hoja de invitados: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()].join('\n')
  const whatsapp = [asunto, ...detalle, conteo].join('\n')
  return { asunto, cuerpo, whatsapp }
}

/** Manda un correo y un WhatsApp a cada novio y los anota en "Avisos". Nunca lanza errores al sitio. */
function avisarRespuesta(aviso) {
  const config = configuracion()
  if (config.correos.length === 0 && config.whatsapp.length === 0) return
  const textos = textosDeAviso(aviso)
  config.correos.forEach((correo) => {
    registrarAviso(intentarAviso({ canal: 'Correo', destino: correo, asunto: textos.asunto, texto: textos.cuerpo, intentos: 0 }, config))
  })
  config.whatsapp.forEach((destino) => {
    registrarAviso(intentarAviso({ canal: 'WhatsApp', destino: destino.telefono, asunto: '', texto: textos.whatsapp, intentos: 0 }, config))
  })
}

/** Claves de TextMeBot ya usadas en esta ejecución (Apps Script empieza de cero en cada una). */
var clavesUsadas = {}

/** Lee la respuesta de TextMeBot: '' si salió bien o el texto del error. Sus errores llegan con HTTP 201. */
function errorDeTextMeBot(codigo, contenido) {
  if (codigo < 200 || codigo >= 300) return 'HTTP ' + codigo + ': ' + contenido.slice(0, 200)
  try {
    const datos = JSON.parse(contenido)
    if (!/error|fail/i.test(String(datos.status))) return ''
    return 'TextMeBot: ' + String(datos.comment || contenido).slice(0, 200)
  } catch (error) {
    // No era JSON: se busca el error en el texto, sin etiquetas HTML.
    const texto = contenido.replace(/<[^>]*>/g, '').trim()
    return /error|invalid/i.test(texto) ? 'TextMeBot: ' + texto.slice(0, 200) : ''
  }
}

/**
 * Envía un WhatsApp con TextMeBot. Devuelve '' si salió bien o el texto del error.
 * Va por POST para que la clave no aparezca en la dirección (ni en los errores de conexión)
 * y para que quepan los mensajes largos.
 */
function enviarWhatsApp(destino, texto) {
  if (clavesUsadas[destino.apikey]) Utilities.sleep(PAUSA_WHATSAPP_MS)
  clavesUsadas[destino.apikey] = true
  try {
    const respuesta = UrlFetchApp.fetch(URL_TEXTMEBOT, {
      method: 'post',
      payload: { recipient: destino.telefono, apikey: destino.apikey, text: texto, json: 'yes' },
      muteHttpExceptions: true,
    })
    return errorDeTextMeBot(respuesta.getResponseCode(), respuesta.getContentText())
  } catch (error) {
    return mensajeDeError(error)
  }
}

/**
 * Intenta un aviso y actualiza su estado, intentos y error.
 * Sin cuota de correo no lo intenta (ni cuenta el intento): queda pendiente para el reintento.
 */
function intentarAviso(aviso, config) {
  if (aviso.canal === 'Correo') {
    if (MailApp.getRemainingDailyQuota() < 1) {
      aviso.estado = 'Pendiente'
      aviso.error = 'Cuota diaria de correo agotada; se reintentará más tarde.'
      return aviso
    }
    aviso.intentos++
    try {
      MailApp.sendEmail({ to: aviso.destino, subject: aviso.asunto, body: aviso.texto, name: REMITENTE })
      aviso.error = ''
    } catch (error) {
      aviso.error = mensajeDeError(error)
    }
  } else {
    const destino = config.whatsapp.find((d) => d.telefono === aviso.destino)
    if (!destino) {
      aviso.estado = 'Fallido'
      aviso.error = 'Ese teléfono ya no está en WHATSAPP_NOVIOS.'
      return aviso
    }
    aviso.intentos++
    aviso.error = enviarWhatsApp(destino, aviso.texto)
  }
  if (aviso.error === '') aviso.estado = 'Enviado'
  else aviso.estado = aviso.intentos >= MAX_INTENTOS_AVISO ? 'Fallido' : 'Pendiente'
  return aviso
}

function hojaAvisos() {
  const libro = SpreadsheetApp.getActiveSpreadsheet()
  let hoja = libro.getSheetByName(HOJA_AVISOS)
  if (!hoja) {
    hoja = libro.insertSheet(HOJA_AVISOS)
    hoja.appendRow(ENCABEZADOS_AVISOS)
  }
  return hoja
}

/** Anota un aviso en "Avisos". Nunca escribe la apikey. */
function registrarAviso(aviso) {
  hojaAvisos().appendRow([
    ahora(),
    aviso.canal,
    comoTexto(aviso.destino),
    comoTexto(aviso.asunto),
    comoTexto(aviso.texto),
    aviso.estado,
    aviso.intentos,
    comoTexto(aviso.error),
  ])
}

/** Disparador cada 15 minutos: reintenta los avisos pendientes (hasta 5 intentos). */
function reintentarAvisos() {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_AVISOS)
  if (!hoja || hoja.getLastRow() < 2) return
  const config = configuracion()
  const filas = hoja.getRange(2, 1, hoja.getLastRow() - 1, ENCABEZADOS_AVISOS.length).getValues()
  filas.forEach((valores, indice) => {
    if (textoCelda(valores[5]) !== 'Pendiente') return
    const aviso = {
      canal: textoCelda(valores[1]),
      destino: textoCelda(valores[2]),
      asunto: textoCelda(valores[3]),
      texto: String(valores[4]),
      intentos: Number(valores[6]) || 0,
    }
    intentarAviso(aviso, config)
    hoja.getRange(indice + 2, 6, 1, 3).setValues([[aviso.estado, aviso.intentos, comoTexto(aviso.error)]])
  })
}

/** Menú → Probar avisos: manda un correo y un WhatsApp de prueba y muestra el resultado (no se anota en "Avisos"). */
function probarAvisos() {
  const config = configuracion()
  const faltan = []
  if (config.correos.length === 0) faltan.push('CORREOS_NOVIOS')
  if (config.whatsapp.length === 0) faltan.push('WHATSAPP_NOVIOS')
  if (!config.urlSitio) faltan.push('URL_SITIO')
  const lineas = []
  config.correos.forEach((correo) => {
    try {
      MailApp.sendEmail({
        to: correo,
        subject: 'Prueba de avisos — Invitación Leslie & Octavio',
        body: 'Si te llegó este correo, los avisos de confirmación por correo funcionan.',
        name: REMITENTE,
      })
      lineas.push('Correo a ' + correo + ': enviado')
    } catch (error) {
      lineas.push('Correo a ' + correo + ': falló (' + mensajeDeError(error) + ')')
    }
  })
  config.whatsapp.forEach((destino) => {
    const error = enviarWhatsApp(
      destino,
      'Prueba de avisos de la invitación de Leslie y Octavio: si te llegó este mensaje, los avisos por WhatsApp funcionan.',
    )
    lineas.push('WhatsApp a ' + destino.telefono + ': ' + (error ? 'falló (' + error + ')' : 'enviado'))
  })
  if (faltan.length > 0) {
    lineas.push('', 'Falta configurar en Propiedades del script: ' + faltan.join(', ') + '.')
  }
  SpreadsheetApp.getUi().alert(lineas.join('\n'))
}

/** Menú → Activar reintento de avisos: crea (una sola vez) el disparador de reintentarAvisos. */
function activarReintentos() {
  const existe = ScriptApp.getProjectTriggers().some((d) => d.getHandlerFunction() === 'reintentarAvisos')
  if (!existe) ScriptApp.newTrigger('reintentarAvisos').timeBased().everyMinutes(MINUTOS_REINTENTO).create()
  SpreadsheetApp.getUi().alert(
    existe
      ? 'El reintento de avisos ya estaba activo: corre cada ' + MINUTOS_REINTENTO + ' minutos.'
      : 'Listo: los avisos que fallen se reintentarán cada ' + MINUTOS_REINTENTO + ' minutos (hasta ' + MAX_INTENTOS_AVISO + ' veces).',
  )
}
