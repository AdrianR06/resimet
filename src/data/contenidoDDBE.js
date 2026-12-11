/*
 * Textos institucionales oficiales de RESIMET (DDBE - UNIMET).
 * Alineados con el documento "DESCRIPCIÓN DE PLATAFORMA RESIMET" aprobado por la DDBE.
 */

/** Definición del programa (texto oficial de RESIMET). */
export const DEFINICION_RESIMET =
  'Las Residencias Estudiantiles de la Universidad Metropolitana (RESIMET) se constituyen en un servicio de alojamiento que se ofrece a la población estudiantil que proviene de lugares alejados a su centro de estudio, favoreciendo el ingreso, la permanencia y la culminación de su formación profesional.';

/** Aclaratoria legal oficial de la UNIMET sobre el alcance del programa (/quienes-somos). */
export const ACLARATORIA_LEGAL = {
  pendiente: false,
  titulo: 'Alcance y rol de la Universidad Metropolitana',
  texto:
    'La plataforma RESIMET, administrada por la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) de la Universidad Metropolitana (UNIMET), actúa únicamente como canal de difusión, verificación previa y enlace informativo entre propietarios o administradores de inmuebles y estudiantes de la comunidad universitaria. La UNIMET no funge como intermediario inmobiliario, fiador, aval ni parte contractual en los acuerdos de arrendamiento que se suscriban entre las partes.',
};

/** Checklist de evaluación durante la visita física (/recomendaciones). */
export const CHECKLIST_VISITA = {
  pendiente: false,
  grupos: [
    {
      titulo: 'Zona y transporte',
      items: [
        'Hay paradas de transporte público o una estación de metro cerca.',
        'Sé cuánto tardo en llegar a la Unimet y evalué la seguridad del recorrido.',
      ],
    },
    {
      titulo: 'Seguridad',
      items: [
        'La iluminación exterior e interior es buena y las cerraduras están en buen estado.',
        'Pregunté por la organización vecinal y si hay vigilancia o cámaras en el inmueble.',
        'Sé si la zona es transitada o solitaria, y a partir de qué hora.',
        'Pregunté por la experiencia previa de otros huéspedes.',
      ],
    },
    {
      titulo: 'Servicios e instalaciones',
      items: [
        'Probé el funcionamiento real de grifos, presión y suministro de agua (y si hay tanque).',
        'Verifiqué la señal Wi-Fi directamente dentro de la habitación.',
        'Sé si puedo cocinar y lavar mi ropa, y qué servicios incluye el canon o se pagan aparte.',
      ],
    },
    {
      titulo: 'Condiciones del espacio',
      items: [
        'La habitación tiene buena ventilación, iluminación natural y buen estado general.',
        'El mobiliario y los equipos funcionan correctamente.',
        'Hay áreas comunes adecuadas para estudiar o descansar.',
      ],
    },
    {
      titulo: 'Costo y acuerdo',
      items: [
        'Conozco el canon mensual, el depósito, los meses por adelantado y la duración del contrato.',
        'Leí el contrato y las normas de convivencia completas antes de comprometerme.',
      ],
    },
  ],
};

/** Recomendaciones de seguridad sobre pagos y entrada (/recomendaciones). */
export const SEGURIDAD_PAGOS = {
  pendiente: false,
  items: [
    {
      titulo: 'No transfieras dinero sin visitar',
      texto:
        'Nunca realices transferencias, pagos de depósito ni reservas sin haber visitado previamente el inmueble en persona y haber leído el contrato completo.',
    },
    {
      titulo: 'Firma un inventario de entrega al entrar',
      texto:
        'Documenta junto al proveedor el estado del mobiliario, pintura, equipos y llaves al inicio y cierre del acuerdo para prevenir malentendidos.',
    },
  ],
};

/**
 * Canales de apoyo y emergencia (/recomendaciones).
 * Cuando la DDBE suministre los números telefónicos oficiales, basta completar
 * `telefono` (ej. '0212-240-XXXX') para que aparezcan como enlaces directos `tel:`.
 */
export const CANALES_EMERGENCIA = {
  pendiente: false,
  canales: [
    {
      nombre: 'Seguridad UNIMET',
      telefono: null,
      detalle: 'Atención en campus y puestos de vigilancia de la Universidad Metropolitana.',
    },
    {
      nombre: 'Gerencia de Atención Socioeconómica Estudiantil (DDBE)',
      telefono: null,
      detalle: 'Atención directa vía residenciasestudiantiles@unimet.edu.ve y módulo de Contacto.',
    },
  ],
};

/** Nota legal oficial al pie de /documentos. */
export const NOTA_LEGAL_DOCUMENTOS = {
  pendiente: false,
  texto:
    'Estos documentos son plantillas orientadoras sugeridas por la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) para formalizar acuerdos claros y prevenir conflictos de convivencia. Su uso es referencial y no implica asesoría ni representación legal por parte de la Universidad Metropolitana (UNIMET).',
};
