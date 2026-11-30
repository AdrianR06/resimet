/*
 * Opciones de los filtros del buscador y del catálogo.
 *
 * Los tipos de unidad y el sexo aceptado vienen del programa RESIMET.
 * La lista de zonas es PROVISIONAL (zonas cercanas a la Unimet): cuando esté
 * Supabase, se debería sacar de las zonas que tengan unidades aprobadas.
 *
 * `valor` es lo que viaja en la URL (/catalogo?zona=la-urbina); `etiqueta` es lo que se ve.
 */

export const ZONAS = [
  { valor: 'terrazas-del-avila', etiqueta: 'Terrazas del Ávila' },
  { valor: 'la-urbina', etiqueta: 'La Urbina' },
  { valor: 'los-dos-caminos', etiqueta: 'Los Dos Caminos' },
  { valor: 'macaracuay', etiqueta: 'Macaracuay' },
  { valor: 'los-ruices', etiqueta: 'Los Ruices' },
  { valor: 'boleita', etiqueta: 'Boleíta' },
  { valor: 'la-california', etiqueta: 'La California' },
  { valor: 'palo-verde', etiqueta: 'Palo Verde' },
];

export const TIPOS_UNIDAD = [
  { valor: 'apartamento-completo', etiqueta: 'Apartamento completo' },
  { valor: 'casa-completa', etiqueta: 'Casa completa' },
  { valor: 'anexo-completo', etiqueta: 'Anexo completo' },
  { valor: 'habitacion-individual', etiqueta: 'Habitación individual' },
  { valor: 'habitacion-compartida', etiqueta: 'Habitación compartida' },
  { valor: 'habitacion-bano-propio', etiqueta: 'Habitación con baño propio' },
  { valor: 'habitacion-bano-compartido', etiqueta: 'Habitación con baño compartido' },
];

/** Topes de precio mensual en dólares para el filtro "Precio máximo". */
export const PRECIOS_MAXIMOS = [150, 200, 250, 300, 400, 500];

export const SEXO_ACEPTADO = [
  { valor: 'mujeres', etiqueta: 'Solo mujeres' },
  { valor: 'hombres', etiqueta: 'Solo hombres' },
  { valor: 'indistinto', etiqueta: 'Indistinto' },
];
