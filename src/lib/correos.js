import { supabase } from './supabase';

/*
 * Cliente del motor de correos transaccionales de RESIMET.
 *
 * - `notificarEventoCorreo`: disparo best-effort hacia `motor-correos-resimet`.
 *   Nunca lanza excepciones hacia la UI: si la Edge Function aún no está
 *   desplegada o falta `RESEND_API_KEY`, el usuario completa su trámite con
 *   normalidad y el evento queda auditado en `bitacora_correo` cuando la
 *   función está activa.
 * - `enviarCorreoAdmin`: envío explícito desde el modal de `/admin`
 *   (Disparador #10 -> Edge Function `enviar-correo-admin`), devolviendo estado
 *   detallado para ofrecer respaldo `mailto:` si Resend/DNS aún está pendiente.
 */

export const ESTADOS_GESTION_CONSULTA = [
  {
    value: 'pendiente_revision',
    label: 'Pendiente de revisión',
    labelEstudiante: 'Recibida · En revisión DDBE',
    badge: 'bg-unimet-orange-100 text-unimet-orange-ink',
  },
  {
    value: 'en_contacto',
    label: 'En contacto',
    labelEstudiante: 'En proceso · Datos enviados',
    badge: 'bg-sky-100 text-sky-900',
  },
  {
    value: 'concretada',
    label: 'Concretada',
    labelEstudiante: 'Concretada',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  {
    value: 'descartada',
    label: 'Descartada / Sin cupos',
    labelEstudiante: 'Cerrada / Alternativas',
    badge: 'bg-surface-strong text-ink-muted',
  },
];

export function metaEstadoGestion(estado) {
  return (
    ESTADOS_GESTION_CONSULTA.find((e) => e.value === estado) || {
      value: estado || 'pendiente_revision',
      label: estado || 'Pendiente de revisión',
      labelEstudiante: 'En revisión DDBE',
      badge: 'bg-surface-strong text-ink-muted',
    }
  );
}

/**
 * Invoca la Edge Function `motor-correos-resimet` sin bloquear ni romper la UI.
 * @param {string} evento
 * @param {Record<string, unknown>} payload
 */
export async function notificarEventoCorreo(evento, payload = {}) {
  if (!supabase || !evento) return { ok: false, omitido: true };
  try {
    const { data, error } = await supabase.functions.invoke('motor-correos-resimet', {
      body: { evento, ...payload },
    });
    if (error) return { ok: false, error: error.message };
    return data || { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Motor de correos no disponible todavía' };
  }
}

/**
 * Invoca la Edge Function `enviar-correo-admin` (solo administradores activos).
 * @param {{ para: string, cc?: string, asunto: string, cuerpo: string, plantilla?: string, consulta_id?: number, destinatario_tipo?: string }} params
 */
export async function enviarCorreoAdmin(params) {
  if (!supabase) {
    return {
      ok: false,
      estado_envio: 'no_configurado',
      error: 'Supabase no está configurado en este entorno.',
    };
  }
  try {
    const { data, error } = await supabase.functions.invoke('enviar-correo-admin', {
      body: params,
    });
    if (error) {
      return {
        ok: false,
        estado_envio: 'funcion_no_desplegada',
        error:
          'El motor de envío directo aún no está desplegado en Supabase Edge Functions. Puedes usar el botón "Abrir en mi correo" mientras se activa el servidor de correo.',
      };
    }
    return data || { ok: false, estado_envio: 'error', error: 'Respuesta vacía del servidor' };
  } catch {
    return {
      ok: false,
      estado_envio: 'funcion_no_desplegada',
      error:
        'No se pudo conectar con la función de correo directo. Usa "Abrir en mi correo" como alternativa inmediata.',
    };
  }
}
