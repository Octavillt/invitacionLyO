/**
 * Configuración única del contenido de la invitación.
 * Todo el texto editable vive aquí; los componentes solo lo muestran.
 */

const foto = (archivo: string) => `${import.meta.env.BASE_URL}fotos/${archivo}`

/** Un lugar con horario (ceremonia, recepción). */
export interface LugarEvento {
  readonly titulo: string
  readonly hora: string
  readonly lugar: string
  readonly direccion: string
  readonly mapsQuery: string
}

/** Un punto del itinerario del día. */
export interface HitoItinerario {
  readonly hora: string
  readonly titulo: string
  readonly icono: string
}

/** Mesa de regalos en una tienda. */
export interface MesaRegalos {
  readonly tienda: string
  readonly evento: string
  readonly url: string
}

/** Contacto de WhatsApp para el pie de página. */
export interface ContactoWhatsApp {
  readonly nombre: string
  readonly telefono: string
}

/** Estructura completa del contenido del evento. */
export interface Evento {
  readonly novios: { readonly monograma: string; readonly nombres: string }
  readonly titular: string
  readonly fecha: string
  readonly fechaTexto: string
  readonly zonaHoraria: string
  readonly frase: string
  readonly autorFrase: string
  readonly historia: readonly string[]
  readonly saludoGeneral: string
  readonly ceremonia: LugarEvento
  readonly recepcion: LugarEvento
  readonly duracionHoras: number
  readonly itinerario: readonly HitoItinerario[]
  readonly vestimenta: {
    readonly codigo: string
    readonly descripcion: string
    readonly colores: readonly string[]
  }
  readonly mesaRegalos: {
    readonly texto: string
    readonly mesas: readonly MesaRegalos[]
    readonly lluviaDeSobres: boolean
    readonly textoSobres: string
  }
  readonly confirmacion: {
    readonly fechaLimite: string
    readonly fechaLimiteTexto: string
    readonly texto: string
  }
  readonly contactoWhatsApp: readonly ContactoWhatsApp[]
  readonly fotos: {
    readonly portadaMovil: string
    readonly portadaEscritorio: string
    readonly historia: readonly string[]
    readonly galeria: readonly string[]
  }
}

export const evento = {
  novios: { monograma: 'L & O', nombres: 'L & O' }, // se reemplaza por los nombres reales
  titular: '¡Nos casamos!',
  fecha: '2027-06-12T17:00:00-06:00', // hora del centro de México (sin horario de verano)
  fechaTexto: 'Sábado 12 de junio de 2027',
  zonaHoraria: 'America/Mexico_City',
  frase: 'El amor no consiste en mirarse el uno al otro, sino en mirar juntos en la misma dirección.',
  autorFrase: 'Antoine de Saint-Exupéry',
  historia: [
    'Aquí irá un párrafo breve sobre cómo se conocieron.',
    'Y aquí, otro sobre el camino que los trajo hasta este día.',
  ],
  saludoGeneral: 'Con mucha alegría queremos compartir contigo uno de los días más importantes de nuestra vida.',
  ceremonia: {
    titulo: 'Ceremonia religiosa', hora: '17:00', lugar: 'Parroquia (por definir)',
    direccion: 'Dirección por definir, Ciudad de México', mapsQuery: 'Zócalo, Ciudad de México',
  },
  recepcion: {
    titulo: 'Recepción', hora: '19:00', lugar: 'Salón o jardín (por definir)',
    direccion: 'Dirección por definir, Ciudad de México', mapsQuery: 'Bosque de Chapultepec, Ciudad de México',
  },
  duracionHoras: 7, // para el evento de calendario
  itinerario: [
    { hora: '17:00', titulo: 'Ceremonia', icono: 'anillos' },
    { hora: '19:00', titulo: 'Cóctel de bienvenida', icono: 'copas' },
    { hora: '20:00', titulo: 'Entrada de los novios', icono: 'corazon' },
    { hora: '20:30', titulo: 'Cena', icono: 'cena' },
    { hora: '22:00', titulo: '¡A bailar!', icono: 'musica' },
  ],
  vestimenta: {
    codigo: 'Formal',
    descripcion: 'Nos encantará verte elegante. Te sugerimos tonos suaves; el azul cielo lo reservamos para la corte nupcial.',
    colores: ['#D9DEE4', '#C9B8A6', '#B7C4B0', '#D8C3C8'], // muestras sugeridas
  },
  mesaRegalos: {
    texto: 'Tu presencia es nuestro mejor regalo. Si deseas tener un detalle con nosotros, aquí tienes algunas opciones.',
    mesas: [
      { tienda: 'Liverpool', evento: '00000000', url: 'https://mesaderegalos.liverpool.com.mx/' },
      { tienda: 'Amazon', evento: 'Lista por definir', url: 'https://www.amazon.com.mx/' },
    ],
    lluviaDeSobres: true, // los datos bancarios llegarán del backend en la fase 4; aquí solo el texto
    textoSobres: 'También habrá lluvia de sobres el día del evento.',
  },
  confirmacion: {
    fechaLimite: '2027-05-15', fechaLimiteTexto: '15 de mayo de 2027',
    texto: 'Por favor confírmanos tu asistencia antes de la fecha límite.',
  },
  contactoWhatsApp: [] as { nombre: string; telefono: string }[], // se llena después; vacío oculta el bloque
  fotos: {
    portadaMovil: foto('portada-movil.webp'), portadaEscritorio: foto('portada-escritorio.webp'),
    historia: [foto('historia-1.webp'), foto('historia-2.webp')],
    galeria: [1, 2, 3, 4, 5, 6].map((n) => foto(`galeria-${n}.webp`)),
  },
} as const satisfies Evento
