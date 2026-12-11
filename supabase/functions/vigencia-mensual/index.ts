// =============================================================================
// RESIMET — Supabase Edge Function: vigencia-mensual
// Ciclo mensual automatizado de vigencia (30 días -> aviso; +7 días sin respuesta -> baja)
//
// Qué hace:
//   1) Invoca la RPC `public.procesar_vigencia_mensual()` con SERVICE_ROLE_KEY.
//   2) Por cada residencia en `avisos_mensuales` (>= 30 días sin confirmar):
//      envía correo desde RESIMET con enlace a `/formularios?tab=actualizar`
//      para Confirmar vigencia o Actualizar datos en un plazo máximo de 7 días.
//   3) Por cada residencia en `bajas_automaticas` (>= 7 días desde el aviso sin respuesta):
//      envía notificación de baja automática informando que puede reactivarla
//      contactando a residenciasestudiantiles@unimet.edu.ve.
//
// SECRETOS (configurar con `supabase secrets set`):
//   RESEND_API_KEY            -> API key de Resend
//   RESEND_FROM_EMAIL         -> p. ej. "RESIMET <residenciasestudiantiles@unimet.edu.ve>"
//   VIGENCIA_CRON_SECRET      -> secreto compartido para autenticar el cron diario (fail-closed)
//   SUPABASE_URL              -> inyectado automáticamente por Supabase
//   SUPABASE_SERVICE_ROLE_KEY -> inyectado automáticamente por Supabase
//   APP_URL                   -> opcional (default: https://resimet.vercel.app)
// =============================================================================

interface UnidadAviso {
  codigo: string;
  titulo: string;
  correo: string;
}

interface ResultadoVigencia {
  ok: boolean;
  bajas_automaticas: UnidadAviso[];
  avisos_mensuales: UnidadAviso[];
}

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

async function enviarConResend(
  to: string,
  subject: string,
  text: string,
  html: string
): Promise<void> {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('RESEND_FROM_EMAIL');
  if (!apiKey || !from) {
    throw new Error('Faltan secrets RESEND_API_KEY o RESEND_FROM_EMAIL');
  }

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, html }),
  });

  if (!resp.ok) {
    throw new Error(`Resend respondió ${resp.status}`);
  }
}

function construirCorreoAvisoMensual(u: UnidadAviso, appUrl: string) {
  const enlace = `${appUrl}/formularios?tab=actualizar`;
  const subject = `RESIMET · Confirma la vigencia de tu residencia ${u.codigo} (tienes 7 días)`;
  const text =
    'Hola,\n\n' +
    `Ha transcurrido un mes desde la última confirmación de tu residencia "${u.titulo}" (código ${u.codigo}) en RESIMET.\n\n` +
    'Para mantenerla visible en el catálogo de la Universidad Metropolitana, ingresa al siguiente enlace con el código de tu residencia, tu cédula/RIF y tu correo registrado (no necesitas crear cuenta):\n' +
    `${enlace}\n\n` +
    'Allí podrás:\n' +
    '1. Confirmar vigencia con 1 clic si todos los datos siguen igual.\n' +
    '2. Actualizar datos (precio, disponibilidad, servicios o condiciones).\n\n' +
    'IMPORTANTE: Si no confirmas en un plazo de 7 días calendario, la residencia se dará de baja automáticamente del catálogo.\n\n' +
    'Equipo RESIMET · residenciasestudiantiles@unimet.edu.ve\n';

  const html =
    `<p>Hola,</p>` +
    `<p>Ha transcurrido un mes desde la última confirmación de tu residencia <strong>${u.titulo}</strong> (código <code>${u.codigo}</code>) en <strong>RESIMET</strong>.</p>` +
    `<p>Para mantenerla activa en el catálogo de la Universidad Metropolitana, ingresa con tu código de residencia, cédula/RIF y correo registrado (sin iniciar sesión):</p>` +
    `<p><a href="${enlace}" style="display:inline-block;background:#003087;color:#ffffff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:bold">Confirmar vigencia o actualizar datos</a></p>` +
    `<p><strong>Importante:</strong> Dispones de <strong>7 días calendario</strong> a partir de este correo. Si no recibimos confirmación, la publicación saldrá de baja automáticamente.</p>` +
    `<p style="color:#666;font-size:12px">Equipo RESIMET · Universidad Metropolitana · residenciasestudiantiles@unimet.edu.ve</p>`;

  return { subject, text, html };
}

function construirCorreoBajaAutomatica(u: UnidadAviso, appUrl: string) {
  const subject = `RESIMET · Tu residencia ${u.codigo} fue retirada por vencimiento de vigencia`;
  const text =
    'Hola,\n\n' +
    `Tras cumplirse los 7 días posteriores al aviso mensual sin recibir confirmación, tu residencia "${u.titulo}" (código ${u.codigo}) fue retirada automáticamente del catálogo público de RESIMET.\n\n` +
    `Si tu alojamiento sigue disponible y deseas reactivarlo, escríbenos a residenciasestudiantiles@unimet.edu.ve o visita ${appUrl}/contacto.\n\n` +
    'Equipo RESIMET · Universidad Metropolitana\n';

  const html =
    `<p>Hola,</p>` +
    `<p>Tras cumplirse los <strong>7 días</strong> posteriores al recordatorio mensual sin recibir confirmación, tu residencia <strong>${u.titulo}</strong> (código <code>${u.codigo}</code>) fue dada de baja automáticamente del catálogo de <strong>RESIMET</strong>.</p>` +
    `<p>Si aún está disponible y deseas reactivarla, escríbenos a <a href="mailto:residenciasestudiantiles@unimet.edu.ve">residenciasestudiantiles@unimet.edu.ve</a> o visita <a href="${appUrl}/contacto">nuestra página de contacto</a>.</p>` +
    `<p style="color:#666;font-size:12px">Equipo RESIMET · Universidad Metropolitana</p>`;

  return { subject, text, html };
}

Deno.serve(async (req: Request): Promise<Response> => {
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const cronSecret = Deno.env.get('VIGENCIA_CRON_SECRET')?.trim();
  if (!cronSecret) {
    console.error('vigencia-mensual: falta secret VIGENCIA_CRON_SECRET');
    return json({ ok: false, error: 'Cron de vigencia no configurado' }, 500);
  }

  const auth = req.headers.get('authorization') ?? '';
  const headerSecret = req.headers.get('x-cron-secret') ?? '';
  const autorizado =
    timingSafeEqual(auth, `Bearer ${cronSecret}`) || timingSafeEqual(headerSecret, cronSecret);
  if (!autorizado) return json({ ok: false, error: 'Unauthorized' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return json({ ok: false, error: 'Faltan variables internas de Supabase' }, 500);
  }

  try {
    const rpcResp = await fetch(`${supabaseUrl}/rest/v1/rpc/procesar_vigencia_mensual`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (!rpcResp.ok) {
      throw new Error(`Error al ejecutar procesar_vigencia_mensual (${rpcResp.status})`);
    }

    const resultado = (await rpcResp.json()) as ResultadoVigencia;
    const appUrl = obtenerAppUrl();
    const tieneResend = Boolean(
      Deno.env.get('RESEND_API_KEY') && Deno.env.get('RESEND_FROM_EMAIL')
    );

    let avisosEnviados = 0;
    let bajasNotificadas = 0;

    if (tieneResend) {
      for (const u of resultado.avisos_mensuales || []) {
        if (!u.correo) continue;
        const { subject, text, html } = construirCorreoAvisoMensual(u, appUrl);
        await enviarConResend(u.correo, subject, text, html);
        avisosEnviados += 1;
      }

      for (const u of resultado.bajas_automaticas || []) {
        if (!u.correo) continue;
        const { subject, text, html } = construirCorreoBajaAutomatica(u, appUrl);
        await enviarConResend(u.correo, subject, text, html);
        bajasNotificadas += 1;
      }
    }

    return json({
      ok: true,
      bajas_procesadas: (resultado.bajas_automaticas || []).length,
      avisos_marcados: (resultado.avisos_mensuales || []).length,
      correos_enviados: tieneResend ? avisosEnviados + bajasNotificadas : 0,
      resend_configurado: tieneResend,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error desconocido';
    console.error('vigencia-mensual:', msg);
    return json({ ok: false, error: msg }, 502);
  }
});
