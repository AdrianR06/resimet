import { supabase } from './supabase';
import { etiquetaTipo } from '../data/opciones';
import { ESTADOS_VISIBLES_CATALOGO } from '../data/estadosUnidad';

/*
 * Lecturas del catálogo público (solo unidades aprobadas).
 *
 * Reglas de privacidad (AGENTS.md §4.5):
 * - Siempre se filtra estado = 'aprobada'. RLS ya lo hace para el público, pero un
 *   administrador con sesión vería también pendientes/rechazadas: el catálogo no debe.
 * - Solo se piden columnas públicas. Nunca: proveedor, persona_natural, organizacion,
 *   ni dirección, punto de referencia o coordenadas exactas del inmueble.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const COLUMNAS_TARJETA =
  'id, codigo, titulo, tipo_unidad, bano_privado, sexo_aceptado, precio_mensual, ' +
  'cupos_disponibles, creado_en, ' +
  'inmueble!inner(zona_id, zona!inner(id, nombre)), ' +
  'imagen(ruta, orden, es_portada)';

const COLUMNAS_FICHA =
  'id, codigo, titulo, descripcion, tipo_unidad, capacidad, cupos_disponibles, bano_privado, ' +
  'sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados, duracion_contrato_meses, ' +
  'disponible_desde, fecha_ultima_confirmacion, actualizado_en, ' +
  'imagen(ruta, orden, es_portada), ' +
  'unidad_comodidad(comodidad(nombre)), ' +
  'inmueble!inner(tipo_inmueble, responsable_reside, politicas_convivencia, ' +
  'problemas_servicios, otras_formas_pago, ' +
  'zona(nombre, parroquia, municipio, estado), ' +
  'inmueble_servicio(servicio(nombre)), ' +
  'inmueble_forma_pago(forma_pago(nombre)))';

/** Fotos ordenadas: primero la portada, luego por `orden`. */
function ordenarFotos(imagenes = []) {
  return [...imagenes].sort((a, b) => b.es_portada - a.es_portada || a.orden - b.orden);
}

/**
 * Convierte la `ruta` guardada (URL pública) en props para <Photo>.
 * Si es de Unsplash (datos de prueba) se arma un srcSet para descargar el tamaño justo.
 */
export function fotoDesdeRuta(ruta, alt) {
  if (!ruta) return { src: null, alt };
  try {
    const url = new URL(ruta);
    if (url.hostname === 'images.unsplash.com') {
      const conAncho = (w) => {
        const u = new URL(url);
        u.searchParams.set('w', String(w));
        return u.toString();
      };
      return {
        src: conAncho(800),
        srcSet: [480, 800, 1200].map((w) => `${conAncho(w)} ${w}w`).join(', '),
        alt,
      };
    }
  } catch {
    // Ruta que no es URL: se usa tal cual.
  }
  return { src: ruta, alt };
}

/** Fila de `unidad` → props que espera <ResidenceCard>. */
function aTarjeta(fila) {
  const portada = ordenarFotos(fila.imagen)[0];
  return {
    id: fila.id,
    codigo: fila.codigo,
    titulo: fila.titulo,
    tipo: etiquetaTipo(fila.tipo_unidad),
    banoPrivado: typeof fila.bano_privado === 'boolean' ? fila.bano_privado : null,
    cuposDisponibles: typeof fila.cupos_disponibles === 'number' ? fila.cupos_disponibles : null,
    zona: fila.inmueble?.zona?.nombre ?? '',
    precio: Number(fila.precio_mensual),
    foto: fotoDesdeRuta(portada?.ruta, `Foto de ${fila.titulo}`),
  };
}

/** Órdenes del catálogo: `valor` viaja en la URL (?orden=precio-asc). */
export const ORDENES = [
  { valor: 'recientes', etiqueta: 'Más recientes' },
  { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
  { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
];

/**
 * Unidades aprobadas para la cuadrícula.
 * filtros: { zonaId, tipo, bano, sexo, precioMax, orden, limite } (todos opcionales).
 */
export async function listarUnidades({ zonaId, tipo, bano, sexo, precioMax, orden, limite } = {}) {
  let consulta = supabase
    .from('unidad')
    .select(COLUMNAS_TARJETA)
    .in('estado', ESTADOS_VISIBLES_CATALOGO)
    .gt('cupos_disponibles', 0);

  if (orden === 'precio-asc' || orden === 'precio-desc') {
    consulta = consulta.order('precio_mensual', { ascending: orden === 'precio-asc' });
  }
  // Más recientes primero (y desempate estable cuando se ordena por precio).
  consulta = consulta.order('creado_en', { ascending: false });

  if (zonaId) consulta = consulta.eq('inmueble.zona_id', zonaId);
  if (tipo) consulta = consulta.eq('tipo_unidad', tipo);
  if (bano === 'privado') consulta = consulta.eq('bano_privado', true);
  if (bano === 'compartido') consulta = consulta.eq('bano_privado', false);
  if (sexo) consulta = consulta.eq('sexo_aceptado', sexo);
  if (precioMax) consulta = consulta.lte('precio_mensual', precioMax);
  if (limite) consulta = consulta.limit(limite);

  const { data, error } = await consulta;
  if (error) throw error;
  return data.map(aTarjeta);
}

/** Ficha de una unidad aprobada, o null si no existe / no está aprobada. */
export async function obtenerUnidad(id) {
  if (!UUID.test(id ?? '')) return null;

  const { data, error } = await supabase
    .from('unidad')
    .select(COLUMNAS_FICHA)
    .eq('id', id)
    .in('estado', ESTADOS_VISIBLES_CATALOGO)
    .gt('cupos_disponibles', 0)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { inmueble } = data;
  return {
    id: data.id,
    codigo: data.codigo,
    titulo: data.titulo,
    descripcion: data.descripcion,
    tipo: etiquetaTipo(data.tipo_unidad),
    capacidad: data.capacidad,
    cuposDisponibles: typeof data.cupos_disponibles === 'number' ? data.cupos_disponibles : null,
    banoPrivado: data.bano_privado,
    sexoAceptado: data.sexo_aceptado,
    precio: Number(data.precio_mensual),
    mesesDeposito: data.meses_deposito,
    mesesAdelantados: data.meses_adelantados,
    duracionMeses: data.duracion_contrato_meses,
    disponibleDesde: data.disponible_desde,
    ultimaActualizacion: data.fecha_ultima_confirmacion || data.actualizado_en || null,
    fotos: ordenarFotos(data.imagen).map((img, i) =>
      fotoDesdeRuta(img.ruta, `Foto ${i + 1} de ${data.titulo}`)
    ),
    comodidades: data.unidad_comodidad.map((c) => c.comodidad.nombre),
    servicios: inmueble.inmueble_servicio.map((s) => s.servicio.nombre),
    formasPago: inmueble.inmueble_forma_pago.map((f) => f.forma_pago.nombre),
    otrasFormasPago: inmueble.otras_formas_pago || null,
    responsableReside:
      typeof inmueble.responsable_reside === 'boolean' ? inmueble.responsable_reside : null,
    problemasServicios: inmueble.problemas_servicios || null,
    convivencia: inmueble.politicas_convivencia,
    zona: inmueble.zona,
  };
}
