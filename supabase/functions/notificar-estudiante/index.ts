// =============================================================================
// RESIMET — Supabase Edge Function: notificar-estudiante
// Tarjeta Trello #65 [Diego] "Post-MVP · Notificaciones por correo al estudiante"
// Requerimiento 5 · Caso de uso UC-16
//
// Envía un correo al estudiante cuando:
//   (a) el administrador responde una consulta  -> consulta.estado  => 'respondido'
//   (b) el administrador cambia el estado de un reporte -> reporte.estado => 'en_revision' | 'cerrado'
//
// Disparo recomendado: Supabase Database Webhook / trigger de BD (AFTER UPDATE)
// que hace POST a esta función con payload { type, table, record, old_record }.
// Ver documentación de despliegue al final de este archivo.
//
// SECRETOS (NUNCA en el repo; configurar con `supabase secrets set`):
//   RESEND_API_KEY            -> API key de Resend
//   RESEND_FROM_EMAIL         -> remitente verificado, p. ej. "RESIMET <residenciasestudiantiles@unimet.edu.ve>"
//   NOTIFICAR_WEBHOOK_SECRET  -> (OBLIGATORIO) secreto compartido para autenticar el webhook (fail-closed)
//   SUPABASE_URL              -> URL del proyecto Supabase (inyectado automáticamente por Supabase)
//   SUPABASE_SERVICE_ROLE_KEY -> service role key (inyectado automáticamente; NUNCA en frontend)
//   APP_URL                   -> (opcional) URL pública de RESIMET (default: https://resimet.vercel.app)
//
// Proveedor de correo: Resend (POST https://api.resend.com/emails).
// No se loguea información personal (correo, cédula, teléfono, etc.).
// =============================================================================

// ----- Tipos del payload de webhook de Supabase ------------------------------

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
  // Solo datos no sensibles para construir el mensaje:
  detalle?: {
    consultaId?: number | string;
    reporteId?: number | string;
    estadoAnterior?: string;
    estadoNuevo?: string;
    unidadId?: string | null;
  };
}

// ----- Helpers ---------------------------------------------------------------

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ESTADOS_REPORTE_NOTIFICABLES: Record<string, string> = {
  en_revision: 'En revisión',
  cerrado: 'Cerrado',
};

function asString(v: unknown): string | undefined {
  return typeof v === 'string' ? v : v == null ? undefined : String(v);
}

function asId(v: unknown): number | string | undefined {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return v;
  return undefined;
}

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/** Comparación en tiempo constante para secretos de webhook. */
function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bytesA = enc.encode(a);
  const bytesB = enc.encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function obtenerAppUrl(): string {
  const raw = Deno.env.get('APP_URL')?.trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  return 'https://resimet.vercel.app';
}

/** Decide si el webhook corresponde a uno de los dos eventos notificables. */
function evaluarEvento(p: WebhookPayload): EventoNotificable {
  if (p.type !== 'UPDATE' || !p.record) return { notificar: false };
  if (p.schema && p.schema !== 'public') return { notificar: false };

  const rec = p.record;
  const old = p.old_record ?? {};
  const estudianteId = asString(rec.estudiante_id)?.trim();
  if (!estudianteId || !isUuid(estudianteId)) return { notificar: false };

  const estadoAnterior = asString(old.estado);
  const estadoNuevo = asString(rec.estado);

  // (a) Admin responde una consulta: estado pasa a 'respondido'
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

  // (b) Admin cambia el estado de un reporte a un estado notificable válido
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

/** Construye asunto + cuerpos (texto y HTML) SIN datos sensibles. */
function construirMensaje(e: EventoNotificable): { subject: string; text: string; html: string } {
  const cuentaUrl = `${obtenerAppUrl()}/cuenta`;

  if (e.evento === 'consulta_respondida') {
    const subject = 'RESIMET · Tu consulta fue atendida';
    const text =
      'Hola,\n\n' +
      'El equipo de RESIMET (Universidad Metropolitana) marcó tu consulta como respondida.\n' +
      `Entra a tu cuenta en RESIMET para revisar su estado en "Mis consultas": ${cuentaUrl}\n\n` +
      'Si necesitas seguimiento adicional, escríbenos a residenciasestudiantiles@unimet.edu.ve.\n';
    const html =
      `<p>Hola,</p>` +
      `<p>El equipo de <strong>RESIMET</strong> (Universidad Metropolitana) marcó tu consulta como respondida.</p>` +
      `<p>Entra a tu cuenta en <a href="${cuentaUrl}"><strong>RESIMET</strong></a> para revisar su estado en <em>Mis consultas</em>.</p>` +
      `<p style="color:#666;font-size:12px">Si necesitas seguimiento adicional, escríbenos a residenciasestudiantiles@unimet.edu.ve.</p>`;
    return { subject, text, html };
  }

  // reporte_estado_cambiado (estadoNuevo ya validado contra ESTADOS_REPORTE_NOTIFICABLES)
  const nuevo = e.detalle?.estadoNuevo ?? '';
  const etiqueta = ESTADOS_REPORTE_NOTIFICABLES[nuevo] ?? 'Actualizado';
  const subject = `RESIMET · Tu reporte cambió de estado: ${etiqueta}`;
  const text =
    'Hola,\n\n' +
    `El estado de tu reporte ahora es: ${etiqueta}.\n` +
    `Entra a tu cuenta en RESIMET para ver el detalle: ${cuentaUrl}\n\n` +
    'Este es un mensaje automático; no respondas a este correo.\n';
  const html =
    `<p>Hola,</p>` +
    `<p>El estado de tu reporte ahora es: <strong>${etiqueta}</strong>.</p>` +
    `<p>Entra a tu cuenta en <a href="${cuentaUrl}"><strong>RESIMET</strong></a> para ver el detalle.</p>` +
    `<p style="color:#666;font-size:12px">Mensaje automático; no respondas a este correo.</p>`;
  return { subject, text, html };
}

/** Resuelve el correo del estudiante vía Supabase Auth Admin (no lo duplica ni lo loguea). */
async function obtenerCorreoEstudiante(userId: string): Promise<string | null> {
  if (!isUuid(userId)) return null;
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return null;

  const resp = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  if (!resp.ok) return null;

  const data = (await resp.json().catch(() => null)) as { email?: string } | null;
  return data?.email ?? null;
}

/** Envía el correo con Resend. Lanza error si falta configuración o Resend responde error. */
async function enviarConResend(
  to: string,
  subject: string,
  text: string,
  html: string
): Promise<void> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('RESEND_FROM_EMAIL');
  if (!apiKey) throw new Error('Falta secret RESEND_API_KEY');
  if (!from) throw new Error('Falta secret RESEND_FROM_EMAIL');

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, html }),
  });

  if (!resp.ok) {
    // No incluir el body con datos personales en logs; mensaje genérico.
    throw new Error(`Resend respondió ${resp.status}`);
  }
}

// ----- Servidor --------------------------------------------------------------

Deno.serve(async (req: Request): Promise<Response> => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  // Validación obligatoria (fail-closed): nunca aceptar peticiones sin secreto configurado
  const webhookSecret = Deno.env.get('NOTIFICAR_WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    console.error('notificar-estudiante: falta secret NOTIFICAR_WEBHOOK_SECRET');
    return json({ ok: false, error: 'Servicio de notificaciones no configurado' }, 500);
  }

  const auth = req.headers.get('authorization') ?? '';
  const headerSecret = req.headers.get('x-webhook-secret') ?? '';
  const okAuth =
    timingSafeEqual(auth, `Bearer ${webhookSecret}`) ||
    timingSafeEqual(headerSecret, webhookSecret);
  if (!okAuth) return json({ ok: false, error: 'Unauthorized' }, 401);

  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return json({ ok: false, error: 'JSON inválido' }, 400);
  }

  const evento = evaluarEvento(payload);
  if (!evento.notificar || !evento.estudianteId) {
    // Evento no notificable: éxito sin enviar (idempotente, no error).
    return json({ ok: true, notificado: false, motivo: 'evento no notificable' });
  }

  try {
    const to = await obtenerCorreoEstudiante(evento.estudianteId);
    if (!to) return json({ ok: false, error: 'No se pudo resolver el correo del estudiante' }, 422);

    const { subject, text, html } = construirMensaje(evento);
    await enviarConResend(to, subject, text, html);

    // Respuesta sin exponer el correo destino.
    return json({ ok: true, notificado: true, evento: evento.evento });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'error desconocido';
    // Log sin PII; el mensaje de Resend no incluye datos personales.
    console.error('notificar-estudiante:', msg);
    return json({ ok: false, error: msg }, 502);
  }
});

// =============================================================================
// DESPLIEGUE (referencia; esta función no incluye migración ni frontend)
//
// 1) supabase secrets set RESEND_API_KEY=... RESEND_FROM_EMAIL=... \
//      NOTIFICAR_WEBHOOK_SECRET=... [APP_URL=https://resimet.vercel.app]
//    (SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY se inyectan automáticamente en Supabase.)
// 2) supabase functions deploy notificar-estudiante --no-verify-jwt
// 3) Disparo recomendado (no incluido aquí): Supabase Database Webhook
//    AFTER UPDATE en public.consulta y public.reporte que haga POST a esta función
//    con { type:'UPDATE', schema:'public', table, record, old_record } y header
//    'x-webhook-secret: <NOTIFICAR_WEBHOOK_SECRET>' (o 'authorization: Bearer <secret>').
// 4) Proveedor de correo: Resend; remitente con dominio verificado (SPF/DKIM/DMARC).
//
// NOTA DE HONESTIDAD: sin RESEND_API_KEY, dominio verificado, secretos de Supabase
// y trigger/webhook configurado, esta función no puede enviar correos reales;
// aquí solo se provee el código. No se afirma entrega verificada.
// =============================================================================
