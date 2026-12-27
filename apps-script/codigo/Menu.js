/** Al abrir la hoja: menú "Invitación". */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Invitación')
    .addItem('Generar códigos y links', 'generarCodigosYLinks')
    .addItem('Enviar invitaciones', 'enviarInvitaciones')
    .addItem('Enviar recordatorios', 'enviarRecordatorios')
    .addSeparator()
    .addItem('Probar avisos', 'probarAvisos')
    .addItem('Activar reintento de avisos', 'activarReintentos')
    .addToUi()
}

/** Código nuevo de 8 caracteres que no esté en `ocupados` (usa bytes aleatorios de dos UUID). */
function generarCodigo(ocupados) {
  for (let intento = 0; intento < 100; intento++) {
    // Los primeros 8 dígitos hexadecimales de un UUID v4 son aleatorios; 256 es múltiplo de 32 (sin sesgo).
    const hex = Utilities.getUuid().replace(/-/g, '').slice(0, 8) + Utilities.getUuid().replace(/-/g, '').slice(0, 8)
    let codigo = ''
    for (let i = 0; i < 8; i++) codigo += ALFABETO_CODIGO.charAt(parseInt(hex.slice(i * 2, i * 2 + 2), 16) % 32)
    if (!ocupados[codigo]) return codigo
  }
  throw new Error('No se pudo generar un código único')
}

/** Número para wa.me: 52 + 10 dígitos; '' si el teléfono no es válido. */
function numeroWhatsApp(telefono) {
  const digitos = String(telefono).replace(/\D/g, '')
  if (digitos.length === 10) return '52' + digitos
  if (digitos.length === 12 && digitos.indexOf('52') === 0) return digitos
  return ''
}

/** Mensaje de WhatsApp con el que los novios envían la invitación. */
function mensajeInvitacion(nombre, pases, link) {
  const varios = pases > 1
  return (
    '¡Hola, ' + nombre + '! Leslie y Octavio nos casamos el ' + FECHA_BODA_TEXTO +
    ' y nos encantaría que ' + (varios ? 'nos acompañen' : 'nos acompañes') + '. ' +
    (varios
      ? 'Esta es su invitación; ahí mismo pueden confirmar su asistencia'
      : 'Esta es tu invitación; ahí mismo puedes confirmar tu asistencia') +
    ' antes del ' + FECHA_LIMITE_TEXTO + ': ' + link
  )
}

/**
 * Pone la lista de grupos en la columna "Grupo" y, si la hoja viene de una plantilla anterior,
 * divide la fila "Trabajo" de "Resumen" en "Trabajo Leslie" y "Trabajo Octavio".
 */
function actualizarGrupos() {
  const hoja = hojaInvitados()
  const regla = SpreadsheetApp.newDataValidation()
    .requireValueInList(GRUPOS, true)
    .setAllowInvalid(false)
    .setHelpText('Elige un grupo de la lista desplegable.')
    .build()
  hoja.getRange(2, COLUMNAS.grupo, hoja.getMaxRows() - 1, 1).setDataValidation(regla)

  const resumen = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_RESUMEN)
  if (!resumen || resumen.getLastRow() < 1) return
  const etiquetas = resumen.getRange(1, 1, resumen.getLastRow(), 1).getValues().map((valores) => textoCelda(valores[0]))
  const primera = etiquetas.indexOf(GRUPO_ANTERIOR) + 1
  if (primera === 0) return
  resumen.insertRowAfter(primera)
  GRUPOS_DE_TRABAJO.forEach((grupo, indice) => {
    const fila = primera + indice
    resumen.getRange(fila, 1).setValue(grupo)
    resumen.getRange(fila, 2).setFormula('=COUNTIF(Invitados!E2:E1000,A' + fila + ')')
    resumen.getRange(fila, 3).setFormula('=SUMIF(Invitados!E2:E1000,A' + fila + ',Invitados!B2:B1000)')
    resumen.getRange(fila, 4).setFormula(
      '=SUMIFS(Invitados!L2:L1000,Invitados!E2:E1000,A' + fila + ',Invitados!K2:K1000,"Confirmado")',
    )
  })
}

/**
 * Menú → Generar códigos y links. Para cada fila con nombre y pases válidos:
 * conserva su código si es válido y no está repetido (si no, le da uno nuevo),
 * escribe su link personal, el botón "Enviar por WhatsApp" y el estado "Pendiente" si no tiene.
 * También actualiza la lista de grupos y avisa qué invitaciones siguen en el grupo "Trabajo" anterior.
 */
function generarCodigosYLinks() {
  const ui = SpreadsheetApp.getUi()
  const config = configuracion()
  if (!config.urlSitio) {
    ui.alert('Falta configurar URL_SITIO en Propiedades del script (por ejemplo https://invitacionlyo.online/). No se cambió nada.')
    return
  }
  actualizarGrupos()
  const hoja = hojaInvitados()
  const invitados = leerInvitados()
  const ocupados = {}
  invitados.forEach((invitado) => {
    if (FORMATO_CODIGO.test(invitado.codigo)) ocupados[invitado.codigo] = true
  })
  const usados = {}
  const advertencias = []
  const sinDueno = []
  let nuevos = 0
  let links = 0
  invitados.forEach((invitado) => {
    if (invitado.nombre === '') return
    if (invitado.pases === null) {
      advertencias.push('Fila ' + invitado.fila + ': revisa "Pases" (debe ser un número entero de 1 a ' + MAX_PASES + ').')
      return
    }
    if (invitado.grupo === GRUPO_ANTERIOR) {
      sinDueno.push('Fila ' + invitado.fila + ': cambia el grupo "Trabajo" por "Trabajo Leslie" o "Trabajo Octavio".')
    }
    let codigo = invitado.codigo
    if (!FORMATO_CODIGO.test(codigo) || usados[codigo]) {
      codigo = generarCodigo(ocupados)
      ocupados[codigo] = true
      nuevos++
    }
    usados[codigo] = true
    const link = config.urlSitio + '?i=' + codigo
    const numero = numeroWhatsApp(invitado.telefono)
    const boton = numero
      ? '=HYPERLINK("https://wa.me/' + numero + '?text=' + encodeURIComponent(mensajeInvitacion(invitado.nombre, invitado.pases, link)) + '", "Enviar invitación")'
      : ''
    hoja
      .getRange(invitado.fila, COLUMNAS.codigo, 1, 4)
      .setValues([[comoTexto(codigo), comoTexto(link), boton, invitado.estado || ESTADOS.pendiente]])
    links++
  })
  const lineas = [
    'Listo: ' + plural(nuevos, 'código nuevo', 'códigos nuevos') + ' y ' + plural(links, 'link actualizado', 'links actualizados') + '.',
  ]
  if (advertencias.length > 0) lineas.push('', 'Filas sin código:', ...advertencias)
  if (sinDueno.length > 0) lineas.push('', 'Grupos por cambiar:', ...sinDueno)
  ui.alert(lineas.join('\n'))
}
