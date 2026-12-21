/** Panel privado: POST { accion: 'panel', pin } → { ok, panel } (contrato en docs/api-confirmacion.md). */
function responderPanel(cuerpo) {
  try {
    const pinGuardado = textoCelda(PropertiesService.getScriptProperties().getProperty('PIN_PANEL'))
    if (pinGuardado.length < LARGO_MINIMO_PIN) return respuestaJson({ ok: false, error: 'panel_no_configurado' })
    const cache = CacheService.getScriptCache()
    const fallidos = Number(cache.get(CLAVE_INTENTOS_PIN)) || 0
    if (fallidos >= MAX_INTENTOS_PIN) return respuestaJson({ ok: false, error: 'bloqueado' })
    const pin = typeof cuerpo.pin === 'string' ? cuerpo.pin.trim() : ''
    if (pin !== pinGuardado) {
      const total = fallidos + 1
      // Cada intento fallido renueva la cuenta por 15 minutos; al quinto, el panel queda bloqueado ese tiempo.
      cache.put(CLAVE_INTENTOS_PIN, String(total), MINUTOS_BLOQUEO_PIN * 60)
      if (total >= MAX_INTENTOS_PIN) return respuestaJson({ ok: false, error: 'bloqueado' })
      return respuestaJson({ ok: false, error: 'pin_incorrecto', intentosRestantes: MAX_INTENTOS_PIN - total })
    }
    cache.remove(CLAVE_INTENTOS_PIN)
    return respuestaJson({ ok: true, panel: datosPanel() })
  } catch (error) {
    console.error(error)
    return respuestaJson({ ok: false, error: 'error_servidor' })
  }
}

/** Todas las invitaciones con nombre y pases válidos; las filas con pases no válidos van en `omitidas`. */
function datosPanel() {
  const invitados = []
  const omitidas = []
  leerInvitados().forEach((invitado) => {
    if (invitado.nombre === '') return
    if (invitado.pases === null) {
      omitidas.push(invitado.fila)
      return
    }
    invitados.push(invitadoParaPanel(invitado))
  })
  return { generado: fechaIso(ahora()), abierta: plazoAbierto(), invitados, omitidas }
}

function invitadoParaPanel(invitado) {
  const respuesta = respuestaGuardada(invitado)
  return {
    codigo: invitado.codigo,
    nombre: invitado.nombre,
    pases: invitado.pases,
    telefono: invitado.telefono,
    correo: invitado.correo,
    grupo: invitado.grupo,
    enviada: /^s[ií]$/i.test(invitado.enviada),
    notas: invitado.notas,
    link: invitado.link,
    estado: estadoParaSitio(invitado.estado),
    asistentes: respuesta ? respuesta.asistentes : 0,
    nombres: respuesta ? respuesta.nombres : [],
    restricciones: respuesta ? respuesta.restricciones : '',
    mensaje: respuesta ? respuesta.mensaje : '',
    fecha: respuesta ? respuesta.fecha : '',
  }
}
