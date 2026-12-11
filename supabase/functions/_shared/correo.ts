// =============================================================================
// RESIMET — Módulo compartido de correos transaccionales (Supabase Edge Functions)
//
// Centraliza:
//   - Envío vía Resend API (Plan A, cuando CETIC entregue DNS SPF/DKIM/DMARC).
//   - Envío alternativo vía Google Apps Script Web App desde la cuenta oficial
//     `residenciasestudiantiles@unimet.edu.ve` (Plan B gratuito, sin esperar DNS).
//   - Degradación controlada cuando aún no existe ningún transporte configurado:
//     registra en `public.bitacora_correo` como `omitido_sin_resend` sin romper el flujo.
//   - Plantilla HTML institucional UNIMET/RESIMET con escape seguro contra XSS.
//   - Verificación de JWT de administrador o estudiante autenticado.
//   - Guardas de idempotencia y comparación de secretos en tiempo constante.
//
// REGLA DE PRIVACIDAD: nunca imprimir correos, teléfonos ni cédulas en console.log/error.
// =============================================================================

export const CORREO_INSTITUCIONAL_DDBE = 'residenciasestudiantiles@unimet.edu.ve';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-secret, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

export function timingSafeEqual(a: string, b: string): boolean {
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

export function obtenerAppUrl(): string {
  const raw = Deno.env.get('APP_URL')?.trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  return 'https://resimet.vercel.app';
}

export function obtenerCorreoAdmin(): string {
  const raw = Deno.env.get('RESIMET_ADMIN_EMAIL')?.trim();
  return raw && raw.includes('@') ? raw : CORREO_INSTITUCIONAL_DDBE;
}

export function obtenerReplyTo(): string {
  const raw = Deno.env.get('RESEND_REPLY_TO')?.trim();
  return raw && raw.includes('@') ? raw : CORREO_INSTITUCIONAL_DDBE;
}

export function escapeHtml(valor: unknown): string {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function textoAProsaHtml(texto: string): string {
  const parrafos = texto
    .trim()
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parrafos
    .map(
      (p) =>
        `<p style="margin:0 0 12px 0;line-height:1.6;color:#1e293b">${escapeHtml(p).replaceAll('\n', '<br />')}</p>`
    )
    .join('');
}

export function envolverHtmlResimet(opts: {
  pretitulo?: string;
  titulo: string;
  contenidoHtml: string;
  textoBoton?: string;
  urlBoton?: string;
  notaPie?: string;
}): string {
  const botonHtml =
    opts.textoBoton && opts.urlBoton
      ? `<p style="margin:22px 0">` +
        `<a href="${escapeHtml(opts.urlBoton)}" style="display:inline-block;background:#003087;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px">${escapeHtml(opts.textoBoton)}</a>` +
        `</p>`
      : '';

  const pieExtra = opts.notaPie
    ? `<p style="margin:0 0 8px 0;font-size:12px;color:#475569">${escapeHtml(opts.notaPie)}</p>`
    : '';

  return (
    `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f4f6fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">` +
    `<div style="max-width:620px;margin:24px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">` +
    `<div style="background:#003087;padding:20px 26px;border-bottom:4px solid #f58220">` +
    `<p style="margin:0;color:#cbd5e1;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;font-weight:700">${escapeHtml(opts.pretitulo || 'RESIMET · Universidad Metropolitana')}</p>` +
    `<h1 style="margin:6px 0 0 0;color:#ffffff;font-size:20px;line-height:1.3">${escapeHtml(opts.titulo)}</h1>` +
    `</div>` +
    `<div style="padding:24px 26px;font-size:14px;color:#1e293b;line-height:1.6">` +
    opts.contenidoHtml +
    botonHtml +
    `</div>` +
    `<div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 26px">` +
    pieExtra +
    `<p style="margin:0;font-size:12px;color:#64748b">Dirección de Desarrollo y Bienestar Estudiantil (DDBE) · Universidad Metropolitana<br />` +
    `Correo oficial: <a href="mailto:${CORREO_INSTITUCIONAL_DDBE}" style="color:#003087;text-decoration:none;font-weight:600">${CORREO_INSTITUCIONAL_DDBE}</a></p>` +
    `</div>` +
    `</div></body></html>`
  );
}

// ----- Cliente REST interno de Supabase (Service Role) -----------------------

function getServiceConfig(): { supabaseUrl: string; serviceKey: string } | null {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.replace(/\/+$/, '');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return null;
  return { supabaseUrl, serviceKey };
}

export async function supabaseRest<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const cfg = getServiceConfig();
  if (!cfg) return { ok: false, status: 500, data: null };

  const headers = new Headers(init.headers ?? {});
  headers.set('apikey', cfg.serviceKey);
  headers.set('Authorization', `Bearer ${cfg.serviceKey}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resp = await fetch(`${cfg.supabaseUrl}/rest/v1/${path.replace(/^\/+/, '')}`, {
    ...init,
    headers,
  });

  const text = await resp.text();
  let data: T | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = null;
    }
  }
  return { ok: resp.ok, status: resp.status, data };
}

export async function obtenerCorreoAuthUsuario(userId: string): Promise<string | null> {
  const cfg = getServiceConfig();
  if (!cfg) return null;

  const resp = await fetch(`${cfg.supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
  });
  if (!resp.ok) return null;
  const data = (await resp.json().catch(() => null)) as { email?: string } | null;
  return data?.email ?? null;
}

export async function verificarUsuarioDesdeRequest(
  req: Request
): Promise<{ id: string; email: string } | null> {
  const cfg = getServiceConfig();
  if (!cfg) return null;

  const auth = req.headers.get('authorization') ?? '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const jwt = auth.slice(7).trim();
  if (!jwt || jwt.length < 20) return null;

  const resp = await fetch(`${cfg.supabaseUrl}/auth/v1/user`, {
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${jwt}` },
  });
  if (!resp.ok) return null;
  const data = (await resp.json().catch(() => null)) as { id?: string; email?: string } | null;
  if (!data?.id) return null;
  return { id: data.id, email: data.email ?? '' };
}

export async function verificarAdminDesdeRequest(
  req: Request
): Promise<{ id: string; email: string; nombre: string; cargo: string | null } | null> {
  const usuario = await verificarUsuarioDesdeRequest(req);
  if (!usuario) return null;

  const res = await supabaseRest<Array<{ id: string; nombre: string; cargo: string | null }>>(
    `administrador?id=eq.${encodeURIComponent(usuario.id)}&activo=eq.true&select=id,nombre,cargo&limit=1`
  );
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) return null;
  const admin = res.data[0];
  return { id: admin.id, email: usuario.email, nombre: admin.nombre, cargo: admin.cargo };
}

// ----- Bitácora e idempotencia -----------------------------------------------

export interface EntradaBitacora {
  disparador: string;
  entidadTipo?: string | null;
  entidadId?: string | null;
  destinatarioTipo: 'proveedor' | 'estudiante' | 'admin' | 'contacto';
  destinatarioCorreo: string;
  ccCorreo?: string | null;
  asunto: string;
  cuerpoTexto?: string | null;
  plantilla?: string;
  estadoEnvio: 'enviado' | 'omitido_sin_resend' | 'error';
  detalleError?: string | null;
  enviadoPor?: string | null;
}

export async function registrarBitacoraCorreo(entrada: EntradaBitacora): Promise<void> {
  try {
    await supabaseRest('bitacora_correo', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        disparador: entrada.disparador.slice(0, 60),
        entidad_tipo: entrada.entidadTipo ? entrada.entidadTipo.slice(0, 30) : null,
        entidad_id: entrada.entidadId ? String(entrada.entidadId) : null,
        destinatario_tipo: entrada.destinatarioTipo,
        destinatario_correo: entrada.destinatarioCorreo.slice(0, 160),
        cc_correo: entrada.ccCorreo ? entrada.ccCorreo.slice(0, 200) : null,
        asunto: entrada.asunto.slice(0, 240),
        cuerpo_texto: entrada.cuerpoTexto ?? null,
        plantilla: (entrada.plantilla || 'automatico').slice(0, 40),
        estado_envio: entrada.estadoEnvio,
        detalle_error: entrada.detalleError ?? null,
        enviado_por: entrada.enviadoPor ?? null,
      }),
    });
  } catch {
    console.error('bitacora_correo: fallo al registrar auditoria');
  }
}

export async function yaSeEnvioRecientemente(
  disparador: string,
  entidadTipo: string,
  entidadId: string,
  destinatarioTipo: 'proveedor' | 'estudiante' | 'admin' | 'contacto',
  minutosVentana = 15
): Promise<boolean> {
  const desdeIso = new Date(Date.now() - minutosVentana * 60 * 1000).toISOString();
  const query =
    `bitacora_correo?select=id&limit=1` +
    `&disparador=eq.${encodeURIComponent(disparador)}` +
    `&entidad_tipo=eq.${encodeURIComponent(entidadTipo)}` +
    `&entidad_id=eq.${encodeURIComponent(entidadId)}` +
    `&destinatario_tipo=eq.${encodeURIComponent(destinatarioTipo)}` +
    `&creado_en=gte.${encodeURIComponent(desdeIso)}`;

  const res = await supabaseRest<Array<{ id: number }>>(query);
  return Boolean(res.ok && Array.isArray(res.data) && res.data.length > 0);
}

// ----- Envío con Resend + registro automático en bitácora --------------------

export interface ParametrosEnvioCorreo {
  disparador: string;
  entidadTipo?: string | null;
  entidadId?: string | null;
  destinatarioTipo: 'proveedor' | 'estudiante' | 'admin' | 'contacto';
  para: string;
  cc?: string[];
  replyTo?: string;
  asunto: string;
  texto: string;
  html: string;
  plantilla?: string;
  enviadoPor?: string | null;
}

export interface ResultadoEnvioCorreo {
  enviado: boolean;
  estado: 'enviado' | 'omitido_sin_resend' | 'error';
  transporte?: 'resend' | 'google_apps_script' | 'ninguno';
  error?: string;
}

async function enviarViaGoogleAppsScript(opts: {
  relayUrl: string;
  relaySecret: string;
  para: string;
  cc: string[];
  replyTo: string;
  asunto: string;
  texto: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const resp = await fetch(opts.relayUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      secret: opts.relaySecret,
      to: opts.para,
      cc: opts.cc.join(','),
      replyTo: opts.replyTo,
      subject: opts.asunto,
      text: opts.texto,
      html: opts.html,
      senderName: 'RESIMET · UNIMET',
    }),
  });

  if (!resp.ok) {
    return { ok: false, error: `Google Apps Script respondió HTTP ${resp.status}` };
  }

  const data = (await resp.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!data || data.ok !== true) {
    return { ok: false, error: data?.error || 'Respuesta inválida de Google Apps Script' };
  }
  return { ok: true };
}

export async function enviarCorreoResimet(
  params: ParametrosEnvioCorreo
): Promise<ResultadoEnvioCorreo> {
  const apiKey = Deno.env.get('RESEND_API_KEY')?.trim();
  const from = Deno.env.get('RESEND_FROM_EMAIL')?.trim();
  const gasUrl = Deno.env.get('GAS_RELAY_URL')?.trim();
  const gasSecret = Deno.env.get('GAS_RELAY_SECRET')?.trim();

  const ccLimpio = (params.cc || [])
    .map((c) => c.trim().toLowerCase())
    .filter((c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c));
  const ccTexto = ccLimpio.length > 0 ? ccLimpio.join(', ') : null;
  const replyToFinal = params.replyTo || obtenerReplyTo();

  const usaResend = Boolean(apiKey && from);
  const usaGas = !usaResend && Boolean(gasUrl && gasSecret && /^https:\/\//i.test(gasUrl));

  if (!usaResend && !usaGas) {
    await registrarBitacoraCorreo({
      disparador: params.disparador,
      entidadTipo: params.entidadTipo,
      entidadId: params.entidadId,
      destinatarioTipo: params.destinatarioTipo,
      destinatarioCorreo: params.para,
      ccCorreo: ccTexto,
      asunto: params.asunto,
      cuerpoTexto: params.texto,
      plantilla: params.plantilla || 'automatico',
      estadoEnvio: 'omitido_sin_resend',
      detalleError:
        'Sin transporte configurado (faltan RESEND_API_KEY/RESEND_FROM_EMAIL o GAS_RELAY_URL/GAS_RELAY_SECRET)',
      enviadoPor: params.enviadoPor,
    });
    return {
      enviado: false,
      estado: 'omitido_sin_resend',
      transporte: 'ninguno',
      error: 'Aún no está configurado Resend ni el puente gratuito de Google Apps Script',
    };
  }

  try {
    if (usaGas && gasUrl && gasSecret) {
      const resGas = await enviarViaGoogleAppsScript({
        relayUrl: gasUrl,
        relaySecret: gasSecret,
        para: params.para,
        cc: ccLimpio,
        replyTo: replyToFinal,
        asunto: params.asunto,
        texto: params.texto,
        html: params.html,
      });

      if (!resGas.ok) {
        const detalle = resGas.error || 'Fallo en Google Apps Script';
        await registrarBitacoraCorreo({
          disparador: params.disparador,
          entidadTipo: params.entidadTipo,
          entidadId: params.entidadId,
          destinatarioTipo: params.destinatarioTipo,
          destinatarioCorreo: params.para,
          ccCorreo: ccTexto,
          asunto: params.asunto,
          cuerpoTexto: params.texto,
          plantilla: params.plantilla || 'automatico',
          estadoEnvio: 'error',
          detalleError: detalle,
          enviadoPor: params.enviadoPor,
        });
        return {
          enviado: false,
          estado: 'error',
          transporte: 'google_apps_script',
          error: detalle,
        };
      }

      await registrarBitacoraCorreo({
        disparador: params.disparador,
        entidadTipo: params.entidadTipo,
        entidadId: params.entidadId,
        destinatarioTipo: params.destinatarioTipo,
        destinatarioCorreo: params.para,
        ccCorreo: ccTexto,
        asunto: params.asunto,
        cuerpoTexto: params.texto,
        plantilla: params.plantilla || 'automatico',
        estadoEnvio: 'enviado',
        enviadoPor: params.enviadoPor,
      });
      return { enviado: true, estado: 'enviado', transporte: 'google_apps_script' };
    }

    const body: Record<string, unknown> = {
      from,
      to: [params.para],
      reply_to: replyToFinal,
      subject: params.asunto,
      text: params.texto,
      html: params.html,
    };
    if (ccLimpio.length > 0) {
      body.cc = ccLimpio;
    }

    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const detalle = `Resend respondió HTTP ${resp.status}`;
      await registrarBitacoraCorreo({
        disparador: params.disparador,
        entidadTipo: params.entidadTipo,
        entidadId: params.entidadId,
        destinatarioTipo: params.destinatarioTipo,
        destinatarioCorreo: params.para,
        ccCorreo: ccTexto,
        asunto: params.asunto,
        cuerpoTexto: params.texto,
        plantilla: params.plantilla || 'automatico',
        estadoEnvio: 'error',
        detalleError: detalle,
        enviadoPor: params.enviadoPor,
      });
      return { enviado: false, estado: 'error', transporte: 'resend', error: detalle };
    }

    await registrarBitacoraCorreo({
      disparador: params.disparador,
      entidadTipo: params.entidadTipo,
      entidadId: params.entidadId,
      destinatarioTipo: params.destinatarioTipo,
      destinatarioCorreo: params.para,
      ccCorreo: ccTexto,
      asunto: params.asunto,
      cuerpoTexto: params.texto,
      plantilla: params.plantilla || 'automatico',
      estadoEnvio: 'enviado',
      enviadoPor: params.enviadoPor,
    });
    return { enviado: true, estado: 'enviado', transporte: 'resend' };
  } catch (err) {
    const detalle = err instanceof Error ? err.message : 'Error de red enviando correo';
    await registrarBitacoraCorreo({
      disparador: params.disparador,
      entidadTipo: params.entidadTipo,
      entidadId: params.entidadId,
      destinatarioTipo: params.destinatarioTipo,
      destinatarioCorreo: params.para,
      ccCorreo: ccTexto,
      asunto: params.asunto,
      cuerpoTexto: params.texto,
      plantilla: params.plantilla || 'automatico',
      estadoEnvio: 'error',
      detalleError: detalle,
      enviadoPor: params.enviadoPor,
    });
    return {
      enviado: false,
      estado: 'error',
      transporte: usaGas ? 'google_apps_script' : 'resend',
      error: detalle,
    };
  }
}
