function hojaInvitados() {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_INVITADOS)
  if (!hoja) throw new Error('No existe la hoja "' + HOJA_INVITADOS + '"')
  return hoja
}

/** Pases como entero de 1 a 20, o null si la celda no es válida. */
function leerPases(valor) {
  const texto = textoCelda(valor)
  if (!/^\d+$/.test(texto)) return null
  const pases = Number(texto)
  return pases >= 1 && pases <= MAX_PASES ? pases : null
}

/** Filas de "Invitados" (de la 2 en adelante) como objetos. */
function leerInvitados() {
  const hoja = hojaInvitados()
  const ultima = hoja.getLastRow()
  if (ultima < 2) return []
  return hoja.getRange(2, 1, ultima - 1, TOTAL_COLUMNAS).getValues().map((valores, indice) => {
    const celda = (columna) => valores[columna - 1]
    return {
      fila: indice + 2,
      nombre: textoCelda(celda(COLUMNAS.nombre)),
      pases: leerPases(celda(COLUMNAS.pases)),
      telefono: textoCelda(celda(COLUMNAS.telefono)),
      correo: textoCelda(celda(COLUMNAS.correo)),
      grupo: textoCelda(celda(COLUMNAS.grupo)),
      enviada: textoCelda(celda(COLUMNAS.enviada)),
      notas: textoCelda(celda(COLUMNAS.notas)),
      codigo: textoCelda(celda(COLUMNAS.codigo)).toUpperCase(),
      link: textoCelda(celda(COLUMNAS.link)),
      estado: textoCelda(celda(COLUMNAS.estado)),
      asistentes: celda(COLUMNAS.asistentes),
      nombres: textoCelda(celda(COLUMNAS.nombres)),
      restricciones: textoCelda(celda(COLUMNAS.restricciones)),
      mensaje: textoCelda(celda(COLUMNAS.mensaje)),
      fecha: celda(COLUMNAS.fecha),
    }
  })
}

function buscarInvitacion(invitados, codigo) {
  return invitados.find((invitado) => invitado.nombre !== '' && invitado.codigo === codigo) || null
}

function plazoAbierto() {
  return ahora().getTime() <= FECHA_LIMITE.getTime()
}

function estadoParaSitio(estado) {
  if (estado === ESTADOS.confirmado) return 'confirmado'
  if (estado === ESTADOS.noAsiste) return 'no_asiste'
  return 'pendiente'
}

function textoFecha(valor) {
  return valor instanceof Date ? fechaIso(valor) : textoCelda(valor)
}

/** La respuesta que ya está en la hoja, con la forma del contrato; null si no ha respondido. */
function respuestaGuardada(invitado) {
  if (invitado.estado === ESTADOS.confirmado) {
    const asistentes = Number(invitado.asistentes)
    if (!Number.isInteger(asistentes) || asistentes < 1) return null
    return {
      asistira: true,
      asistentes,
      nombres: invitado.nombres.split('\n').map((nombre) => nombre.trim()).filter(Boolean),
      restricciones: invitado.restricciones,
      mensaje: invitado.mensaje,
      fecha: textoFecha(invitado.fecha),
    }
  }
  if (invitado.estado === ESTADOS.noAsiste) {
    return {
      asistira: false,
      asistentes: 0,
      nombres: [],
      restricciones: '',
      mensaje: invitado.mensaje,
      fecha: textoFecha(invitado.fecha),
    }
  }
  return null
}

function invitacionParaSitio(invitado) {
  return {
    codigo: invitado.codigo,
    nombre: invitado.nombre,
    pases: invitado.pases,
    estado: estadoParaSitio(invitado.estado),
    respuesta: respuestaGuardada(invitado),
    abierta: plazoAbierto(),
  }
}

/** Escribe la respuesta en su fila (K a P) y la agrega al historial de "Respuestas". */
function guardarRespuesta(invitado, datos, fecha, tipo) {
  const nombres = datos.nombres.join('\n')
  hojaInvitados()
    .getRange(invitado.fila, COLUMNAS.estado, 1, 6)
    .setValues([[
      datos.asistira ? ESTADOS.confirmado : ESTADOS.noAsiste,
      datos.asistentes,
      comoTexto(nombres),
      comoTexto(datos.restricciones),
      comoTexto(datos.mensaje),
      fecha,
    ]])
  const respuestas = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_RESPUESTAS)
  if (!respuestas) throw new Error('No existe la hoja "' + HOJA_RESPUESTAS + '"')
  respuestas.appendRow([
    fecha,
    comoTexto(invitado.codigo),
    comoTexto(invitado.nombre),
    datos.asistira ? 'Sí' : 'No',
    datos.asistentes,
    comoTexto(nombres),
    comoTexto(datos.restricciones),
    comoTexto(datos.mensaje),
    tipo,
  ])
}

/** Personas confirmadas e invitaciones sin responder (filas con nombre). */
function totales(invitados) {
  let personas = 0
  let pendientes = 0
  invitados.forEach((invitado) => {
    if (invitado.nombre === '') return
    if (invitado.estado === ESTADOS.confirmado) personas += Number(invitado.asistentes) || 0
    else if (invitado.estado !== ESTADOS.noAsiste) pendientes++
  })
  return { personas, pendientes }
}
