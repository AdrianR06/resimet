/*
 * Textos institucionales de RESIMET.
 *
 * Todo lo marcado "PENDIENTE DDBE" debe salir del documento aprobado por la DDBE.
 * Mientras tanto la interfaz muestra un texto provisional neutro y breve.
 * Cuando llegue el texto oficial: reemplaza el contenido y cambia `pendiente` a false.
 * No inventar textos legales, teléfonos ni datos de la DDBE.
 */

/** Definición del programa (texto oficial del sitio actual de RESIMET). */
export const DEFINICION_RESIMET =
  'Las Residencias Estudiantiles de la Universidad Metropolitana (RESIMET) se constituyen en un servicio de alojamiento que se ofrece a la población estudiantil que proviene de lugares alejados a su centro de estudio, favoreciendo el ingreso, la permanencia y la culminación de su formación profesional.';

/** PENDIENTE DDBE: aclaratoria legal de la UNIMET sobre el programa (/quienes-somos). */
export const ACLARATORIA_LEGAL = {
  pendiente: true,
  titulo: 'Aclaratoria legal',
  texto:
    'La aclaratoria legal de la Universidad Metropolitana sobre este programa se publicará aquí cuando la DDBE la apruebe.',
};

/**
 * PENDIENTE DDBE (borrador): checklist para la visita física (/recomendaciones).
 * Se armó a partir de los 6 consejos oficiales; la DDBE debe revisar y aprobar la lista.
 */
export const CHECKLIST_VISITA = {
  pendiente: true,
  grupos: [
    {
      titulo: 'Zona y transporte',
      items: [
        'Hay paradas de transporte público o una estación de metro cerca.',
        'Sé cuánto tardo en llegar a la Unimet y por qué ruta.',
      ],
    },
    {
      titulo: 'Seguridad',
      items: [
        'La iluminación exterior es buena.',
        'Pregunté por la organización vecinal.',
        'Sé si la zona es transitada o solitaria, y desde qué hora.',
        'Pregunté si hay cámaras dentro del inmueble.',
        'Pregunté por la experiencia de otros huéspedes.',
      ],
    },
    {
      titulo: 'Servicios',
      items: [
        'Sé si puedo cocinar y lavar mi ropa.',
        'Sé qué servicios incluye el alquiler y cuáles pago aparte.',
      ],
    },
    {
      titulo: 'Condiciones',
      items: [
        'La infraestructura y las instalaciones están en buen estado.',
        'El mobiliario y los equipos funcionan.',
        'Hay áreas comunes para estudiar o descansar.',
      ],
    },
    {
      titulo: 'Costo y acuerdo',
      items: [
        'Conozco el precio, el depósito y los meses por adelantado.',
        'Leí los términos y condiciones antes de comprometerme.',
      ],
    },
  ],
};

/** PENDIENTE DDBE: recomendaciones de seguridad sobre pagos y entrada (/recomendaciones). */
export const SEGURIDAD_PAGOS = {
  pendiente: true,
  items: [
    {
      titulo: 'No transfieras dinero sin visitar',
      texto: 'Visita la residencia antes de hacer cualquier pago o reserva.',
    },
    {
      titulo: 'Haz un inventario al entrar',
      texto: 'Anota junto al proveedor el estado de la habitación y de lo que contiene.',
    },
  ],
};

/**
 * PENDIENTE DDBE: teléfonos de emergencia (/recomendaciones).
 * `telefono: null` muestra "Número por confirmar". No inventar números.
 */
export const CANALES_EMERGENCIA = {
  pendiente: true,
  canales: [
    { nombre: 'Seguridad UNIMET', telefono: null },
    { nombre: 'Gerencia de Atención Socioeconómica Estudiantil', telefono: null },
  ],
};

/** PENDIENTE DDBE: nota legal al pie de /documentos. */
export const NOTA_LEGAL_DOCUMENTOS = {
  pendiente: true,
  texto:
    'Estos modelos son referenciales. La nota legal de la Universidad Metropolitana sobre su uso se publicará aquí cuando la DDBE la apruebe.',
};
