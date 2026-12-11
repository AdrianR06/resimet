// =============================================================================
// RESIMET — Supabase Edge Function: notificar-estudiante
// Tarjeta Trello #65 [Diego] "Post-MVP · Notificaciones por correo al estudiante"
// Requerimiento 5 · Caso de uso UC-16
//
// Envía un correo al estudiante (vía Supabase Database Webhook AFTER UPDATE) cuando:
//   (a) el administrador responde una consulta  -> consulta.estado => 'respondido'
//   (b) el administrador cambia el estado de un reporte -> reporte.estado => 'en_revision' | 'cerrado'
//
// Integrada con `_shared/correo.ts`: usa plantilla UNIMET, Reply-To DDBE y
// auditoría automática en `public.bitacora_correo` (sin loguear PII).
// =============================================================================

import {
  CORREO_INSTITUCIONAL_DDBE,
  enviarCorreoResimet,
  envolverHtmlResimet,
  escapeHtml,
  jsonResponse,
  obtenerAppUrl,
  obtenerCorreoAuthUsuario,
  timingSafeEqual,
} from '../_shared/correo.ts';

type WebhookType = 'INSERT' | 'UPDATE' | 'DELETE';

interface WebhookPayload {
  type: WebhookType;
  table: string;
  schema?: string;
  record: Record<string, unknown> | null;
  old_record: Record<string, unknown> | null;
}

interface EventoNotificable {
  notificar: boolean;
  evento?: 'consulta_respondida' | 'reporte_estado_cambiado';
  estudianteId?: string;
  detalle?: {
    consultaId?: number | string;
    reporteId?: number | string;
    estadoAnterior?: string;
    estadoNuevo?: string;
    unidadId?: string | null;
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ESTADOS_REPORTE_NOTIFICABLES: Record<string, string> = {
  en_revision: 'En revisión',
  cerrado: 'Cerrado',
};

function asString(v: unknown): string | undefined {
  return typeof v === 'string' ? v : v == null ? undefined : String(v);
}

function asId(v: unknown): number | string | undefined {
  if (typeof v === 'number' || typeof v === 'string') return v;
  return undefined;
}

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function evaluarEvento(p: WebhookPayload): EventoNotificable {
  if (p.type !== 'UPDATE' || !p.record) return { notificar: false };
  if (p.schema && p.schema !== 'public') return { notificar: false };

  const rec = p.record;
  const old = p.old_record ?? {};
  const estudianteId = asString(rec.estudiante_id)?.trim();
  if (!estudianteId || !isUuid(estudianteId)) return { notificar: false };

  const estadoAnterior = asString(old.estado);
  const estadoNuevo = asString(rec.estado);

  if (p.table === 'consulta' && estadoNuevo === 'respondido' && estadoAnterior !== estadoNuevo) {
    return {
      notificar: true,
      evento: 'consulta_respondida',
      estudianteId,
      detalle: {
        consultaId: asId(rec.id),
        estadoAnterior,
        estadoNuevo,
        unidadId: asString(rec.unidad_id) ?? null,
      },
    };
  }

  if (
    p.table === 'reporte' &&
    estadoNuevo !== undefined &&
    estadoAnterior !== estadoNuevo &&
    Object.prototype.hasOwnProperty.call(ESTADOS_REPORTE_NOTIFICABLES, estadoNuevo)
  ) {
    return {
      notificar: true,
      evento: 'reporte_estado_cambiado',
      estudianteId,
      detalle: {
        reporteId: asId(rec.id),
        estadoAnterior,
        estadoNuevo,
        unidadId: asString(rec.unidad_id) ?? null,
      },
    };
  }

  return { notificar: false };
}

function construirMensaje(e: EventoNotificable): { subject: string; text: string; html: string } {
  const cuentaUrl = `${obtenerAppUrl()}/cuenta`;

  if (e.evento === 'consulta_respondida') {
    const subject = 'RESIMET · Tu consulta fue atendida';
    const text =
      'Hola,\n\n' +
      'El equipo de RESIMET (Universidad Metropolitana) marcó tu consulta como respondida.\n' +
      `Entra a tu cuenta en RESIMET para revisar su estado en "Mis consultas": ${cuentaUrl}?tab=consultas\n\n` +
      `Si necesitas seguimiento adicional, escríbenos a ${CORREO_INSTITUCIONAL_DDBE}.\n`;
    const html = envolverHtmlResimet({
      pretitulo: 'Actualización de solicitud · RESIMET',
      titulo: 'Tu consulta fue atendida por la DDBE',
      contenidoHtml:
        `<p>Hola,</p>` +
        `<p>El equipo de <strong>RESIMET</strong> (Universidad Metropolitana) actualizó el estado de tu consulta/solicitud.</p>` +
        `<p>Revisa tu bandeja de entrada o ingresa a tu cuenta en RESIMET para consultar el seguimiento.</p>`,
      textoBoton: 'Ver Mis consultas',
      urlBoton: `${cuentaUrl}?tab=consultas`,
    });
    return { subject, text, html };
  }

  const nuevo = e.detalle?.estadoNuevo ?? '';
  const etiqueta = ESTADOS_REPORTE_NOTIFICABLES[nuevo] ?? 'Actualizado';
  const subject = `RESIMET · Tu reporte confidencial cambió de estado: ${etiqueta}`;
  const text =
    'Hola,\n\n' +
    `El estado de tu reporte confidencial ahora es: ${etiqueta}.\n` +
    `Entra a tu cuenta en RESIMET para ver el detalle: ${cuentaUrl}?tab=reportes\n\n` +
    `Si deseas ampliar la información, responde a este correo o escribe a ${CORREO_INSTITUCIONAL_DDBE}.\n`;
  const html = envolverHtmlResimet({
    pretitulo: 'Seguimiento confidencial · RESIMET',
    titulo: `Tu reporte ahora está: ${etiqueta}`,
    contenidoHtml:
      `<p>Hola,</p>` +
      `<p>El equipo de la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) actualizó el estado de tu reporte confidencial a <strong>${escapeHtml(etiqueta)}</strong>.</p>` +
      `<p>Puedes consultar el historial en tu área personal.</p>`,
    textoBoton: 'Ver mis reportes',
    urlBoton: `${cuentaUrl}?tab=reportes`,
  });
  return { subject, text, html };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);

  const webhookSecret = Deno.env.get('NOTIFICAR_WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    console.error('notificar-estudiante: falta secret NOTIFICAR_WEBHOOK_SECRET');
    return jsonResponse({ ok: false, error: 'Servicio de notificaciones no configurado' }, 500);
  }

  const auth = req.headers.get('authorization') ?? '';
  const headerSecret = req.headers.get('x-webhook-secret') ?? '';
  const okAuth =
    timingSafeEqual(auth, `Bearer ${webhookSecret}`) ||
    timingSafeEqual(headerSecret, webhookSecret);
  if (!okAuth) return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);

  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
  }

  const evento = evaluarEvento(payload);
  if (!evento.notificar || !evento.estudianteId) {
    return jsonResponse({ ok: true, notificado: false, motivo: 'evento no notificable' });
  }

  try {
    const to = await obtenerCorreoAuthUsuario(evento.estudianteId);
    if (!to) {
      return jsonResponse(
        { ok: false, error: 'No se pudo resolver el correo del estudiante' },
        422
      );
    }

    const { subject, text, html } = construirMensaje(evento);
    const entidadTipo = evento.evento === 'consulta_respondida' ? 'consulta' : 'reporte';
    const entidadId =
      evento.evento === 'consulta_respondida'
        ? String(evento.detalle?.consultaId ?? '')
        : String(evento.detalle?.reporteId ?? '');

    const resultado = await enviarCorreoResimet({
      disparador: evento.evento || 'notificar_estudiante',
      entidadTipo,
      entidadId: entidadId || null,
      destinatarioTipo: 'estudiante',
      para: to,
      asunto: subject,
      texto: text,
      html,
      plantilla: 'uc16_notificar_estudiante',
    });

    return jsonResponse({
      ok: true,
      notificado: resultado.enviado,
      estado_envio: resultado.estado,
      evento: evento.evento,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'error desconocido';
    console.error('notificar-estudiante:', msg);
    return jsonResponse({ ok: false, error: msg }, 502);
  }
});
