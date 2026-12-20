/** Fecha y hora actual. Las pruebas la reemplazan para fijar el reloj: debe ser una función declarada. */
function ahora() {
  return new Date()
}

/** Fecha en ISO-8601 con la zona del centro de México (UTC−6 todo el año desde 2022). */
function fechaIso(fecha) {
  const local = new Date(fecha.getTime() - 6 * 60 * 60 * 1000)
  const dos = (numero) => (numero < 10 ? '0' : '') + numero
  return (
    local.getUTCFullYear() + '-' + dos(local.getUTCMonth() + 1) + '-' + dos(local.getUTCDate()) +
    'T' + dos(local.getUTCHours()) + ':' + dos(local.getUTCMinutes()) + ':' + dos(local.getUTCSeconds()) +
    '-06:00'
  )
}

/** Texto de una celda o de un parámetro, sin espacios alrededor. */
function textoCelda(valor) {
  return valor === null || valor === undefined ? '' : String(valor).trim()
}

/**
 * Valor para escribir en una celda como texto literal: el apóstrofo inicial evita que
 * Sheets lo convierta en fórmula (=, +) o en número. Sheets no guarda el apóstrofo.
 */
function comoTexto(valor) {
  const texto = valor === null || valor === undefined ? '' : String(valor)
  return texto === '' ? '' : "'" + texto
}

/** "1 persona confirmada" / "5 personas confirmadas". */
function plural(cantidad, singular, varios) {
  return cantidad + ' ' + (cantidad === 1 ? singular : varios)
}

function mensajeDeError(error) {
  return error && error.message ? error.message : String(error)
}

/** Lee las Propiedades del script que configuran avisos y links. */
function configuracion() {
  const propiedades = PropertiesService.getScriptProperties()
  const correos = textoCelda(propiedades.getProperty('CORREOS_NOVIOS'))
    .split(',')
    .map((correo) => correo.trim())
    .filter(Boolean)
  const whatsapp = textoCelda(propiedades.getProperty('WHATSAPP_NOVIOS'))
    .split(',')
    .map((par) => {
      const separador = par.lastIndexOf(':')
      if (separador < 0) return null
      return { telefono: par.slice(0, separador).trim(), apikey: par.slice(separador + 1).trim() }
    })
    .filter((destino) => destino && destino.telefono && destino.apikey)
  let urlSitio = textoCelda(propiedades.getProperty('URL_SITIO'))
  if (urlSitio && urlSitio.charAt(urlSitio.length - 1) !== '/') urlSitio += '/'
  return { correos, whatsapp, urlSitio }
}

function respuestaJson(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON)
}
