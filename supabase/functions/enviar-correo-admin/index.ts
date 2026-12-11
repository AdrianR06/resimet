// =============================================================================
// RESIMET — Supabase Edge Function: enviar-correo-admin (Disparador #10)
// Envío directo de correos desde el panel /admin (Modal de Data Residentes)
//
// Qué hace:
//   1. Valida obligatoriamente el JWT de un administrador activo en `public.administrador`.
//   2. Envía el correo desde la identidad oficial de RESIMET (Resend + Reply-To DDBE).
//   3. Guarda copia inmutable del envío en `public.bitacora_correo` (`enviado_por = admin.id`).
//   4. Si viene asociado a una `consulta_id`, actualiza `consulta.estado = 'respondido'`
//      y avanza `consulta.estado_gestion` de `'pendiente_revision'` a `'en_contacto'`.
//   5. Si `RESEND_API_KEY` aún no está configurado, deja el registro en `bitacora_correo`
//      como `omitido_sin_resend` y responde claramente al frontend para que ofrezca
//      el respaldo de `mailto:`.
// =============================================================================

import {
  CORS_HEADERS,
  enviarCorreoResimet,
  envolverHtmlResimet,
  jsonResponse,
  supabaseRest,
  textoAProsaHtml,
  verificarAdminDesdeRequest,
} from '../_shared/correo.ts';

interface PayloadCorreoAdmin {
  para: string;
  cc?: string;
  asunto: string;
  cuerpo: string;
  plantilla?: string;
  consulta_id?: number;
  destinatario_tipo?: 'estudiante' | 'proveedor' | 'contacto';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }

  const admin = await verificarAdminDesdeRequest(req);
  if (!admin) {
    return jsonResponse(
      { ok: false, error: 'Solo el personal administrador autorizado puede enviar correos' },
      403
    );
  }

  let body: PayloadCorreoAdmin;
  try {
    body = (await req.json()) as PayloadCorreoAdmin;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
  }

  const para = String(body.para || '')
    .trim()
    .toLowerCase();
  const asunto = String(body.asunto || '').trim();
  const cuerpo = String(body.cuerpo || '').trim();
  const plantilla = String(body.plantilla || 'manual_admin')
    .trim()
    .slice(0, 40);
  const consultaId = body.consulta_id != null ? Number(body.consulta_id) : null;
  const destinatarioTipo = body.destinatario_tipo || 'estudiante';

  if (!EMAIL_REGEX.test(para)) {
    return jsonResponse({ ok: false, error: 'El correo destinatario no es válido' }, 400);
  }
  if (asunto.length < 3 || asunto.length > 240) {
    return jsonResponse({ ok: false, error: 'El asunto debe tener entre 3 y 240 caracteres' }, 400);
  }
  if (cuerpo.length < 5 || cuerpo.length > 10000) {
    return jsonResponse({ ok: false, error: 'El cuerpo del correo es obligatorio' }, 400);
  }

  const ccLista = String(body.cc || '')
    .split(/[,;\s]+/)
    .map((c) => c.trim().toLowerCase())
    .filter((c) => EMAIL_REGEX.test(c));

  const html = envolverHtmlResimet({
    pretitulo: 'Comunicación oficial · DDBE UNIMET',
    titulo: asunto,
    contenidoHtml: textoAProsaHtml(cuerpo),
    notaPie: `Enviado por ${admin.nombre}${admin.cargo ? ` (${admin.cargo})` : ''} a través del panel RESIMET.`,
  });

  const resultado = await enviarCorreoResimet({
    disparador: 'envio_directo_admin',
    entidadTipo: consultaId ? 'consulta' : 'manual',
    entidadId: consultaId ? String(consultaId) : null,
    destinatarioTipo,
    para,
    cc: ccLista,
    asunto,
    texto: cuerpo,
    html,
    plantilla,
    enviadoPor: admin.id,
  });

  // Si el correo fue enviado (o incluso si se guardó en bitácora) y pertenece a una consulta,
  // actualizamos el estado cuando se envió con éxito.
  if (consultaId && resultado.enviado) {
    const actualRes = await supabaseRest<Array<{ estado_gestion: string }>>(
      `consulta?id=eq.${encodeURIComponent(String(consultaId))}&select=estado_gestion&limit=1`
    );
    const estadoActual = actualRes.data?.[0]?.estado_gestion;
    const patch: Record<string, string> = { estado: 'respondido' };
    if (!estadoActual || estadoActual === 'pendiente_revision') {
      patch.estado_gestion = 'en_contacto';
    }
    await supabaseRest(`consulta?id=eq.${encodeURIComponent(String(consultaId))}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(patch),
    });
  }

  return jsonResponse({
    ok: resultado.enviado,
    estado_envio: resultado.estado,
    error: resultado.error ?? null,
  });
});
