import type { DatosPanel, InvitadoPanel } from '../lib/apiPanel'

/** PIN de las pruebas del panel. */
export const PIN = '482916'

const LINK = 'https://invitacionlyo.online/?i='

/** Invitación del panel con valores neutros; `cambios` reemplaza lo que haga falta. */
export function invitadoPanel(cambios: Partial<InvitadoPanel> = {}): InvitadoPanel {
  return {
    codigo: 'K7M2QX9A',
    nombre: 'Familia Pérez López',
    pases: 4,
    telefono: '',
    correo: '',
    grupo: '',
    enviada: false,
    notas: '',
    link: '',
    estado: 'pendiente',
    asistentes: 0,
    nombres: [],
    restricciones: '',
    mensaje: '',
    fecha: '',
    ...cambios,
  }
}

/**
 * Seis invitaciones: 3 pendientes (Pérez, Lupe, Sin teléfono), 2 confirmadas (Juan y Ana, Gómez Ñúñez)
 * y 1 que no asiste (Soto). Totales: 6 invitaciones, 5 enviadas, 17 lugares, 5 personas confirmadas,
 * 7 lugares pendientes.
 */
export const INVITADOS_PANEL: InvitadoPanel[] = [
  invitadoPanel({
    codigo: 'K7M2QX9A',
    nombre: 'Familia Pérez López',
    pases: 4,
    telefono: '5512345678',
    correo: 'perez@correo.invalid',
    grupo: 'Familia de Leslie',
    enviada: true,
    notas: 'Llevan carriola',
    link: LINK + 'K7M2QX9A',
  }),
  invitadoPanel({
    codigo: 'TLUPE234',
    nombre: 'Tía Lupe',
    pases: 1,
    telefono: '5587654321',
    grupo: 'Familia de Octavio',
    enviada: false,
    link: LINK + 'TLUPE234',
  }),
  invitadoPanel({
    codigo: 'JUANYANA',
    nombre: 'Juan y Ana',
    pases: 3,
    grupo: 'Amigos',
    enviada: true,
    link: LINK + 'JUANYANA',
    estado: 'confirmado',
    asistentes: 3,
    nombres: ['Juan Ruiz', 'Ana Gómez', 'Sofía Ruiz'],
    restricciones: 'Vegetariana',
    mensaje: '¡Felicidades!',
    fecha: '2026-12-18T09:30:00-06:00',
  }),
  invitadoPanel({
    codigo: 'HSKD7W3E',
    nombre: 'Familia Soto',
    pases: 2,
    grupo: 'Familia de Leslie',
    enviada: true,
    estado: 'no_asiste',
    mensaje: 'Los queremos mucho',
    fecha: '2026-12-19T20:15:00-06:00',
  }),
  invitadoPanel({
    codigo: 'GOMEZ234',
    nombre: 'Familia Gómez Ñúñez',
    pases: 5,
    telefono: '+52 55 4444 3333',
    grupo: 'Trabajo',
    enviada: true,
    link: LINK + 'GOMEZ234',
    estado: 'confirmado',
    asistentes: 2,
    nombres: ['Raúl Gómez', 'Inés Núñez'],
    restricciones: 'Sin gluten, "nada" de nueces',
    mensaje: 'Ahí estaremos,\ncon gusto',
    fecha: '2026-12-19T08:05:00-06:00',
  }),
  invitadoPanel({
    codigo: 'SINTEL23',
    nombre: 'Sin teléfono',
    pases: 2,
    grupo: 'Amigos',
    enviada: true,
    link: LINK + 'SINTEL23',
  }),
]

/** Datos del panel como los entrega el servidor. */
export function panelDePrueba(cambios: Partial<DatosPanel> = {}): DatosPanel {
  return {
    generado: '2026-12-20T10:00:00-06:00',
    abierta: true,
    omitidas: [],
    invitados: INVITADOS_PANEL,
    ...cambios,
  }
}
