// =============================================================================
// RESIMET — Supabase Edge Function: vigencia-mensual (Disparadores #5 y #6)
// Ciclo mensual automatizado de vigencia (Día 30 -> aviso; +7 días -> baja automática)
//
// Qué hace:
//   1) Invoca la RPC `public.procesar_vigencia_mensual()` con SERVICE_ROLE_KEY.
//   2) Disparador #5 (Día 30): envía correo al proveedor con enlace a
//      `/formularios?tab=actualizar` para Confirmar vigencia o Actualizar datos
//      dentro de los próximos 7 días calendario.
//   3) Disparador #6 (Día 37): envía notificación de baja automática al
//      proveedor Y una alerta resumida al correo administrativo de la DDBE
//      (`RESIMET_ADMIN_EMAIL`).
//   4) Registra todos los envíos (o `omitido_sin_resend`) en `public.bitacora_correo`.
//
// SECRETOS (configurar con `supabase secrets set`):
//   RESEND_API_KEY            -> API key de Resend
//   RESEND_FROM_EMAIL         -> p. ej. "RESIMET <notificaciones@resimet.unimet.edu.ve>"
//   RESEND_REPLY_TO           -> opcional (default: residenciasestudiantiles@unimet.edu.ve)
//   RESIMET_ADMIN_EMAIL       -> opcional (default: residenciasestudiantiles@unimet.edu.ve)
//   VIGENCIA_CRON_SECRET      -> secreto compartido para autenticar el cron diario (fail-closed)
//   SUPABASE_URL              -> inyectado automáticamente por Supabase
//   SUPABASE_SERVICE_ROLE_KEY -> inyectado automáticamente por Supabase
//   APP_URL                   -> opcional (default: https://resimet.vercel.app)
// =============================================================================

import {
  CORREO_INSTITUCIONAL_DDBE,
  enviarCorreoResimet,
  envolverHtmlResimet,
  escapeHtml,
  jsonResponse,
  obtenerAppUrl,
  obtenerCorreoAdmin,
  timingSafeEqual,
} from '../_shared/correo.ts';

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
    'IMPORTANTE: Si no confirmas en un plazo de 7 días calendario, la residencia pasará a baja automática del catálogo.\n\n' +
    `Equipo RESIMET · ${CORREO_INSTITUCIONAL_DDBE}\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Recordatorio mensual · Día 30',
    titulo: `Confirma la vigencia de ${u.codigo} (7 días de plazo)`,
    contenidoHtml:
      `<p>Hola,</p>` +
      `<p>Ha transcurrido un mes desde la última confirmación de tu residencia <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>) en <strong>RESIMET</strong>.</p>` +
      `<p>Para mantenerla activa en el catálogo de la Universidad Metropolitana, ingresa con tu código de residencia, cédula/RIF y correo registrado (sin iniciar sesión):</p>` +
      `<ul style="margin:0 0 14px 0;padding-left:18px">` +
      `<li><strong>Confirmar vigencia en 1 clic</strong> si las condiciones siguen iguales.</li>` +
      `<li><strong>Actualizar datos</strong> si cambiaste el canon, servicios o disponibilidad.</li>` +
      `</ul>` +
      `<p style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px 14px;font-size:13px">` +
      `<strong>Importante:</strong> dispones de <strong>7 días calendario</strong> a partir de este correo. Sin respuesta, la publicación saldrá de baja automáticamente.</p>`,
    textoBoton: 'Confirmar vigencia o actualizar datos',
    urlBoton: enlace,
  });

  return { subject, text, html };
}

function construirCorreoBajaAutomatica(u: UnidadAviso, appUrl: string) {
  const enlace = `${appUrl}/formularios?tab=actualizar`;
  const subject = `RESIMET · Tu residencia ${u.codigo} fue retirada por vencimiento de vigencia`;
  const text =
    'Hola,\n\n' +
    `Tras cumplirse los 7 días calendario posteriores al recordatorio mensual sin recibir confirmación, tu residencia "${u.titulo}" (código ${u.codigo}) fue retirada automáticamente del catálogo público de RESIMET.\n\n` +
    `Si tu alojamiento sigue disponible, puedes reactivarlo en ${enlace} o escribiendo a ${CORREO_INSTITUCIONAL_DDBE}.\n\n` +
    'Equipo RESIMET · Universidad Metropolitana\n';

  const html = envolverHtmlResimet({
    pretitulo: 'Suspensión automática · Día 37',
    titulo: `Residencia ${u.codigo} retirada del catálogo`,
    contenidoHtml:
      `<p>Hola,</p>` +
      `<p>Tras cumplirse los <strong>7 días calendario</strong> posteriores al aviso mensual sin recibir confirmación, tu residencia <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>) pasó a estado <strong>Suspendida / Inactiva</strong> y dejó de mostrarse en el catálogo público.</p>` +
      `<p>Si aún está disponible y deseas reactivarla, puedes confirmar vigencia desde el portal de proveedores o responder a este correo.</p>`,
    textoBoton: 'Reactivar residencia en RESIMET',
    urlBoton: enlace,
  });

  return { subject, text, html };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);

  const cronSecret = Deno.env.get('VIGENCIA_CRON_SECRET')?.trim();
  if (!cronSecret) {
    console.error('vigencia-mensual: falta secret VIGENCIA_CRON_SECRET');
    return jsonResponse({ ok: false, error: 'Cron de vigencia no configurado' }, 500);
  }

  const auth = req.headers.get('authorization') ?? '';
  const headerSecret = req.headers.get('x-cron-secret') ?? '';
  const autorizado =
    timingSafeEqual(auth, `Bearer ${cronSecret}`) || timingSafeEqual(headerSecret, cronSecret);
  if (!autorizado) return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ ok: false, error: 'Faltan variables internas de Supabase' }, 500);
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
    const avisos = resultado.avisos_mensuales || [];
    const bajas = resultado.bajas_automaticas || [];

    let enviados = 0;
    let omitidosSinResend = 0;
    let errores = 0;

    // Disparador #5: Día 30 -> Recordatorio al proveedor
    for (const u of avisos) {
      if (!u.correo) continue;
      const { subject, text, html } = construirCorreoAvisoMensual(u, appUrl);
      const r = await enviarCorreoResimet({
        disparador: 'vigencia_aviso_dia30',
        entidadTipo: 'unidad',
        entidadId: u.codigo,
        destinatarioTipo: 'proveedor',
        para: u.correo,
        asunto: subject,
        texto: text,
        html,
        plantilla: 'disparador_5_dia30',
      });
      if (r.enviado) enviados += 1;
      else if (r.estado === 'omitido_sin_resend') omitidosSinResend += 1;
      else errores += 1;
    }

    // Disparador #6: Día 37 -> Baja automática al proveedor
    for (const u of bajas) {
      if (!u.correo) continue;
      const { subject, text, html } = construirCorreoBajaAutomatica(u, appUrl);
      const r = await enviarCorreoResimet({
        disparador: 'vigencia_baja_dia37',
        entidadTipo: 'unidad',
        entidadId: u.codigo,
        destinatarioTipo: 'proveedor',
        para: u.correo,
        asunto: subject,
        texto: text,
        html,
        plantilla: 'disparador_6_dia37_proveedor',
      });
      if (r.enviado) enviados += 1;
      else if (r.estado === 'omitido_sin_resend') omitidosSinResend += 1;
      else errores += 1;
    }

    // Disparador #6 (copia DDBE): Resumen de bajas automáticas al equipo administrativo
    if (bajas.length > 0) {
      const listaTxt = bajas.map((u) => `- ${u.codigo}: ${u.titulo}`).join('\n');
      const listaHtml = bajas
        .map((u) => `<li><code>${escapeHtml(u.codigo)}</code> — ${escapeHtml(u.titulo)}</li>`)
        .join('');
      const asuntoAdmin = `RESIMET Admin · ${bajas.length} residencia(s) dadas de baja por vencimiento de vigencia`;
      const textoAdmin =
        `El proceso automático de vigencia mensual retiró ${bajas.length} residencia(s) tras cumplirse 7 días sin confirmación:\n\n` +
        `${listaTxt}\n\n` +
        `Puedes revisar el historial en ${appUrl}/admin.\n`;
      const htmlAdmin = envolverHtmlResimet({
        pretitulo: 'Resumen automático · Día 37',
        titulo: `${bajas.length} residencia(s) suspendidas por vencimiento`,
        contenidoHtml:
          `<p>Las siguientes unidades cumplieron los 7 días de gracia sin confirmación y pasaron automáticamente a estado <strong>Suspendida / Inactiva</strong>:</p>` +
          `<ul>${listaHtml}</ul>`,
        textoBoton: 'Abrir Data Catálogo en /admin',
        urlBoton: `${appUrl}/admin`,
      });
      const rAdmin = await enviarCorreoResimet({
        disparador: 'vigencia_baja_dia37',
        entidadTipo: 'lote_vigencia',
        entidadId: new Date().toISOString().slice(0, 10),
        destinatarioTipo: 'admin',
        para: obtenerCorreoAdmin(),
        asunto: asuntoAdmin,
        texto: textoAdmin,
        html: htmlAdmin,
        plantilla: 'disparador_6_dia37_admin',
      });
      if (rAdmin.enviado) enviados += 1;
      else if (rAdmin.estado === 'omitido_sin_resend') omitidosSinResend += 1;
      else errores += 1;
    }

    return jsonResponse({
      ok: true,
      bajas_procesadas: bajas.length,
      avisos_marcados: avisos.length,
      correos_enviados: enviados,
      omitidos_sin_resend: omitidosSinResend,
      errores_envio: errores,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error desconocido';
    console.error('vigencia-mensual:', msg);
    return jsonResponse({ ok: false, error: msg }, 502);
  }
});
