/*
 * Opciones de los filtros del buscador (inicio) y del catálogo.
 *
 * TIPOS_UNIDAD y SEXO_ACEPTADO usan como `valor` exactamente los valores de los
 * enums `tipo_unidad` y `sexo_aceptado` de la base de datos
 * (supabase/migrations/001_schema_inicial.sql). Si el enum cambia, cambia aquí.
 *
 * Las zonas salen de la tabla `zona` (ver src/lib/useZonas.js). ZONAS_RESPALDO solo
 * se usa si Supabase no está configurado o no responde; copia las del seed de desarrollo.
 *
 * `valor` es lo que viaja en la URL (/catalogo?tipo=anexo); `etiqueta` es lo que se ve.
 */

export const TIPOS_UNIDAD = [
  { valor: 'habitacion_individual', etiqueta: 'Habitación individual' },
  { valor: 'habitacion_compartida', etiqueta: 'Habitación compartida' },
  { valor: 'anexo', etiqueta: 'Anexo' },
  { valor: 'apartamento', etiqueta: 'Apartamento' },
  { valor: 'casa', etiqueta: 'Casa' },
];

export const SEXO_ACEPTADO = [
  { valor: 'femenino', etiqueta: 'Solo mujeres' },
  { valor: 'masculino', etiqueta: 'Solo hombres' },
  { valor: 'indistinto', etiqueta: 'Mujeres y hombres' },
];

export const OPCIONES_BANO = [
  { valor: 'privado', etiqueta: 'Baño privado' },
  { valor: 'compartido', etiqueta: 'Baño compartido' },
];

/** Topes de precio mensual en dólares para el filtro "Precio máximo". */
export const PRECIOS_MAXIMOS = [150, 200, 250, 300, 400, 500, 650, 800];

/** "Terrazas del Ávila" → "terrazas-del-avila" (para URLs legibles). */
export function slugZona(nombre) {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Convierte filas de la tabla `zona` ({ id, nombre }) en opciones de filtro. */
export function opcionesZona(filas) {
  return filas.map((z) => ({ id: z.id, valor: slugZona(z.nombre), etiqueta: z.nombre }));
}

export const ZONAS_RESPALDO = opcionesZona(
  [
    'Altamira',
    'Boleíta',
    'Chacao',
    'El Marqués',
    'La Urbina',
    'Los Cortijos',
    'Los Dos Caminos',
    'Los Palos Grandes',
    'Parque Caiza',
    'Santa Eduvigis',
    'Sebucán',
    'Terrazas del Ávila',
  ].map((nombre) => ({ id: null, nombre }))
);

const buscarEtiqueta = (lista, valor) => lista.find((o) => o.valor === valor)?.etiqueta;

export const etiquetaTipo = (valor) => buscarEtiqueta(TIPOS_UNIDAD, valor) ?? valor;
export const etiquetaSexo = (valor) => buscarEtiqueta(SEXO_ACEPTADO, valor) ?? valor;
