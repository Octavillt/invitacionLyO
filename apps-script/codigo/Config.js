/**
 * Configuración fija (no secreta) del servidor de confirmaciones.
 * Lo privado va en Propiedades del script: CORREOS_NOVIOS, WHATSAPP_NOVIOS, APIKEY_OCTAVIO,
 * APIKEY_LESLIE, URL_SITIO y PIN_PANEL (ver docs/configuracion-backend.md).
 * Todo se declara con `var` para compartirlo entre archivos de Apps Script.
 */
var HOJA_INVITADOS = 'Invitados'
var HOJA_RESPUESTAS = 'Respuestas'
var HOJA_AVISOS = 'Avisos'
var HOJA_ENVIOS = 'Envíos'
var HOJA_RESUMEN = 'Resumen'

/** Columnas de "Invitados" (1 = A). Coinciden con docs/plantilla-invitados.xlsx: no cambiarlas. */
var COLUMNAS = {
  nombre: 1,
  pases: 2,
  telefono: 3,
  correo: 4,
  grupo: 5,
  enviada: 6,
  notas: 7,
  codigo: 8,
  link: 9,
  whatsapp: 10,
  estado: 11,
  asistentes: 12,
  nombres: 13,
  restricciones: 14,
  mensaje: 15,
  fecha: 16,
}
var TOTAL_COLUMNAS = 16

var ENCABEZADOS_AVISOS = ['Fecha', 'Canal', 'Destino', 'Asunto', 'Texto', 'Estado', 'Intentos', 'Último error']
var ENCABEZADOS_ENVIOS = ['Fecha', 'Tipo', 'Código', 'Invitación', 'Enviado desde', 'Estado', 'Error']

var ESTADOS = { pendiente: 'Pendiente', confirmado: 'Confirmado', noAsiste: 'No asiste' }

/** Lista de la columna "Grupo". Igual que GRUPOS en scripts/generar-plantilla-invitados.mjs. */
var GRUPOS = [
  'Familia de Leslie',
  'Familia de Octavio',
  'Amigos de Leslie',
  'Amigos de Octavio',
  'Amigos en común',
  'Trabajo Leslie',
  'Trabajo Octavio',
  'Otro',
]
/** Grupo de las primeras hojas; se dividió en dos para saber desde qué número se envía. */
var GRUPO_ANTERIOR = 'Trabajo'
var GRUPOS_DE_TRABAJO = ['Trabajo Leslie', 'Trabajo Octavio']

/** Hasta este momento se puede confirmar o cambiar la respuesta (hora del centro de México, UTC−6). */
var FECHA_LIMITE = new Date('2027-01-19T23:59:59-06:00')
var FECHA_LIMITE_TEXTO = '19 de enero de 2027'
var FECHA_BODA_TEXTO = '19 de febrero de 2027'

/** Código personal: 8 caracteres sin los que se confunden (0/O, 1/I). Igual que src/lib/codigo.ts. */
var ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
var FORMATO_CODIGO = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/

/** Mismos límites que el formulario del sitio (src/lib/validacion.ts). */
var LIMITES = { nombre: 80, restricciones: 300, mensaje: 500 }
var MAX_PASES = 20

/** Panel privado: PIN en Propiedades del script (PIN_PANEL); 5 intentos fallidos lo bloquean 15 minutos. */
var LARGO_MINIMO_PIN = 6
var MAX_INTENTOS_PIN = 5
var MINUTOS_BLOQUEO_PIN = 15
var CLAVE_INTENTOS_PIN = 'panel_intentos_fallidos'

var MAX_INTENTOS_AVISO = 5
var MINUTOS_REINTENTO = 15
/** WhatsApp por TextMeBot. Con una misma clave se espera un poco entre un mensaje y otro. */
var URL_TEXTMEBOT = 'https://api.textmebot.com/send.php'
var PAUSA_WHATSAPP_MS = 5000
var REMITENTE = 'Invitación Leslie & Octavio'

/** Envío de invitaciones y recordatorios: tandas cortas y con pausas, porque WhatsApp bloquea los envíos masivos. */
var MAXIMO_POR_TANDA = 10
var PAUSA_ENVIO_MIN_MS = 20000
var PAUSA_ENVIO_MAX_MS = 30000
/** Google corta los scripts a los 6 minutos: pasado este tiempo ya no se empieza otro envío. */
var DURACION_MAXIMA_TANDA_MS = 270000
var DIAS_ENTRE_MENSAJES = 5
/** Prefijo de los celulares de México en TextMeBot; van seguidos de los 10 dígitos. */
var PREFIJO_TELEFONO = '+521'
