/*
 * Ciclo de vida oficial de 8 estados de una residencia en RESIMET (DDBE - UNIMET).
 * Sincronizado con el enum `public.estado_unidad` (migración 006).
 */

export const ESTADOS_VISIBLES_CATALOGO = [
  'aprobada',
  'pendiente_confirmacion',
  'actualizacion_en_revision',
];

export const META_ESTADO_UNIDAD = {
  pendiente: {
    label: 'Pendiente rev. documental',
    labelCorto: 'Rev. documental',
    badge: 'bg-unimet-orange-100 text-unimet-orange-ink',
  },
  aprobada_inspeccion: {
    label: 'Aprobada para inspección',
    labelCorto: 'En inspección',
    badge: 'bg-sky-100 text-sky-900',
  },
  aprobada: {
    label: 'Activa / Publicada',
    labelCorto: 'Activa',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  pendiente_confirmacion: {
    label: 'Pendiente confirmación mensual',
    labelCorto: 'Pend. vigencia',
    badge: 'bg-amber-100 text-amber-900',
  },
  actualizacion_en_revision: {
    label: 'Actualización en revisión',
    labelCorto: 'Actualiz. revisión',
    badge: 'bg-unimet-blue-50 text-unimet-blue',
  },
  sin_cupos: {
    label: 'Sin cupos disponibles',
    labelCorto: 'Sin cupos',
    badge: 'bg-purple-100 text-purple-900',
  },
  baja: {
    label: 'Suspendida / Inactiva',
    labelCorto: 'Suspendida / Baja',
    badge: 'bg-surface-strong text-ink-muted',
  },
  rechazada: {
    label: 'Rechazada',
    labelCorto: 'Rechazada',
    badge: 'bg-red-100 text-red-800',
  },
};

export function metaEstadoUnidad(estado) {
  return (
    META_ESTADO_UNIDAD[estado] || {
      label: estado || 'Desconocido',
      labelCorto: estado || 'Desconocido',
      badge: 'bg-surface-strong text-ink-muted',
    }
  );
}
