/**
 * Contenido de la sección "Guía Caracas" (/guia).
 *
 * IMPORTANTE: todo el texto es un BORRADOR redactado por el equipo de RESIMET.
 * NO ha sido validado por la DDBE (Universidad Metropolitana) ni verificado
 * contra fuentes oficiales actuales. Pendiente de revisión/aprobación.
 * No contiene datos reales ni inventa direcciones, horarios, teléfonos,
 * precios, rutas ni afirmaciones de seguridad. Repositorio público.
 */

export const SECCION = {
  nombre: 'Guía Caracas',
  ruta: '/guia',
};

export const AVISO_BORRADOR =
  'Borrador pendiente de validación con la DDBE. No es información oficial verificada.';

export const NOTA_TARJETA = 'Borrador · validar con la DDBE';

export const CATEGORIAS = [
  {
    id: 'lugares',
    slug: 'lugares',
    titulo: 'Lugares',
    resumen:
      'Orientación básica sobre lugares y puntos de referencia en Caracas para estudiantes foráneos.',
    puntos: [
      'Ubica con tiempo el campus de la Universidad Metropolitana y la dirección de tu residencia; guarda referencias claras.',
      'Identifica puntos de encuentro cerca de tu residencia y del campus.',
      'Consulta con la DDBE qué lugares se recomiendan visitar y cuáles evitar según la situación actual.',
      'Revisa recomendaciones actualizadas antes de salir; no confíes en listas antiguas.',
    ],
  },
  {
    id: 'transporte',
    slug: 'transporte',
    titulo: 'Transporte',
    resumen: 'Cómo moverte en Caracas siendo estudiante foráneo, con precaución.',
    puntos: [
      'Confirma horarios, precios y estado del servicio el día anterior; pueden cambiar.',
      'Conoce con antelación tu ruta al campus UNIMET y a tu residencia.',
      'Cuida efectivo, documentos y objetos de valor; usa medios de pago seguros si están disponibles.',
      'Ten un plan alternativo si el transporte no funciona.',
      'Consulta la información oficial del sistema de transporte.',
    ],
  },
  {
    id: 'seguridad',
    slug: 'seguridad',
    titulo: 'Seguridad',
    resumen:
      'Orientación general de seguridad para estudiantes foráneos. No sustituye instrucciones oficiales.',
    puntos: [
      'Conoce a dónde acudir en emergencias y guarda números oficiales verificados; no uses números no verificados.',
      'Cuida tus pertenencias; no compartas datos personales, códigos ni ubicación con desconocidos.',
      'Informa a la DDBE, a la UNIMET y a tu residencia sobre incidencias o irregularidades.',
      'Evita zonas aisladas si no conoces el entorno; busca acompañamiento cuando sea posible.',
      'Ante una emergencia, usa los canales oficiales actuales.',
    ],
  },
  {
    id: 'actividades',
    slug: 'actividades',
    titulo: 'Actividades',
    resumen: 'Ideas de actividades y vida en Caracas para estudiantes foráneos.',
    puntos: [
      'Explora actividades culturales, deportivas y universitarias; verifica fechas y costos.',
      'Revisa recomendaciones actualizadas; no asumas que eventos anteriores se repiten.',
      'Consulta con la DDBE actividades y espacios recomendados.',
      'Combina actividades con tus tiempos de estudio y de transporte.',
    ],
  },
];
