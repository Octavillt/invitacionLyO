/** GET ?accion=invitacion&codigo=CODIGO → { ok, invitacion } (contrato en docs/api-confirmacion.md). */
function doGet(e) {
  try {
    const parametros = (e && e.parameter) || {}
    if (parametros.accion !== 'invitacion') return respuestaJson({ ok: false, error: 'datos_invalidos' })
    const codigo = textoCelda(parametros.codigo).toUpperCase()
    if (!FORMATO_CODIGO.test(codigo)) return respuestaJson({ ok: false, error: 'codigo_invalido' })
    const invitado = buscarInvitacion(leerInvitados(), codigo)
    if (!invitado) return respuestaJson({ ok: false, error: 'codigo_invalido' })
    if (invitado.pases === null) return respuestaJson({ ok: false, error: 'error_servidor' })
    return respuestaJson({ ok: true, invitacion: invitacionParaSitio(invitado) })
  } catch (error) {
    console.error(error)
    return respuestaJson({ ok: false, error: 'error_servidor' })
  }
}

/** POST con text/plain y JSON: { accion: 'rsvp', … } → { ok, estado, fecha }; { accion: 'panel', pin } → { ok, panel }. */
function doPost(e) {
  let cuerpo
  try {
    cuerpo = JSON.parse(e && e.postData ? e.postData.contents : '')
  } catch (error) {
    return respuestaJson({ ok: false, error: 'datos_invalidos' })
  }
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    return respuestaJson({ ok: false, error: 'datos_invalidos' })
  }
  if (cuerpo.accion === 'rsvp') return responderRsvp(cuerpo)
  if (cuerpo.accion === 'panel') return responderPanel(cuerpo)
  return respuestaJson({ ok: false, error: 'datos_invalidos' })
}

/** Guarda con el candado del script (dos respuestas a la vez no se pisan) y avisa después de soltarlo. */
function responderRsvp(cuerpo) {
  const candado = LockService.getScriptLock()
  if (!candado.tryLock(10000)) return respuestaJson({ ok: false, error: 'error_servidor' })
  let resultado
  try {
    resultado = registrarRsvp(cuerpo)
  } catch (error) {
    console.error(error)
    resultado = { respuesta: { ok: false, error: 'error_servidor' } }
  } finally {
    candado.releaseLock()
  }
  if (resultado.aviso) {
    try {
      avisarRespuesta(resultado.aviso)
    } catch (error) {
      console.error(error)
    }
  }
  return respuestaJson(resultado.respuesta)
}

/** Valida y guarda. Devuelve la respuesta para el sitio y, si se guardó, los datos del aviso. */
function registrarRsvp(cuerpo) {
  const rechazo = (error) => ({ respuesta: { ok: false, error } })
  const codigo = textoCelda(typeof cuerpo.codigo === 'string' ? cuerpo.codigo : '').toUpperCase()
  if (!FORMATO_CODIGO.test(codigo)) return rechazo('codigo_invalido')
  const invitado = buscarInvitacion(leerInvitados(), codigo)
  if (!invitado) return rechazo('codigo_invalido')
  if (invitado.pases === null) return rechazo('error_servidor')
  if (!plazoAbierto()) return rechazo('fuera_de_plazo')
  if (cuerpo.asistira === true && Number.isInteger(cuerpo.asistentes) && cuerpo.asistentes > invitado.pases) {
    return rechazo('excede_pases')
  }
  const datos = validarDatos(cuerpo, invitado.pases)
  if (!datos) return rechazo('datos_invalidos')

  const esCambio = invitado.estado === ESTADOS.confirmado || invitado.estado === ESTADOS.noAsiste
  const anterior = respuestaGuardada(invitado)
  const fecha = ahora()
  guardarRespuesta(invitado, datos, fecha, esCambio ? 'Cambio' : 'Nueva')
  return {
    respuesta: { ok: true, estado: datos.asistira ? 'confirmado' : 'no_asiste', fecha: fechaIso(fecha) },
    aviso: { invitado, datos, anterior, esCambio, totales: totales(leerInvitados()) },
  }
}

/** Mismas reglas que el formulario del sitio; devuelve los datos limpios o null. */
function validarDatos(cuerpo, pases) {
  if (typeof cuerpo.asistira !== 'boolean') return null
  if (typeof cuerpo.mensaje !== 'string' || typeof cuerpo.restricciones !== 'string') return null
  if (!Array.isArray(cuerpo.nombres)) return null
  const mensaje = cuerpo.mensaje.trim()
  if (mensaje.length > LIMITES.mensaje) return null

  if (!cuerpo.asistira) {
    if (cuerpo.asistentes !== 0 || cuerpo.nombres.length !== 0 || cuerpo.restricciones.trim() !== '') return null
    return { asistira: false, asistentes: 0, nombres: [], restricciones: '', mensaje }
  }

  const asistentes = cuerpo.asistentes
  if (!Number.isInteger(asistentes) || asistentes < 1 || asistentes > pases) return null
  if (cuerpo.nombres.length !== asistentes) return null
  const nombres = []
  for (const nombre of cuerpo.nombres) {
    if (typeof nombre !== 'string') return null
    const limpio = nombre.trim()
    if (limpio === '' || limpio.length > LIMITES.nombre) return null
    nombres.push(limpio)
  }
  const restricciones = cuerpo.restricciones.trim()
  if (restricciones.length > LIMITES.restricciones) return null
  return { asistira: true, asistentes, nombres, restricciones, mensaje }
}
