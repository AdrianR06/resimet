// =============================================================================
// RESIMET — Supabase Edge Function: notificar-estudiante
// Tarjeta Trello #65 [Diego] "Post-MVP · Notificaciones por correo al estudiante"
// Requerimiento 5 · Caso de uso UC-16
//
// Envía un correo al estudiante cuando:
//   (a) el administrador responde una consulta  -> consulta.estado  => 'respondido'
//   (b) el administrador cambia el estado de un reporte -> reporte.estado cambia
//
// Disparo recomendado: Supabase Database Webhook / trigger de BD (AFTER UPDATE)
// que hace POST a esta función con payload { type, table, record, old_record }.
// Ver documentación de despliegue al final de este archivo.
//
// SECRETOS (NUNCA en el repo; configurar con `supabase secrets set`):
//   RESEND_API_KEY            -> API key de Resend
//   RESEND_FROM_EMAIL         -> remitente verificado, p. ej. "RESIMET <resimet@tu-dominio.unimet.edu.ve>"
//   SUPABASE_URL              -> URL del proyecto Supabase
//   SUPABASE_SERVICE_ROLE_KEY -> service role key (solo servidor; NUNCA en frontend)
//   NOTIFICAR_WEBHOOK_SECRET  -> (opcional) secreto compartido para validar el webhook
//
// Proveedor de correo: Resend (POST https://api.resend.com/emails).
// No se loguea información personal (correo, cédula, teléfono, etc.).
// =============================================================================

// ----- Tipos del payload de webhook de Supabase ------------------------------

type WebhookType = "INSERT" | "UPDATE" | "DELETE";

interface WebhookPayload {
  type: WebhookType;
  table: string;
  schema?: string;
  record: Record<string, unknown> | null;
  old_record: Record<string, unknown> | null;
}

interface EventoNotificable {
  notificar: boolean;
  evento?: "consulta_respondida" | "reporte_estado_cambiado";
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

function asString(v: unknown): string | undefined {
  return typeof v === "string" ? v : v == null ? undefined : String(v);
}

function asId(v: unknown): number | string | undefined {
  if (typeof v === "number") return v;
  if (typeof v === "string") return v;
  return undefined;
}

/** Decide si el webhook corresponde a uno de los dos eventos notificables. */
function evaluarEvento(p: WebhookPayload): EventoNotificable {
  if (p.type !== "UPDATE" || !p.record) return { notificar: false };

  const rec = p.record;
  const old = p.old_record ?? {};
  const estudianteId = asString(rec.estudiante_id);
  if (!estudianteId) return { notificar: false };

  const estadoAnterior = asString(old.estado);
  const estadoNuevo = asString(rec.estado);

  // (a) Admin responde una consulta: estado pasa a 'respondido'
  if (
    p.table === "consulta" &&
    estadoNuevo === "respondido" &&
    estadoAnterior !== estadoNuevo
  ) {
    return {
      notificar: true,
      evento: "consulta_respondida",
      estudianteId,
      detalle: {
        consultaId: asId(rec.id),
        estadoAnterior,
        estadoNuevo,
        unidadId: asString(rec.unidad_id) ?? null,
      },
    };
  }

  // (b) Admin cambia el estado de un reporte
  if (
    p.table === "reporte" &&
    estadoNuevo !== undefined &&
    estadoAnterior !== estadoNuevo
  ) {
    return {
      notificar: true,
      evento: "reporte_estado_cambiado",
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

const ETIQUETA_ESTADO_REPORTE: Record<string, string> = {
  nuevo: "Nuevo",
  en_revision: "En revisión",
  cerrado: "Cerrado",
};

/** Construye asunto + cuerpos (texto y HTML) SIN datos sensibles. */
function construirMensaje(e: EventoNotificable): { subject: string; text: string; html: string } {
  if (e.evento === "consulta_respondida") {
    const subject = "RESIMET · Tu consulta fue respondida";
    const text =
      "Hola,\n\n" +
      "El equipo de la DDBE (Universidad Metropolitana) ha respondido tu consulta.\n" +
      "Entra a tu cuenta en RESIMET para ver la respuesta en \"Mis consultas\".\n\n" +
      "Este es un mensaje automático; no respondas a este correo.\n";
    const html =
      `<p>Hola,</p>` +
      `<p>El equipo de la <strong>DDBE</strong> (Universidad Metropolitana) ha respondido tu consulta.</p>` +
      `<p>Entra a tu cuenta en <strong>RESIMET</strong> para ver la respuesta en <em>Mis consultas</em>.</p>` +
      `<p style="color:#666;font-size:12px">Mensaje automático; no respondas a este correo.</p>`;
    return { subject, text, html };
  }

  // reporte_estado_cambiado
  const nuevo = e.detalle?.estadoNuevo ?? "actualizado";
  const etiqueta = ETIQUETA_ESTADO_REPORTE[nuevo] ?? nuevo;
  const subject = `RESIMET · Tu reporte cambió de estado: ${etiqueta}`;
  const text =
    "Hola,\n\n" +
    `El estado de tu reporte ahora es: ${etiqueta}.\n` +
    "Entra a tu cuenta en RESIMET para ver el detalle.\n\n" +
    "Este es un mensaje automático; no respondas a este correo.\n";
  const html =
    `<p>Hola,</p>` +
    `<p>El estado de tu reporte ahora es: <strong>${etiqueta}</strong>.</p>` +
    `<p>Entra a tu cuenta en <strong>RESIMET</strong> para ver el detalle.</p>` +
    `<p style="color:#666;font-size:12px">Mensaje automático; no respondas a este correo.</p>`;
  return { subject, text, html };
}

/** Resuelve el correo del estudiante vía Supabase Auth Admin (no lo duplica ni lo loguea). */
async function obtenerCorreoEstudiante(userId: string): Promise<string | null> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return null;

  const resp = await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  if (!resp.ok) return null;

  const data = (await resp.json().catch(() => null)) as { email?: string } | null;
  return data?.email ?? null;
}

/** Envía el correo con Resend. Lanza error si falta configuración o Resend responde error. */
async function enviarConResend(to: string, subject: string, text: string, html: string): Promise<void> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM_EMAIL");
  if (!apiKey) throw new Error("Falta secret RESEND_API_KEY");
  if (!from) throw new Error("Falta secret RESEND_FROM_EMAIL");

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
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
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  // (opcional) validar secreto del webhook
  const webhookSecret = Deno.env.get("NOTIFICAR_WEBHOOK_SECRET");
  if (webhookSecret) {
    const auth = req.headers.get("authorization") ?? "";
    const headerSecret = req.headers.get("x-webhook-secret") ?? "";
    const okAuth = auth === `Bearer ${webhookSecret}` || headerSecret === webhookSecret;
    if (!okAuth) return json({ ok: false, error: "Unauthorized" }, 401);
  }

  let payload: WebhookPayload;
  try {
    payload = (await req.json()) as WebhookPayload;
  } catch {
    return json({ ok: false, error: "JSON inválido" }, 400);
  }

  const evento = evaluarEvento(payload);
  if (!evento.notificar || !evento.estudianteId) {
    // Evento no notificable: éxito sin enviar (idempotente, no error).
    return json({ ok: true, notificado: false, motivo: "evento no notificable" });
  }

  try {
    const to = await obtenerCorreoEstudiante(evento.estudianteId);
    if (!to) return json({ ok: false, error: "No se pudo resolver el correo del estudiante" }, 422);

    const { subject, text, html } = construirMensaje(evento);
    await enviarConResend(to, subject, text, html);

    // Respuesta sin exponer el correo destino.
    return json({ ok: true, notificado: true, evento: evento.evento });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "error desconocido";
    // Log sin PII; el mensaje de Resend no incluye datos personales.
    console.error("notificar-estudiante:", msg);
    return json({ ok: false, error: msg }, 502);
  }
});

// =============================================================================
// DESPLIEGUE (referencia; esta función no incluye migración ni frontend)
//
// 1) supabase secrets set RESEND_API_KEY=... RESEND_FROM_EMAIL=... \
//      SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... [NOTIFICAR_WEBHOOK_SECRET=...]
//    (SUPABASE_URL/SERVICE_ROLE_KEY suelen estar disponibles en el entorno; no hardcodear.)
// 2) supabase functions deploy notificar-estudiante
// 3) Disparo recomendado (no incluido aquí): Supabase Database Webhook o trigger
//    AFTER UPDATE en public.consulta / public.reporte que haga POST a esta función
//    con { type:'UPDATE', table, record, old_record }. Si se usa NOTIFICAR_WEBHOOK_SECRET,
//    enviar header 'authorization: Bearer <secret>' o 'x-webhook-secret'.
// 4) Proveedor de correo: Resend; remitente con dominio verificado (SPF/DKIM/DMARC).
//
// NOTA DE HONESTIDAD: sin RESEND_API_KEY, dominio verificado, secretos de Supabase
// y trigger/webhook configurado, esta función no puede enviar correos reales;
// aquí solo se provee el código. No se afirma entrega verificada.
// =============================================================================
