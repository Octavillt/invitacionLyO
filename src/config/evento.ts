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
  /** Enlace exacto de Google Maps compartido por los novios (opcional). */
  readonly mapsUrl?: string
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
  readonly novios: {
    readonly monograma: string
    readonly nombres: string
    readonly novia: string
    readonly novio: string
  }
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
    /** Textos de la tarjeta de apoyo económico; los datos bancarios van por variables de entorno. */
    readonly apoyo: {
      readonly titulo: string
      readonly texto: string
    }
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
    readonly interludio: string
    readonly galeria: readonly string[]
  }
  /** Textos alternativos de las fotos, con los nombres de los novios. */
  readonly textosFotos: {
    readonly portada: string
    readonly historia: readonly string[]
    readonly interludio: string
    readonly galeria: readonly string[]
  }
}

export const evento = {
  novios: {
    monograma: 'L & O',
    nombres: 'Leslie & Octavio',
    novia: 'Leslie Arumir Ramirez',
    novio: 'Octavio Israel Villafranco Tellez',
  },
  titular: '¡Nos casamos!',
  fecha: '2027-02-19T18:00:00-06:00', // hora del centro de México (sin horario de verano)
  fechaTexto: 'Viernes 19 de febrero de 2027',
  zonaHoraria: 'America/Mexico_City',
  frase: 'El amor no consiste en mirarse el uno al otro, sino en mirar juntos en la misma dirección.',
  autorFrase: 'Antoine de Saint-Exupéry',
  historia: [
    'Aquí irá un párrafo breve sobre cómo se conocieron.',
    'Y aquí, otro sobre el camino que los trajo hasta este día.',
  ],
  saludoGeneral: 'Con mucha alegría queremos compartir contigo uno de los días más importantes de nuestra vida.',
  ceremonia: {
    titulo: 'Ceremonia religiosa', hora: '18:00', lugar: 'Parroquia del Señor de la Misericordia',
    direccion: 'Av. Insurgentes Nte. 1580, Lindavista, Gustavo A. Madero, Ciudad de México',
    mapsQuery: 'Parroquia del Señor de la Misericordia, Av. Insurgentes Nte. 1580, Lindavista, Ciudad de México',
    mapsUrl: 'https://share.google/jBqyolONIFatjjrk4',
  },
  recepcion: {
    titulo: 'Recepción', hora: '19:30', lugar: 'Salón Royal Rizzo Lindavista',
    direccion: 'Av. Insurgentes Nte. 1970, Lindavista, Gustavo A. Madero, 07300 Ciudad de México, CDMX',
    mapsQuery: 'Salón Royal Rizzo Lindavista, Av. Insurgentes Nte. 1970, Lindavista, 07300 Ciudad de México',
  },
  duracionHoras: 7, // para el evento de calendario
  itinerario: [
    { hora: '18:00', titulo: 'Ceremonia religiosa', icono: 'anillos' },
    { hora: '19:30', titulo: 'Cóctel de bienvenida', icono: 'copas' },
    { hora: '20:30', titulo: 'Entrada de los novios', icono: 'corazon' },
    { hora: '21:00', titulo: 'Cena', icono: 'cena' },
    { hora: '22:30', titulo: '¡A bailar!', icono: 'musica' },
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
    lluviaDeSobres: true, // los datos bancarios no viven aquí: se configuran por variables de entorno (docs/apoyo-economico.md)
    textoSobres: 'También habrá lluvia de sobres el día del evento.',
    apoyo: {
      titulo: 'Apoyo económico',
      texto: 'Si prefieres apoyarnos con un regalo en efectivo, puedes hacerlo por depósito o transferencia a esta cuenta. ¡Gracias por tu cariño!',
    },
  },
  confirmacion: {
    fechaLimite: '2027-01-19', fechaLimiteTexto: '19 de enero de 2027',
    texto: 'Por favor confírmanos tu asistencia antes de la fecha límite.',
  },
  contactoWhatsApp: [] as { nombre: string; telefono: string }[], // se llena después; vacío oculta el bloque
  fotos: {
    portadaMovil: foto('portada-movil.webp'), portadaEscritorio: foto('portada-escritorio.webp'),
    historia: [foto('historia-1.webp'), foto('historia-2.webp')],
    interludio: foto('interludio.webp'),
    galeria: [foto('galeria-1.webp'), foto('galeria-2.webp'), foto('galeria-3.webp'), foto('galeria-4.webp')],
  },
  textosFotos: {
    portada: 'Leslie y Octavio',
    historia: ['Leslie y Octavio junto a un muro de piedra', 'Leslie y Octavio en un jardín entre pinos'],
    interludio: 'Leslie y Octavio apoyados en un muro, frente a un edificio antiguo con cúpulas y campanario',
    galeria: [
      'Leslie y Octavio abrazados frente a un bosque',
      'Leslie y Octavio se besan mientras muestran el anillo de compromiso',
      'Leslie y Octavio frente a frente entre muros de piedra antiguos',
      'Leslie y Octavio se miran, apoyados en un muro de piedra',
    ],
  },
} as const satisfies Evento
