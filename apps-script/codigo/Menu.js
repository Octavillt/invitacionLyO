/** Al abrir la hoja: menú "Invitación". */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Invitación')
    .addItem('Generar códigos y links', 'generarCodigosYLinks')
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
 * Menú → Generar códigos y links. Para cada fila con nombre y pases válidos:
 * conserva su código si es válido y no está repetido (si no, le da uno nuevo),
 * escribe su link personal, el botón "Enviar por WhatsApp" y el estado "Pendiente" si no tiene.
 */
function generarCodigosYLinks() {
  const ui = SpreadsheetApp.getUi()
  const config = configuracion()
  if (!config.urlSitio) {
    ui.alert('Falta configurar URL_SITIO en Propiedades del script (por ejemplo https://invitacionlyo.online/). No se cambió nada.')
    return
  }
  const hoja = hojaInvitados()
  const invitados = leerInvitados()
  const ocupados = {}
  invitados.forEach((invitado) => {
    if (FORMATO_CODIGO.test(invitado.codigo)) ocupados[invitado.codigo] = true
  })
  const usados = {}
  const advertencias = []
  let nuevos = 0
  let links = 0
  invitados.forEach((invitado) => {
    if (invitado.nombre === '') return
    if (invitado.pases === null) {
      advertencias.push('Fila ' + invitado.fila + ': revisa "Pases" (debe ser un número entero de 1 a ' + MAX_PASES + ').')
      return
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
  ui.alert(lineas.join('\n'))
}
