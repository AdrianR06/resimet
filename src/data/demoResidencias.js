/*
 * DATOS DE PRUEBA INVENTADOS — no son residencias reales.
 *
 * Sirven para maquetar mientras no esté conectado Supabase. Cuando lo esté,
 * estos datos se reemplazan por la consulta real (solo unidades aprobadas).
 *
 * Fotos: habitaciones de Unsplash (licencia libre, sin personas).
 * Para cambiar una foto basta con reemplazar el id en `fotos`.
 */

/**
 * Arma la URL de una foto de Unsplash recortada a 4:3 y su srcSet,
 * para que el navegador descargue el tamaño justo según la pantalla.
 */
export function unsplash(id, { width = 800, ratio = 4 / 3 } = {}) {
  const url = (w) =>
    `https://images.unsplash.com/photo-${id}?w=${w}&h=${Math.round(w / ratio)}&fit=crop&auto=format&q=70`;
  return {
    src: url(width),
    srcSet: [480, 800, 1200].map((w) => `${url(w)} ${w}w`).join(', '),
  };
}

const DATOS = [
  {
    id: 'demo-1',
    codigo: 'RES-014',
    titulo: 'Habitación luminosa con escritorio',
    tipo: 'Habitación con baño propio',
    zona: 'Terrazas del Ávila',
    precio: 220,
    sexoAceptado: 'Solo mujeres',
    foto: {
      id: '1522771739844-6a9f6d5f14af',
      alt: 'Cama con cojines azules junto a una mesa de noche con lámpara',
    },
  },
  {
    id: 'demo-2',
    codigo: 'RES-027',
    titulo: 'Anexo independiente cerca del metro',
    tipo: 'Anexo completo',
    zona: 'La Urbina',
    precio: 340,
    sexoAceptado: 'Indistinto',
    foto: {
      id: '1595526114035-0d45ed16cfbf',
      alt: 'Habitación blanca con ventana amplia y cama matrimonial',
    },
  },
  {
    id: 'demo-3',
    codigo: 'RES-031',
    titulo: 'Habitación tranquila en casa de familia',
    tipo: 'Habitación individual',
    zona: 'Los Dos Caminos',
    precio: 180,
    sexoAceptado: 'Solo hombres',
    foto: { id: '1617325247661-675ab4b64ae2', alt: 'Cama de madera con sábanas blancas y cojines' },
  },
  {
    id: 'demo-4',
    codigo: 'RES-042',
    titulo: 'Apartamento compartido con sala de estudio',
    tipo: 'Habitación compartida',
    zona: 'Macaracuay',
    precio: 150,
    sexoAceptado: 'Indistinto',
    foto: {
      id: '1502672260266-1c1ef2d93688',
      alt: 'Sala con sofá gris, plantas, mesa redonda y escritorio',
    },
  },
];

/** Residencias de ejemplo listas para <ResidenceCard> (con src y srcSet de la foto). */
export const DEMO_RESIDENCIAS = DATOS.map(({ foto, ...resto }) => ({
  ...resto,
  foto: { ...unsplash(foto.id), alt: foto.alt },
}));
