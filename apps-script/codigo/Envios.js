/**
 * Menú → Enviar invitaciones / Enviar recordatorios: WhatsApp con TextMeBot, por tandas.
 * Cada invitado lo recibe del número de Leslie o de Octavio, según su grupo.
 * Cada intento se anota en la hoja "Envíos"; las claves nunca se escriben.
 */
function enviarInvitaciones() {
  enviarTanda({
    tipo: 'Invitación',
    singular: 'invitación',
    varios: 'invitaciones',
    siNoHay: '',
    leToca: (invitado) => !yaEnviada(invitado),
    texto: (invitado) => mensajeInvitacion(invitado.nombre, invitado.pases, invitado.link),
    alEnviar: (invitado) => hojaInvitados().getRange(invitado.fila, COLUMNAS.enviada).setValue('Sí'),
  })
}

function enviarRecordatorios() {
  const recientes = codigosConMensajeReciente()
  enviarTanda({
    tipo: 'Recordatorio',
    singular: 'recordatorio',
    varios: 'recordatorios',
    siNoHay:
      'Solo se manda a quien ya tiene "Invitación enviada" en Sí, no ha respondido y no recibió otro mensaje en los últimos ' +
      DIAS_ENTRE_MENSAJES + ' días.',
    leToca: (invitado) => yaEnviada(invitado) && !recientes[invitado.codigo],
    texto: (invitado) => mensajeRecordatorio(invitado.nombre, invitado.pases, invitado.link),
    alEnviar: () => {},
  })
}

/** Si la columna "Invitación enviada" está en "Sí" (o "si"/"sí"/"SI"/"SÍ", escrito a mano). */
function yaEnviada(invitado) {
  return /^s[ií]$/i.test(invitado.enviada)
}

/** Mensaje para quien no ha respondido. Igual que mensajeRecordatorio de src/panel/resumen.ts. */
function mensajeRecordatorio(nombre, pases, link) {
  return pases > 1
    ? '¡Hola, ' + nombre + '! Les recordamos que pueden confirmar su asistencia a nuestra boda hasta el ' + FECHA_LIMITE_TEXTO +
        ' desde su invitación: ' + link + ' ¡Nos encantará verlos! Leslie y Octavio'
    : '¡Hola, ' + nombre + '! Te recordamos que puedes confirmar tu asistencia a nuestra boda hasta el ' + FECHA_LIMITE_TEXTO +
        ' desde tu invitación: ' + link + ' ¡Nos encantará verte! Leslie y Octavio'
}

/** De qué número sale: los grupos de Leslie, del suyo; todos los demás, del de Octavio. */
function remitenteDe(invitado) {
  return /leslie/i.test(invitado.grupo) ? 'Leslie' : 'Octavio'
}

/** Códigos que recibieron un mensaje (invitación o recordatorio) hace menos de DIAS_ENTRE_MENSAJES días. */
function codigosConMensajeReciente() {
  const recientes = {}
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_ENVIOS)
  if (!hoja || hoja.getLastRow() < 2) return recientes
  const desde = ahora().getTime() - DIAS_ENTRE_MENSAJES * 24 * 60 * 60 * 1000
  hoja.getRange(2, 1, hoja.getLastRow() - 1, ENCABEZADOS_ENVIOS.length).getValues().forEach((valores) => {
    const [fecha, , codigo, , , estado] = valores
    if (textoCelda(estado) === 'Enviado' && fecha instanceof Date && fecha.getTime() > desde) recientes[textoCelda(codigo)] = true
  })
  return recientes
}

function pendienteDe(envio, invitado) {
  return invitado.nombre !== '' && estadoParaSitio(invitado.estado) === 'pendiente' && envio.leToca(invitado)
}

/** Qué hay que corregir antes de poder enviarle; '' si está lista. */
function motivoSinEnviar(invitado, apikeys) {
  if (invitado.pases === null) return 'revisa sus pases (de 1 a ' + MAX_PASES + ')'
  if (!FORMATO_CODIGO.test(invitado.codigo) || !invitado.link) return 'usa primero "Generar códigos y links"'
  if (!numeroWhatsApp(invitado.telefono)) return 'revisa su teléfono (10 dígitos)'
  if (invitado.grupo === GRUPO_ANTERIOR) return 'cambia su grupo por "Trabajo Leslie" o "Trabajo Octavio"'
  const remitente = remitenteDe(invitado)
  if (!apikeys[remitente]) return 'falta APIKEY_' + remitente.toUpperCase() + ' en Propiedades del script'
  return ''
}

function listaDeMotivos(titulo, lineas) {
  return lineas.length > 0 ? ['', titulo, ...lineas.map((linea) => '• ' + linea)] : []
}

/** Pregunta que se confirma antes de enviar: a quiénes, desde qué número y cuánto tarda. */
function resumenDeTanda(envio, tanda, restantes, bloqueadas) {
  const lineas = ['Se van a enviar ' + plural(tanda.length, envio.singular, envio.varios) + ' por WhatsApp.', '']
  ;['Octavio', 'Leslie'].forEach((remitente) => {
    const nombres = tanda.filter((invitado) => remitenteDe(invitado) === remitente).map((invitado) => invitado.nombre)
    if (nombres.length > 0) lineas.push('Desde el WhatsApp de ' + remitente + ' (' + nombres.length + '): ' + nombres.join(', '))
  })
  if (restantes > 0) lineas.push('', 'Quedan ' + restantes + ' para la siguiente tanda.')
  lineas.push(...listaDeMotivos('No se enviarán por ahora:', bloqueadas))
  const minutos = Math.ceil((tanda.length * PAUSA_ENVIO_MAX_MS) / 60000)
  lineas.push('', 'Tarda hasta ' + plural(minutos, 'minuto', 'minutos') + '; deja la hoja abierta. ¿Enviar?')
  return lineas.join('\n')
}

function enviarTanda(envio) {
  const ui = SpreadsheetApp.getUi()
  if (!plazoAbierto()) {
    ui.alert('El plazo para confirmar terminó el ' + FECHA_LIMITE_TEXTO + ': no se envió nada.')
    return
  }
  // Candado del documento, no del script: las respuestas de los invitados siguen entrando durante la tanda.
  const candado = LockService.getDocumentLock()
  if (!candado.tryLock(1000)) {
    ui.alert('Ya hay un envío en curso. Espera a que termine.')
    return
  }
  try {
    const inicio = ahora().getTime()
    const { apikeys } = configuracion()
    const listas = []
    const bloqueadas = []
    leerInvitados().forEach((invitado) => {
      if (!pendienteDe(envio, invitado)) return
      const motivo = motivoSinEnviar(invitado, apikeys)
      if (motivo) bloqueadas.push(invitado.nombre + ': ' + motivo)
      else listas.push(invitado)
    })
    if (listas.length === 0) {
      const lineas = ['No hay ' + envio.varios + ' por enviar.']
      if (envio.siNoHay) lineas.push('', envio.siNoHay)
      ui.alert([...lineas, ...listaDeMotivos('Falta corregir:', bloqueadas)].join('\n'))
      return
    }
    const tanda = listas.slice(0, MAXIMO_POR_TANDA)
    const pregunta = resumenDeTanda(envio, tanda, listas.length - tanda.length, bloqueadas)
    if (ui.alert('Enviar ' + envio.varios, pregunta, ui.ButtonSet.YES_NO) !== ui.Button.YES) return
    ui.alert(mandarTanda(envio, tanda, apikeys, inicio))
  } finally {
    candado.releaseLock()
  }
}

/** Manda la tanda con pausas y devuelve el resultado para mostrarlo. */
function mandarTanda(envio, tanda, apikeys, inicio) {
  const libro = SpreadsheetApp.getActiveSpreadsheet()
  const fallas = []
  let enviados = 0
  let sinTiempo = false
  for (let i = 0; i < tanda.length; i++) {
    if (ahora().getTime() - inicio > DURACION_MAXIMA_TANDA_MS) {
      sinTiempo = true
      break
    }
    if (i > 0) Utilities.sleep(PAUSA_ENVIO_MIN_MS + Math.floor(Math.random() * (PAUSA_ENVIO_MAX_MS - PAUSA_ENVIO_MIN_MS + 1)))
    // Se vuelve a leer: durante la pausa pudo responder o pudieron reordenar la hoja.
    const invitado = buscarInvitacion(leerInvitados(), tanda[i].codigo)
    if (!invitado || !pendienteDe(envio, invitado) || motivoSinEnviar(invitado, apikeys)) continue
    libro.toast('Enviando ' + (i + 1) + ' de ' + tanda.length + ': ' + invitado.nombre, 'Invitación')
    const remitente = remitenteDe(invitado)
    const telefono = PREFIJO_TELEFONO + numeroWhatsApp(invitado.telefono).slice(2)
    const error = mandarPorTextMeBot({ telefono, apikey: apikeys[remitente] }, envio.texto(invitado))
    if (error) {
      fallas.push(invitado.nombre + ': ' + error)
    } else {
      enviados++
      envio.alEnviar(invitado)
    }
    hojaDeRegistro(HOJA_ENVIOS, ENCABEZADOS_ENVIOS).appendRow([
      ahora(),
      envio.tipo,
      comoTexto(invitado.codigo),
      comoTexto(invitado.nombre),
      remitente,
      error ? 'Falló' : 'Enviado',
      comoTexto(error),
    ])
    // Se guarda en cada envío: si Google corta el script, nadie recibe dos veces el mensaje.
    SpreadsheetApp.flush()
  }
  const lineas = ['Se enviaron ' + enviados + ' de ' + plural(tanda.length, envio.singular, envio.varios) + '.']
  if (sinTiempo) lineas.push('', 'Se acabó el tiempo de esta tanda. Vuelve a elegir la opción en el menú para seguir con las que faltan.')
  lineas.push(...listaDeMotivos('No se pudieron enviar:', fallas))
  return lineas.join('\n')
}
