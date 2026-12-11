// =============================================================================
// RESIMET — Supabase Edge Function: motor-correos-resimet
// Motor centralizado de correos automáticos (Disparadores #1, #2, #3, #4, #7, #8, #9 + Contacto)
// (Los Disparadores #5 y #6 viven en `vigencia-mensual` y el #10 en `enviar-correo-admin`.)
//
// Principios de seguridad:
//   1. Nunca confía en correos ni textos enviados desde el navegador: consulta
//      siempre los datos autoritativos en PostgreSQL con SERVICE_ROLE_KEY.
//   2. Eventos administrativos (#2, #3, #4, #7b) exigen JWT válido de un
//      administrador activo (o `x-webhook-secret` = `MOTOR_CORREOS_SECRET`).
//   3. Evento de estudiante (#9) exige JWT válido del estudiante dueño de la
//      consulta (o `x-webhook-secret`).
//   4. Eventos públicos sin login (#1, #7a, #8, contacto) validan existencia en
//      BD, ventana de recencia (<= 15 min) e idempotencia en `bitacora_correo`.
//   5. En el Disparador #9 JAMÁS se incluyen datos personales ni de contacto
//      del proveedor en el correo enviado al estudiante.
//   6. Sin `RESEND_API_KEY` configurado, registra cada envío en `bitacora_correo`
//      como `omitido_sin_resend` sin romper el flujo de la aplicación.
// =============================================================================

import {
  CORREO_INSTITUCIONAL_DDBE,
  CORS_HEADERS,
  enviarCorreoResimet,
  envolverHtmlResimet,
  escapeHtml,
  jsonResponse,
  obtenerAppUrl,
  obtenerCorreoAdmin,
  obtenerCorreoAuthUsuario,
  supabaseRest,
  textoAProsaHtml,
  timingSafeEqual,
  verificarAdminDesdeRequest,
  verificarUsuarioDesdeRequest,
  yaSeEnvioRecientemente,
} from '../_shared/correo.ts';

// 11 Cláusulas oficiales de Términos y Condiciones (aprobadas por DDBE)
const CLAUSULAS_TYC: Array<{ n: string; titulo: string; texto: string }> = [
  {
    n: '1',
    titulo: 'Naturaleza del Servicio y Rol de la Universidad',
    texto:
      'RESIMET (DDBE-UNIMET) actúa exclusivamente como canal de difusión y enlace informativo entre Proveedores y Estudiantes. La UNIMET no funge como intermediario inmobiliario, fiador, aval ni parte contractual.',
  },
  {
    n: '2',
    titulo: 'Veracidad de la Información y Documentación',
    texto:
      'El Proveedor declara bajo fe de juramento que toda la información y titularidad suministradas son veraces y verificables. Cualquier falsedad faculta a RESIMET a rechazar o retirar la publicación de inmediato.',
  },
  {
    n: '3',
    titulo: 'Compromiso Obligatorio de Actualización Mensual',
    texto:
      'El Proveedor asume la obligación de validar y actualizar mensualmente la disponibilidad, tarifas y condiciones de sus residencias dentro de la plataforma.',
  },
  {
    n: '4',
    titulo: 'Protocolo de Monitoreo y Baja Automática',
    texto:
      'Al cumplirse 30 días calendario desde la publicación o última confirmación se envía recordatorio mensual con 7 días calendario de gracia; sin respuesta, la residencia pasa a baja automática. Si se arrienda, debe reportarse la baja en máximo 72 horas.',
  },
  {
    n: '5',
    titulo: 'Normas de Convivencia y Buen Trato',
    texto:
      'El Proveedor se compromete a mantener un trato respetuoso, ético y libre de discriminación, respetando las condiciones económicas y de servicios publicadas.',
  },
  {
    n: '6',
    titulo: 'Protección de Datos y Confidencialidad',
    texto:
      'Los datos personales y documento de identidad del Proveedor son estrictamente confidenciales y de uso exclusivo de administradores DDBE; recíprocamente, el Proveedor protege los datos de los Estudiantes.',
  },
  {
    n: '7',
    titulo: 'Derecho de Inspección y Admisión Discrecional',
    texto:
      'RESIMET y la DDBE pueden realizar visitas de verificación y solicitar recaudos adicionales, así como denegar o retirar inmuebles que no cumplan estándares mínimos de habitabilidad y seguridad.',
  },
  {
    n: '8',
    titulo: 'Propiedad Intelectual y Licencia de Uso de Imágenes',
    texto:
      'El Proveedor declara titularidad sobre fotos y textos cargados y otorga licencia gratuita, no exclusiva y revocable al darse de baja para exhibirlos en RESIMET.',
  },
  {
    n: '9',
    titulo: 'Exclusión de Responsabilidad e Indemnidad',
    texto:
      'La relación contractual se establece directamente entre Proveedor y Estudiante; la UNIMET queda exenta de responsabilidad civil, penal o administrativa derivada del arrendamiento.',
  },
  {
    n: '10',
    titulo: 'Modificaciones, Aceptación Electrónica y Legislación Aplicable',
    texto:
      'La aceptación electrónica tiene plena validez conforme a la Ley sobre Mensajes de Datos y Firmas Electrónicas de Venezuela y se rige por las leyes venezolanas y tribunales de Caracas.',
  },
  {
    n: '11',
    titulo: 'Prohibición de Uso de Marca y Signos Distintivos',
    texto:
      'La publicación en RESIMET no constituye certificación comercial ni aval institucional. Queda prohibido usar el nombre, siglas o logos de UNIMET/DDBE/RESIMET sin autorización escrita.',
  },
];

// ----- Helpers internos ------------------------------------------------------

function firstOf<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

function esReciente(isoDate: string | null | undefined, maxMinutos = 15): boolean {
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  const diffMs = Date.now() - ts;
  return diffMs >= -60_000 && diffMs <= maxMinutos * 60 * 1000;
}

function tieneWebhookSecretValido(req: Request): boolean {
  const secret = Deno.env.get('MOTOR_CORREOS_SECRET')?.trim();
  if (!secret) return false;
  const header = req.headers.get('x-webhook-secret') ?? '';
  const auth = req.headers.get('authorization') ?? '';
  return timingSafeEqual(header, secret) || timingSafeEqual(auth, `Bearer ${secret}`);
}

interface UnidadCompleta {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  tipo_unidad: string;
  capacidad: number;
  cupos_disponibles: number;
  bano_privado: boolean;
  sexo_aceptado: string;
  precio_mensual: number;
  meses_deposito: number;
  meses_adelantados: number;
  duracion_contrato_meses: number | null;
  disponible_desde: string | null;
  estado: string;
  creado_en: string;
  fecha_ultima_confirmacion: string | null;
  unidad_comodidad?: Array<{ comodidad?: { nombre: string } | Array<{ nombre: string }> }>;
  inmueble?: {
    tipo_inmueble: string;
    punto_referencia: string;
    responsable_reside: boolean;
    politicas_convivencia: string | null;
    problemas_servicios: string | null;
    otras_formas_pago: string | null;
    zona?: { nombre: string; municipio: string } | Array<{ nombre: string; municipio: string }>;
    inmueble_servicio?: Array<{ servicio?: { nombre: string } | Array<{ nombre: string }> }>;
    inmueble_forma_pago?: Array<{ forma_pago?: { nombre: string } | Array<{ nombre: string }> }>;
    proveedor?: {
      tipo_proveedor: string;
      tipo_documento: string;
      documento: string;
      correo: string;
      persona_natural?:
        { nombres: string; apellidos: string } | Array<{ nombres: string; apellidos: string }>;
      organizacion?:
        | { razon_social: string; persona_contacto: string | null }
        | Array<{ razon_social: string; persona_contacto: string | null }>;
    };
  };
}

const SELECT_UNIDAD_MOTOR = encodeURIComponent(
  [
    'id,codigo,titulo,descripcion,tipo_unidad,capacidad,cupos_disponibles,bano_privado,sexo_aceptado',
    'precio_mensual,meses_deposito,meses_adelantados,duracion_contrato_meses,disponible_desde,estado,creado_en,fecha_ultima_confirmacion',
    'unidad_comodidad(comodidad(nombre))',
    'inmueble(tipo_inmueble,punto_referencia,responsable_reside,politicas_convivencia,problemas_servicios,otras_formas_pago,',
    'zona(nombre,municipio),inmueble_servicio(servicio(nombre)),inmueble_forma_pago(forma_pago(nombre)),',
    'proveedor(tipo_proveedor,tipo_documento,documento,correo,persona_natural(nombres,apellidos),organizacion(razon_social,persona_contacto)))',
  ].join(',')
);

async function obtenerUnidadPorId(unidadId: string): Promise<UnidadCompleta | null> {
  const res = await supabaseRest<UnidadCompleta[]>(
    `unidad?id=eq.${encodeURIComponent(unidadId)}&select=${SELECT_UNIDAD_MOTOR}&limit=1`
  );
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) return null;
  return res.data[0];
}

async function obtenerUnidadPorCodigo(codigo: string): Promise<UnidadCompleta | null> {
  const res = await supabaseRest<UnidadCompleta[]>(
    `unidad?codigo=eq.${encodeURIComponent(codigo.trim().toUpperCase())}&select=${SELECT_UNIDAD_MOTOR}&limit=1`
  );
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) return null;
  return res.data[0];
}

function datosProveedorDeUnidad(u: UnidadCompleta): { correo: string; nombre: string } | null {
  const inm = firstOf(u.inmueble);
  const prov = firstOf(inm?.proveedor);
  if (!prov?.correo) return null;
  const pn = firstOf(prov.persona_natural);
  const org = firstOf(prov.organizacion);
  const nombre =
    prov.tipo_proveedor === 'N'
      ? `${pn?.nombres ?? ''} ${pn?.apellidos ?? ''}`.trim() || 'Proveedor'
      : org?.razon_social?.trim() || 'Proveedor';
  return { correo: prov.correo.trim().toLowerCase(), nombre };
}

function etiquetaTipoUnidad(tipo: string): string {
  const mapa: Record<string, string> = {
    habitacion_individual: 'Habitación individual',
    habitacion_compartida: 'Habitación compartida',
    anexo: 'Anexo independiente',
    apartamento: 'Apartamento completo',
    estudio: 'Estudio / monoambiente',
  };
  return mapa[tipo] || tipo.replaceAll('_', ' ');
}

function etiquetaSexo(sexo: string): string {
  const mapa: Record<string, string> = {
    indistinto: 'Indistinto',
    femenino: 'Solo femenino',
    masculino: 'Solo masculino',
  };
  return mapa[sexo] || sexo;
}

// ----- Manejadores por disparador --------------------------------------------

// Disparador #1: Postulación recibida (Proveedor + Admin)
async function manejarPostulacionRecibida(codigosRaw: string[], esWebhook: boolean) {
  const codigos = codigosRaw
    .map((c) =>
      String(c || '')
        .trim()
        .toUpperCase()
    )
    .filter((c) => /^RES-\d{3,}$/.test(c))
    .slice(0, 15);
  if (codigos.length === 0) return { ok: false, status: 400, error: 'Códigos inválidos' };

  const unidades: UnidadCompleta[] = [];
  for (const cod of codigos) {
    const u = await obtenerUnidadPorCodigo(cod);
    if (u) unidades.push(u);
  }
  if (unidades.length === 0) return { ok: false, status: 404, error: 'Unidades no encontradas' };

  const primera = unidades[0];
  if (!esWebhook && !esReciente(primera.creado_en, 15)) {
    return { ok: true, omitido: true, motivo: 'registro_fuera_de_ventana' };
  }

  const entidadId = unidades.map((u) => u.codigo).join(',');
  const yaProv = await yaSeEnvioRecientemente(
    'postulacion_recibida',
    'unidad',
    entidadId,
    'proveedor',
    60
  );
  if (yaProv) return { ok: true, omitido: true, motivo: 'idempotente' };

  const prov = datosProveedorDeUnidad(primera);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const appUrl = obtenerAppUrl();
  const zona = firstOf(firstOf(primera.inmueble)?.zona);
  const listaCodigosTexto = unidades
    .map((u) => `- ${u.codigo}: ${u.titulo} ($${Number(u.precio_mensual).toFixed(2)}/mes)`)
    .join('\n');
  const listaCodigosHtml = unidades
    .map(
      (u) =>
        `<li><strong><code>${escapeHtml(u.codigo)}</code></strong> — ${escapeHtml(u.titulo)} ($${Number(u.precio_mensual).toFixed(2)}/mes)</li>`
    )
    .join('');

  const asuntoProv = `RESIMET · Postulación recibida (${unidades.map((u) => u.codigo).join(', ')})`;
  const textoProv =
    `Hola ${prov.nombre},\n\n` +
    'Hemos recibido correctamente tu postulación de residencia en el programa RESIMET de la Universidad Metropolitana.\n\n' +
    `Unidad(es) registrada(s) en ${zona?.nombre || 'zona registrada'}:\n${listaCodigosTexto}\n\n` +
    '¿Cuáles son las próximas etapas?\n' +
    '1. Revisión documental: el equipo de la DDBE verificará tus datos, fotografías y documento de identidad.\n' +
    '2. Inspección presencial: una vez superada la revisión documental, nos comunicaremos contigo para coordinar la visita de verificación.\n' +
    '3. Publicación en catálogo: tras aprobar la inspección, tu residencia quedará activa en RESIMET y recibirás confirmación oficial.\n\n' +
    'IMPORTANTE: Guarda tu(s) código(s) RES-XXX junto con tu cédula/RIF y este correo. Los necesitarás para confirmar vigencia mensual, actualizar datos o reportar una baja en:\n' +
    `${appUrl}/formularios?tab=actualizar\n\n` +
    `Si tienes dudas, responde a este correo o escríbenos a ${CORREO_INSTITUCIONAL_DDBE}.\n`;

  const htmlProv = envolverHtmlResimet({
    pretitulo: 'Acuse de recibo · Proveedores RESIMET',
    titulo: '¡Recibimos tu postulación de residencia!',
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Hemos registrado tu postulación en <strong>RESIMET</strong> (Dirección de Desarrollo y Bienestar Estudiantil · UNIMET).</p>` +
      `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin:16px 0">` +
      `<p style="margin:0 0 8px 0;font-weight:700;color:#003087">Código(s) asignado(s) — ${escapeHtml(zona?.nombre || 'Caracas')}:</p>` +
      `<ul style="margin:0;padding-left:18px">${listaCodigosHtml}</ul>` +
      `</div>` +
      `<p style="font-weight:700;color:#003087;margin-bottom:6px">Próximas etapas del proceso:</p>` +
      `<ol style="margin:0 0 14px 0;padding-left:20px;line-height:1.7">` +
      `<li><strong>Revisión documental:</strong> el equipo DDBE validará tus recaudos y fotografías.</li>` +
      `<li><strong>Inspección presencial:</strong> te contactaremos para coordinar la visita de habitabilidad.</li>` +
      `<li><strong>Activación en catálogo:</strong> al aprobarse la visita, tu alojamiento se publicará oficialmente.</li>` +
      `</ol>` +
      `<p style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px 14px;font-size:13px">` +
      `<strong>Guarda tu código:</strong> necesitarás tu código <code>RES-XXX</code>, cédula/RIF y este correo para confirmar vigencia cada mes, actualizar datos o dar de baja la unidad.</p>`,
    textoBoton: 'Portal de autogestión de proveedores',
    urlBoton: `${appUrl}/formularios?tab=actualizar`,
  });

  const resProv = await enviarCorreoResimet({
    disparador: 'postulacion_recibida',
    entidadTipo: 'unidad',
    entidadId,
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto: asuntoProv,
    texto: textoProv,
    html: htmlProv,
    plantilla: 'disparador_1_postulacion',
  });

  // Alerta al equipo DDBE
  const asuntoAdmin = `RESIMET Admin · Nueva postulación (${unidades.map((u) => u.codigo).join(', ')})`;
  const textoAdmin =
    'Nueva postulación registrada en RESIMET.\n\n' +
    `Proveedor: ${prov.nombre}\n` +
    `Zona: ${zona?.nombre || 'Sin especificar'} (${zona?.municipio || ''})\n` +
    `Unidades:\n${listaCodigosTexto}\n\n` +
    `Revisar en el panel de administración: ${appUrl}/admin\n`;
  const htmlAdmin = envolverHtmlResimet({
    pretitulo: 'Alerta interna · DDBE',
    titulo: 'Nueva postulación de residencia pendiente',
    contenidoHtml:
      `<p>Se recibió una nueva postulación en la bandeja de <strong>Revisión documental</strong>:</p>` +
      `<p><strong>Proveedor:</strong> ${escapeHtml(prov.nombre)}<br />` +
      `<strong>Zona:</strong> ${escapeHtml(zona?.nombre || 'Sin especificar')}${zona?.municipio ? ` (${escapeHtml(zona.municipio)})` : ''}</p>` +
      `<ul>${listaCodigosHtml}</ul>`,
    textoBoton: 'Abrir panel de administración',
    urlBoton: `${appUrl}/admin`,
  });

  const resAdmin = await enviarCorreoResimet({
    disparador: 'postulacion_recibida',
    entidadTipo: 'unidad',
    entidadId,
    destinatarioTipo: 'admin',
    para: obtenerCorreoAdmin(),
    asunto: asuntoAdmin,
    texto: textoAdmin,
    html: htmlAdmin,
    plantilla: 'disparador_1_alerta_admin',
  });

  return { ok: true, resultados: { proveedor: resProv, admin: resAdmin } };
}

// Disparador #2: Aprobada para inspección presencial
async function manejarAprobadaInspeccion(unidadId: string, adminId: string | null) {
  const u = await obtenerUnidadPorId(unidadId);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  if (u.estado !== 'aprobada_inspeccion') {
    return { ok: true, omitido: true, motivo: 'estado_no_coincide' };
  }
  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const asunto = `RESIMET · Tu residencia ${u.codigo} aprobó la revisión documental (etapa de inspección)`;
  const texto =
    `Hola ${prov.nombre},\n\n` +
    `¡Buenas noticias! Tu residencia "${u.titulo}" (código ${u.codigo}) superó satisfactoriamente la etapa de revisión documental en RESIMET.\n\n` +
    'Próximo paso — Inspección presencial:\n' +
    'El equipo de la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) se comunicará contigo próximamente por teléfono o correo para coordinar la visita presencial de verificación de condiciones y cupos disponibles.\n\n' +
    `Si deseas proponer disponibilidad de horario, responde a este correo o escríbenos a ${CORREO_INSTITUCIONAL_DDBE}.\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Etapa 2 · Inspección presencial',
    titulo: `Revisión documental aprobada (${u.codigo})`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Tu residencia <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>) superó satisfactoriamente la <strong>revisión documental</strong> en RESIMET.</p>` +
      `<div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:14px 16px;margin:16px 0">` +
      `<p style="margin:0;color:#0c4a6e"><strong>Siguiente paso:</strong> un analista de la DDBE te contactará próximamente para coordinar la <strong>inspección presencial</strong> de habitabilidad, servicios y cupos disponibles.</p>` +
      `</div>` +
      `<p>Si quieres adelantarnos tu disponibilidad de horario, simplemente responde a este correo.</p>`,
  });

  const res = await enviarCorreoResimet({
    disparador: 'aprobada_inspeccion',
    entidadTipo: 'unidad',
    entidadId: u.id,
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto,
    texto,
    html,
    plantilla: 'disparador_2_inspeccion',
    enviadoPor: adminId,
  });

  return { ok: true, resultado: res };
}

// Disparador #3: Activa / Publicada en catálogo (incluye T&C aceptados + ciclo mensual)
async function manejarActivaPublicada(unidadId: string, adminId: string | null) {
  const u = await obtenerUnidadPorId(unidadId);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  if (!['aprobada', 'sin_cupos'].includes(u.estado)) {
    return { ok: true, omitido: true, motivo: 'estado_no_coincide' };
  }
  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const appUrl = obtenerAppUrl();
  const urlFicha = `${appUrl}/catalogo/${u.id}`;
  const urlGestion = `${appUrl}/formularios?tab=actualizar`;

  const clausulasTexto = CLAUSULAS_TYC.map((c) => `${c.n}. ${c.titulo}: ${c.texto}`).join('\n');
  const clausulasHtml = CLAUSULAS_TYC.map(
    (c) =>
      `<li style="margin-bottom:6px"><strong>${escapeHtml(c.n)}. ${escapeHtml(c.titulo)}:</strong> ${escapeHtml(c.texto)}</li>`
  ).join('');

  const asunto = `RESIMET · ¡Tu residencia ${u.codigo} ya está activa y publicada en el catálogo!`;
  const texto =
    `Hola ${prov.nombre},\n\n` +
    `Nos complace informarte que tu residencia "${u.titulo}" (código ${u.codigo}) fue aprobada y ya se encuentra publicada en el catálogo oficial de RESIMET (Universidad Metropolitana).\n\n` +
    `Ver tu publicación: ${urlFicha}\n` +
    `Portal de confirmación mensual / actualizaciones: ${urlGestion}\n\n` +
    'Recordatorios clave de operación:\n' +
    '- Privacidad: tus datos personales y de contacto NO aparecen públicos. La DDBE canaliza las solicitudes estudiantiles y te enlaza directamente.\n' +
    '- Vigencia mensual (30 + 7 días): cada 30 días calendario recibirás un correo recordatorio. Tendrás 7 días calendario para confirmar vigencia en 1 clic o actualizar datos; si no respondes, la publicación pasará a baja automática.\n' +
    '- Regla de 72 horas: si alquilas la unidad, repórtalo en el portal de baja dentro de las siguientes 72 horas.\n\n' +
    'Resumen de los Términos y Condiciones aceptados al postular (11 cláusulas):\n' +
    `${clausulasTexto}\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Activación oficial · Catálogo RESIMET',
    titulo: `¡Tu residencia ${u.codigo} ya está publicada!`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Tu alojamiento <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>) fue aprobado y ya está visible para estudiantes y aspirantes de la UNIMET.</p>` +
      `<div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;margin:16px 0">` +
      `<p style="margin:0 0 6px 0;font-weight:700;color:#065f46">Compromisos clave de mantenimiento:</p>` +
      `<ul style="margin:0;padding-left:18px;color:#064e3b;font-size:13px">` +
      `<li><strong>Privacidad protegida:</strong> tus datos de contacto nunca se muestran públicamente; la DDBE realiza el enlace formal.</li>` +
      `<li><strong>Ciclo mensual (30 + 7 días):</strong> al cumplirse 30 días recibirás un recordatorio y tendrás 7 días calendario para confirmar vigencia o actualizar datos en <a href="${escapeHtml(urlGestion)}" style="color:#003087">Autogestión de proveedores</a>.</li>` +
      `<li><strong>Regla de 72 horas:</strong> al concretarse el alquiler, reporta la baja o actualización de cupos en máximo 72 horas.</li>` +
      `</ul></div>` +
      `<details style="margin-top:16px;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;background:#f8fafc">` +
      `<summary style="font-weight:700;color:#003087;cursor:pointer">Términos y Condiciones aceptados (11 cláusulas)</summary>` +
      `<ol style="margin:10px 0 0 0;padding-left:18px;font-size:12px;color:#334155;line-height:1.5">${clausulasHtml}</ol>` +
      `</details>`,
    textoBoton: 'Ver publicación en el catálogo',
    urlBoton: urlFicha,
  });

  const res = await enviarCorreoResimet({
    disparador: 'activa_publicada',
    entidadTipo: 'unidad',
    entidadId: u.id,
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto,
    texto,
    html,
    plantilla: 'disparador_3_publicada',
    enviadoPor: adminId,
  });

  return { ok: true, resultado: res };
}

// Disparador #4: Rechazada (documental o tras inspección)
async function manejarRechazada(
  unidadId: string,
  motivoFallback: string | undefined,
  adminId: string | null
) {
  const u = await obtenerUnidadPorId(unidadId);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  if (u.estado !== 'rechazada') {
    return { ok: true, omitido: true, motivo: 'estado_no_coincide' };
  }
  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const revRes = await supabaseRest<Array<{ motivo: string | null }>>(
    `revision?unidad_id=eq.${encodeURIComponent(u.id)}&decision=eq.rechazada&select=motivo&order=fecha.desc&limit=1`
  );
  const motivo =
    revRes.data?.[0]?.motivo?.trim() ||
    motivoFallback?.trim() ||
    'No cumple con los requisitos vigentes de verificación del programa RESIMET.';

  const asunto = `RESIMET · Resultado de evaluación de tu postulación ${u.codigo}`;
  const texto =
    `Hola ${prov.nombre},\n\n` +
    `Luego de evaluar tu postulación "${u.titulo}" (código ${u.codigo}), te informamos que en esta oportunidad no pudo ser aprobada para su publicación en el catálogo de RESIMET.\n\n` +
    `Motivo indicado por el equipo de evaluación:\n${motivo}\n\n` +
    `Si deseas subsanar las observaciones o solicitar orientación adicional, puedes responder a este correo o escribir a ${CORREO_INSTITUCIONAL_DDBE}.\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Resultado de evaluación · RESIMET',
    titulo: `Actualización sobre tu postulación (${u.codigo})`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Tras evaluar tu postulación <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>), te informamos que en esta oportunidad no fue aprobada para su publicación en el catálogo de RESIMET.</p>` +
      `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px 16px;margin:16px 0">` +
      `<p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:#991b1b;text-transform:uppercase">Motivo registrado por la DDBE</p>` +
      `<p style="margin:0;color:#7f1d1d">${escapeHtml(motivo)}</p>` +
      `</div>` +
      `<p>Si deseas corregir estas observaciones o plantear una nueva postulación, escríbenos respondiendo a este correo.</p>`,
  });

  const res = await enviarCorreoResimet({
    disparador: 'rechazada',
    entidadTipo: 'unidad',
    entidadId: u.id,
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto,
    texto,
    html,
    plantilla: 'disparador_4_rechazada',
    enviadoPor: adminId,
  });

  return { ok: true, resultado: res };
}

// Disparador #7a: Proveedor confirma vigencia mensual
async function manejarVigenciaConfirmada(codigo: string, esWebhook: boolean) {
  const u = await obtenerUnidadPorCodigo(codigo);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  if (!esWebhook && !esReciente(u.fecha_ultima_confirmacion, 15)) {
    return { ok: true, omitido: true, motivo: 'confirmacion_fuera_de_ventana' };
  }
  const ya = await yaSeEnvioRecientemente('vigencia_confirmada', 'unidad', u.id, 'proveedor', 10);
  if (ya) return { ok: true, omitido: true, motivo: 'idempotente' };

  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const appUrl = obtenerAppUrl();
  const asunto = `RESIMET · Vigencia confirmada para tu residencia ${u.codigo}`;
  const texto =
    `Hola ${prov.nombre},\n\n` +
    `Confirmamos que tu residencia "${u.titulo}" (código ${u.codigo}) renovó su vigencia exitosamente en RESIMET.\n\n` +
    'Tu ciclo mensual de 30 días calendario ha sido reiniciado. Te enviaremos un nuevo recordatorio cuando se cumpla el próximo período.\n\n' +
    `Si necesitas modificar datos o reportar un alquiler en cualquier momento, ingresa a:\n${appUrl}/formularios?tab=actualizar\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Confirmación mensual · RESIMET',
    titulo: `¡Vigencia renovada por 30 días! (${u.codigo})`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Registramos correctamente la confirmación de vigencia de tu residencia <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>).</p>` +
      `<p>Tu ciclo mensual de <strong>30 días calendario</strong> se reinició a partir de hoy. Recuerda reportar la baja dentro de las 72 horas siguientes si arriendas la unidad.</p>`,
    textoBoton: 'Ver publicación en RESIMET',
    urlBoton: `${appUrl}/catalogo/${u.id}`,
  });

  const res = await enviarCorreoResimet({
    disparador: 'vigencia_confirmada',
    entidadTipo: 'unidad',
    entidadId: u.id,
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto,
    texto,
    html,
    plantilla: 'disparador_7_vigencia',
  });

  return { ok: true, resultado: res };
}

// Disparador #7b: Admin aprueba o rechaza actualización de datos
async function manejarActualizacionResuelta(actualizacionId: number, adminId: string | null) {
  const actRes = await supabaseRest<
    Array<{
      id: number;
      unidad_id: string;
      estado: string;
      motivo_rechazo: string | null;
    }>
  >(
    `actualizacion_unidad?id=eq.${encodeURIComponent(String(actualizacionId))}&select=id,unidad_id,estado,motivo_rechazo&limit=1`
  );
  const act = actRes.data?.[0];
  if (!act || !['aprobada', 'rechazada'].includes(act.estado)) {
    return { ok: false, status: 404, error: 'Actualización resuelta no encontrada' };
  }

  const u = await obtenerUnidadPorId(act.unidad_id);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const appUrl = obtenerAppUrl();
  const aprobada = act.estado === 'aprobada';
  const asunto = aprobada
    ? `RESIMET · Cambios aprobados y publicados para ${u.codigo}`
    : `RESIMET · Solicitud de actualización rechazada para ${u.codigo}`;

  const texto = aprobada
    ? `Hola ${prov.nombre},\n\n` +
      `Los cambios que solicitaste para tu residencia "${u.titulo}" (código ${u.codigo}) fueron aprobados por la DDBE y ya están visibles en el catálogo público.\n\n` +
      `Además, tu ciclo mensual de vigencia fue renovado por 30 días calendario.\n` +
      `Ver publicación: ${appUrl}/catalogo/${u.id}\n`
    : `Hola ${prov.nombre},\n\n` +
      `Tu solicitud de actualización de datos para la residencia "${u.titulo}" (código ${u.codigo}) no fue aprobada por el equipo DDBE.\n\n` +
      `Motivo: ${act.motivo_rechazo || 'Revisión requerida por el equipo RESIMET.'}\n\n` +
      'Tu publicación anterior se mantiene activa sin cambios. Puedes enviar una nueva actualización corregida desde el portal de proveedores.\n';

  const html = envolverHtmlResimet({
    pretitulo: aprobada ? 'Actualización aprobada' : 'Actualización rechazada',
    titulo: aprobada
      ? `Cambios publicados en ${u.codigo}`
      : `Observaciones en tu actualización (${u.codigo})`,
    contenidoHtml: aprobada
      ? `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
        `<p>El equipo de la DDBE aprobó los cambios enviados para <strong>${escapeHtml(u.titulo)}</strong> (<code>${escapeHtml(u.codigo)}</code>). La ficha ya refleja la nueva información y tu vigencia mensual quedó renovada por <strong>30 días calendario</strong>.</p>`
      : `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
        `<p>Tu solicitud de actualización para <strong>${escapeHtml(u.titulo)}</strong> (<code>${escapeHtml(u.codigo)}</code>) no fue aprobada.</p>` +
        `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 14px;margin:14px 0">` +
        `<strong style="color:#991b1b">Motivo:</strong> ${escapeHtml(act.motivo_rechazo || 'Requiere corrección.')}</div>` +
        `<p>Tu publicación anterior permanece activa. Puedes enviar una nueva solicitud corregida cuando gustes.</p>`,
    textoBoton: aprobada ? 'Ver publicación actualizada' : 'Ir a Actualizar residencia',
    urlBoton: aprobada ? `${appUrl}/catalogo/${u.id}` : `${appUrl}/formularios?tab=actualizar`,
  });

  const res = await enviarCorreoResimet({
    disparador: aprobada ? 'actualizacion_aprobada' : 'actualizacion_rechazada',
    entidadTipo: 'actualizacion_unidad',
    entidadId: String(act.id),
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto,
    texto,
    html,
    plantilla: 'disparador_7_actualizacion',
    enviadoPor: adminId,
  });

  return { ok: true, resultado: res };
}

// Disparador #8: Proveedor solicita actualización de datos (aviso de seguridad + alerta Admin)
async function manejarActualizacionRecibida(actualizacionId: number, esWebhook: boolean) {
  const actRes = await supabaseRest<
    Array<{ id: number; unidad_id: string; estado: string; creado_en: string }>
  >(
    `actualizacion_unidad?id=eq.${encodeURIComponent(String(actualizacionId))}&select=id,unidad_id,estado,creado_en&limit=1`
  );
  const act = actRes.data?.[0];
  if (!act) return { ok: false, status: 404, error: 'Actualización no encontrada' };
  if (!esWebhook && !esReciente(act.creado_en, 15)) {
    return { ok: true, omitido: true, motivo: 'registro_fuera_de_ventana' };
  }

  const ya = await yaSeEnvioRecientemente(
    'actualizacion_recibida',
    'actualizacion_unidad',
    String(act.id),
    'proveedor',
    60
  );
  if (ya) return { ok: true, omitido: true, motivo: 'idempotente' };

  const u = await obtenerUnidadPorId(act.unidad_id);
  if (!u) return { ok: false, status: 404, error: 'Unidad no encontrada' };
  const prov = datosProveedorDeUnidad(u);
  if (!prov) return { ok: false, status: 422, error: 'Proveedor sin correo' };

  const appUrl = obtenerAppUrl();
  const asuntoProv = `RESIMET · Recibimos tu solicitud de actualización para ${u.codigo}`;
  const textoProv =
    `Hola ${prov.nombre},\n\n` +
    `Recibimos una solicitud de actualización de datos para tu residencia "${u.titulo}" (código ${u.codigo}).\n\n` +
    'Tu publicación actual permanece visible en el catálogo mientras el equipo DDBE valida los cambios propuestos. Te notificaremos por este mismo correo cuando sean aprobados.\n\n' +
    `AVISO DE SEGURIDAD: Si NO realizaste esta solicitud, escríbenos de inmediato a ${CORREO_INSTITUCIONAL_DDBE} indicando el código ${u.codigo}.\n`;

  const htmlProv = envolverHtmlResimet({
    pretitulo: 'Aviso de seguridad · Actualización en revisión',
    titulo: `Solicitud de actualización recibida (${u.codigo})`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(prov.nombre)}</strong>,</p>` +
      `<p>Hemos recibido una solicitud de actualización para tu residencia <strong>${escapeHtml(u.titulo)}</strong> (código <code>${escapeHtml(u.codigo)}</code>).</p>` +
      `<p>Mientras el equipo de la DDBE valida los cambios, tu publicación anterior sigue visible en el catálogo.</p>` +
      `<p style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px 14px;font-size:13px">` +
      `<strong>Aviso de seguridad:</strong> si no reconoces esta solicitud, responde a este correo o escribe inmediatamente a <a href="mailto:${CORREO_INSTITUCIONAL_DDBE}">${CORREO_INSTITUCIONAL_DDBE}</a>.</p>`,
  });

  const resProv = await enviarCorreoResimet({
    disparador: 'actualizacion_recibida',
    entidadTipo: 'actualizacion_unidad',
    entidadId: String(act.id),
    destinatarioTipo: 'proveedor',
    para: prov.correo,
    asunto: asuntoProv,
    texto: textoProv,
    html: htmlProv,
    plantilla: 'disparador_8_seguridad_proveedor',
  });

  const asuntoAdmin = `RESIMET Admin · Actualización pendiente de revisar (${u.codigo})`;
  const textoAdmin =
    `El proveedor ${prov.nombre} envió una solicitud de actualización para la unidad ${u.codigo} (${u.titulo}).\n\n` +
    `Revísala en el panel de administración (pestaña Revisión e inspección): ${appUrl}/admin\n`;
  const htmlAdmin = envolverHtmlResimet({
    pretitulo: 'Alerta interna · DDBE',
    titulo: `Actualización de datos pendiente (${u.codigo})`,
    contenidoHtml:
      `<p>El proveedor <strong>${escapeHtml(prov.nombre)}</strong> envió cambios propuestos para la residencia <strong>${escapeHtml(u.titulo)}</strong> (<code>${escapeHtml(u.codigo)}</code>).</p>` +
      `<p>Revisa la comparativa <em>Actual vs. Propuesto</em> en el panel de administración.</p>`,
    textoBoton: 'Revisar cambios en /admin',
    urlBoton: `${appUrl}/admin`,
  });

  const resAdmin = await enviarCorreoResimet({
    disparador: 'actualizacion_recibida',
    entidadTipo: 'actualizacion_unidad',
    entidadId: String(act.id),
    destinatarioTipo: 'admin',
    para: obtenerCorreoAdmin(),
    asunto: asuntoAdmin,
    texto: textoAdmin,
    html: htmlAdmin,
    plantilla: 'disparador_8_alerta_admin',
  });

  return { ok: true, resultados: { proveedor: resProv, admin: resAdmin } };
}

// Disparador #9: Solicitud de residencia o consulta del estudiante (Ticket # + ficha pública SIN datos del proveedor + alerta Admin)
async function manejarSolicitudRecibida(
  consultaId: number,
  usuarioAuthId: string | null,
  esWebhook: boolean
) {
  const resCons = await supabaseRest<
    Array<{
      id: number;
      ticket_codigo: string;
      estudiante_id: string;
      unidad_id: string | null;
      asunto: string;
      mensaje: string;
      creado_en: string;
      estudiante?:
        | { nombres: string; apellidos: string; carnet: string | null; rol: string }
        | Array<{ nombres: string; apellidos: string; carnet: string | null; rol: string }>;
    }>
  >(
    `consulta?id=eq.${encodeURIComponent(String(consultaId))}&select=id,ticket_codigo,estudiante_id,unidad_id,asunto,mensaje,creado_en,estudiante(nombres,apellidos,carnet,rol)&limit=1`
  );

  const cons = resCons.data?.[0];
  if (!cons) return { ok: false, status: 404, error: 'Solicitud no encontrada' };

  // Validar propiedad del estudiante autenticado
  if (!esWebhook && (!usuarioAuthId || usuarioAuthId !== cons.estudiante_id)) {
    return { ok: false, status: 403, error: 'No autorizado para esta solicitud' };
  }

  const ya = await yaSeEnvioRecientemente(
    'solicitud_recibida',
    'consulta',
    String(cons.id),
    'estudiante',
    60
  );
  if (ya) return { ok: true, omitido: true, motivo: 'idempotente' };

  const correoEstudiante = await obtenerCorreoAuthUsuario(cons.estudiante_id);
  if (!correoEstudiante) {
    return { ok: false, status: 422, error: 'No se pudo resolver el correo del estudiante' };
  }

  const est = firstOf(cons.estudiante);
  const nombreEst = est ? `${est.nombres} ${est.apellidos}`.trim() : 'Estudiante';
  const appUrl = obtenerAppUrl();
  const ticket = cons.ticket_codigo || `SOL-${cons.id}`;

  // Construir ficha PÚBLICA de la unidad (ESTRICTO: jamás incluir datos del proveedor)
  let fichaTexto = '';
  let fichaHtml = '';
  let codigoUnidad = '';
  if (cons.unidad_id) {
    const u = await obtenerUnidadPorId(cons.unidad_id);
    if (u) {
      codigoUnidad = u.codigo;
      const inm = firstOf(u.inmueble);
      const zona = firstOf(inm?.zona);
      const servicios = (inm?.inmueble_servicio || [])
        .map((x) => firstOf(x.servicio)?.nombre)
        .filter(Boolean) as string[];
      const comodidades = (u.unidad_comodidad || [])
        .map((x) => firstOf(x.comodidad)?.nombre)
        .filter(Boolean) as string[];
      const pagos = (inm?.inmueble_forma_pago || [])
        .map((x) => firstOf(x.forma_pago)?.nombre)
        .filter(Boolean) as string[];

      fichaTexto =
        `\nResumen de la residencia seleccionada (información pública):\n` +
        `- Código: ${u.codigo}\n` +
        `- Título: ${u.titulo}\n` +
        `- Zona: ${zona?.nombre || 'Caracas'}${zona?.municipio ? ` (${zona.municipio})` : ''}\n` +
        `- Tipo: ${etiquetaTipoUnidad(u.tipo_unidad)} · ${u.bano_privado ? 'Baño privado' : 'Baño compartido'} · Sexo: ${etiquetaSexo(u.sexo_aceptado)}\n` +
        `- Canon mensual: $${Number(u.precio_mensual).toFixed(2)} USD/mes (Depósito: ${u.meses_deposito}m · Adelanto: ${u.meses_adelantados}m)\n` +
        `- Cupos disponibles: ${u.cupos_disponibles} de ${u.capacidad}\n` +
        (servicios.length ? `- Servicios: ${servicios.join(', ')}\n` : '') +
        (comodidades.length ? `- Comodidades: ${comodidades.join(', ')}\n` : '') +
        (pagos.length ? `- Formas de pago: ${pagos.join(', ')}\n` : '') +
        (inm?.punto_referencia ? `- Punto de referencia: ${inm.punto_referencia}\n` : '');

      fichaHtml =
        `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin:16px 0">` +
        `<p style="margin:0 0 8px 0;font-weight:700;color:#003087">Resumen de tu residencia seleccionada (${escapeHtml(u.codigo)})</p>` +
        `<p style="margin:0 0 4px 0"><strong>${escapeHtml(u.titulo)}</strong></p>` +
        `<p style="margin:0 0 6px 0;font-size:13px;color:#475569">${escapeHtml(zona?.nombre || 'Caracas')}${zona?.municipio ? ` (${escapeHtml(zona.municipio)})` : ''} · ${escapeHtml(etiquetaTipoUnidad(u.tipo_unidad))} · ${u.bano_privado ? 'Baño privado' : 'Baño compartido'} · ${escapeHtml(etiquetaSexo(u.sexo_aceptado))}</p>` +
        `<p style="margin:0 0 6px 0;font-size:13px"><strong>Canon:</strong> $${Number(u.precio_mensual).toFixed(2)} USD/mes · <strong>Depósito:</strong> ${u.meses_deposito} mes(es) · <strong>Adelanto:</strong> ${u.meses_adelantados} mes(es) · <strong>Cupos:</strong> ${u.cupos_disponibles}</p>` +
        (servicios.length
          ? `<p style="margin:0 0 4px 0;font-size:12px;color:#475569"><strong>Servicios:</strong> ${escapeHtml(servicios.join(', '))}</p>`
          : '') +
        (comodidades.length
          ? `<p style="margin:0 0 4px 0;font-size:12px;color:#475569"><strong>Comodidades:</strong> ${escapeHtml(comodidades.join(', '))}</p>`
          : '') +
        (pagos.length
          ? `<p style="margin:0;font-size:12px;color:#475569"><strong>Formas de pago:</strong> ${escapeHtml(pagos.join(', '))}</p>`
          : '') +
        `</div>`;
    }
  }

  const asuntoEst = `RESIMET · Recibimos tu solicitud [${ticket}]${codigoUnidad ? ` · ${codigoUnidad}` : ''}`;
  const textoEst =
    `Hola ${nombreEst},\n\n` +
    `Hemos recibido tu solicitud en RESIMET bajo el número de ticket ${ticket}.\n\n` +
    `Asunto: ${cons.asunto}\n` +
    `Tu mensaje: ${cons.mensaje}\n` +
    `${fichaTexto}\n` +
    '¿Qué sucede ahora?\n' +
    'Un analista de la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) revisará tu perfil y se pondrá en contacto contigo por este mismo correo para brindarte orientación y, de corresponder, enviarte los datos de contacto del proveedor.\n\n' +
    `Puedes hacer seguimiento en cualquier momento en tu cuenta: ${appUrl}/cuenta?tab=consultas\n`;

  const htmlEst = envolverHtmlResimet({
    pretitulo: `Acuse de solicitud · Ticket ${ticket}`,
    titulo: `Recibimos tu solicitud (${ticket})`,
    contenidoHtml:
      `<p>Hola <strong>${escapeHtml(nombreEst)}</strong>,</p>` +
      `<p>Tu solicitud quedó registrada en el programa <strong>RESIMET</strong> bajo el código de seguimiento <strong><code>${escapeHtml(ticket)}</code></strong>.</p>` +
      fichaHtml +
      `<p><strong>Tu mensaje enviado:</strong></p>` +
      `<blockquote style="margin:6px 0 14px 0;padding:10px 14px;border-left:3px solid #003087;background:#f8fafc;color:#334155">${escapeHtml(cons.mensaje)}</blockquote>` +
      `<p>El equipo de la DDBE validará tu solicitud y te enviará los datos de enlace con el proveedor en un próximo correo. Por seguridad, los datos personales del proveedor solo se entregan tras esta verificación.</p>`,
    textoBoton: 'Ver mis solicitudes en Mi cuenta',
    urlBoton: `${appUrl}/cuenta?tab=consultas`,
  });

  const resEst = await enviarCorreoResimet({
    disparador: 'solicitud_recibida',
    entidadTipo: 'consulta',
    entidadId: String(cons.id),
    destinatarioTipo: 'estudiante',
    para: correoEstudiante,
    asunto: asuntoEst,
    texto: textoEst,
    html: htmlEst,
    plantilla: 'disparador_9_acuse_estudiante',
  });

  // Alerta al Admin DDBE
  const asuntoAdmin = `RESIMET Admin · Nueva solicitud [${ticket}] ${codigoUnidad || ''}`.trim();
  const textoAdmin =
    `Nueva solicitud / consulta estudiantil recibida en RESIMET.\n\n` +
    `Ticket: ${ticket}\n` +
    `Estudiante: ${nombreEst}${est?.carnet ? ` (Carnet ${est.carnet})` : ''}\n` +
    `Asunto: ${cons.asunto}\n` +
    `Mensaje: ${cons.mensaje}\n\n` +
    `Atender desde el panel de administración: ${appUrl}/admin\n`;
  const htmlAdmin = envolverHtmlResimet({
    pretitulo: `Alerta interna · Ticket ${ticket}`,
    titulo: `Nueva solicitud estudiantil (${ticket})`,
    contenidoHtml:
      `<p><strong>Estudiante:</strong> ${escapeHtml(nombreEst)}${est?.carnet ? ` · Carnet ${escapeHtml(est.carnet)}` : ''}<br />` +
      `<strong>Asunto:</strong> ${escapeHtml(cons.asunto)}</p>` +
      `<blockquote style="margin:10px 0;padding:10px 14px;border-left:3px solid #f58220;background:#fff7ed;color:#1e293b">${escapeHtml(cons.mensaje)}</blockquote>` +
      `<p>Abre la bandeja de <strong>Solicitudes de residencia</strong> en <code>/admin</code> para enviar los datos de enlace al estudiante con 1 clic.</p>`,
    textoBoton: 'Gestionar solicitud en /admin',
    urlBoton: `${appUrl}/admin`,
  });

  const resAdmin = await enviarCorreoResimet({
    disparador: 'solicitud_recibida',
    entidadTipo: 'consulta',
    entidadId: String(cons.id),
    destinatarioTipo: 'admin',
    para: obtenerCorreoAdmin(),
    asunto: asuntoAdmin,
    texto: textoAdmin,
    html: htmlAdmin,
    plantilla: 'disparador_9_alerta_admin',
  });

  return { ok: true, resultados: { estudiante: resEst, admin: resAdmin } };
}

// Extra: Mensaje de contacto general desde /contacto
async function manejarContactoRecibido(mensajeId: number, esWebhook: boolean) {
  const res = await supabaseRest<
    Array<{
      id: number;
      nombre: string;
      correo: string;
      tipo_remitente: string;
      asunto: string;
      mensaje: string;
      creado_en: string;
    }>
  >(
    `mensaje_contacto?id=eq.${encodeURIComponent(String(mensajeId))}&select=id,nombre,correo,tipo_remitente,asunto,mensaje,creado_en&limit=1`
  );
  const m = res.data?.[0];
  if (!m) return { ok: false, status: 404, error: 'Mensaje de contacto no encontrado' };
  if (!esWebhook && !esReciente(m.creado_en, 15)) {
    return { ok: true, omitido: true, motivo: 'registro_fuera_de_ventana' };
  }

  const ya = await yaSeEnvioRecientemente(
    'contacto_recibido',
    'mensaje_contacto',
    String(m.id),
    'admin',
    60
  );
  if (ya) return { ok: true, omitido: true, motivo: 'idempotente' };

  const appUrl = obtenerAppUrl();
  const asunto = `RESIMET Contacto · [${m.tipo_remitente}] ${m.asunto}`;
  const texto =
    'Nuevo mensaje recibido desde el formulario de Contacto de RESIMET:\n\n' +
    `Nombre: ${m.nombre}\n` +
    `Perfil: ${m.tipo_remitente}\n` +
    `Correo: ${m.correo}\n` +
    `Asunto: ${m.asunto}\n\n` +
    `Mensaje:\n${m.mensaje}\n\n` +
    `Puedes responder directamente a este correo o gestionarlo en ${appUrl}/admin.\n`;

  const html = envolverHtmlResimet({
    pretitulo: 'Formulario de Contacto · RESIMET',
    titulo: m.asunto,
    contenidoHtml:
      `<p><strong>Remitente:</strong> ${escapeHtml(m.nombre)} (${escapeHtml(m.tipo_remitente)})<br />` +
      `<strong>Correo:</strong> <a href="mailto:${escapeHtml(m.correo)}">${escapeHtml(m.correo)}</a></p>` +
      `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin:14px 0">` +
      textoAProsaHtml(m.mensaje) +
      `</div>`,
    textoBoton: 'Ver en panel /admin',
    urlBoton: `${appUrl}/admin`,
  });

  const env = await enviarCorreoResimet({
    disparador: 'contacto_recibido',
    entidadTipo: 'mensaje_contacto',
    entidadId: String(m.id),
    destinatarioTipo: 'admin',
    para: obtenerCorreoAdmin(),
    replyTo: m.correo,
    asunto,
    texto,
    html,
    plantilla: 'contacto_general_admin',
  });

  return { ok: true, resultado: env };
}

// ----- Normalización de payloads (Directo desde app o Database Webhook) ------

interface PayloadNormalizado {
  evento: string;
  codigos?: string[];
  unidad_id?: string;
  codigo?: string;
  actualizacion_id?: number;
  consulta_id?: number;
  mensaje_id?: number;
  motivo?: string;
}

function normalizarPayload(raw: Record<string, unknown>): PayloadNormalizado | null {
  // 1) Formato directo: { evento, ... }
  if (typeof raw.evento === 'string') {
    return {
      evento: raw.evento,
      codigos: Array.isArray(raw.codigos) ? raw.codigos.map(String) : undefined,
      unidad_id: typeof raw.unidad_id === 'string' ? raw.unidad_id : undefined,
      codigo: typeof raw.codigo === 'string' ? raw.codigo : undefined,
      actualizacion_id: raw.actualizacion_id != null ? Number(raw.actualizacion_id) : undefined,
      consulta_id: raw.consulta_id != null ? Number(raw.consulta_id) : undefined,
      mensaje_id: raw.mensaje_id != null ? Number(raw.mensaje_id) : undefined,
      motivo: typeof raw.motivo === 'string' ? raw.motivo : undefined,
    };
  }

  // 2) Formato Supabase Database Webhook: { type, table, record, old_record }
  const type = typeof raw.type === 'string' ? raw.type : '';
  const table = typeof raw.table === 'string' ? raw.table : '';
  const rec = (raw.record ?? {}) as Record<string, unknown>;
  const old = (raw.old_record ?? {}) as Record<string, unknown>;

  if (table === 'consulta' && type === 'INSERT' && rec.id != null) {
    return { evento: 'solicitud_recibida', consulta_id: Number(rec.id) };
  }
  if (table === 'mensaje_contacto' && type === 'INSERT' && rec.id != null) {
    return { evento: 'contacto_recibido', mensaje_id: Number(rec.id) };
  }
  if (table === 'actualizacion_unidad' && type === 'INSERT' && rec.id != null) {
    return { evento: 'actualizacion_recibida', actualizacion_id: Number(rec.id) };
  }
  if (
    table === 'actualizacion_unidad' &&
    type === 'UPDATE' &&
    rec.id != null &&
    rec.estado !== old.estado &&
    (rec.estado === 'aprobada' || rec.estado === 'rechazada')
  ) {
    return { evento: 'actualizacion_resuelta', actualizacion_id: Number(rec.id) };
  }
  if (table === 'unidad' && type === 'UPDATE' && rec.id && rec.estado !== old.estado) {
    if (rec.estado === 'aprobada_inspeccion') {
      return { evento: 'aprobada_inspeccion', unidad_id: String(rec.id) };
    }
    if (rec.estado === 'aprobada' && old.estado !== 'actualizacion_en_revision') {
      return { evento: 'activa_publicada', unidad_id: String(rec.id) };
    }
    if (rec.estado === 'rechazada') {
      return { evento: 'rechazada', unidad_id: String(rec.id) };
    }
  }

  return null;
}

// ----- Servidor HTTP ---------------------------------------------------------

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
  }

  const p = normalizarPayload(body);
  if (!p) {
    return jsonResponse({ ok: true, omitido: true, motivo: 'evento_no_reconocido' });
  }

  const esWebhook = tieneWebhookSecretValido(req);

  try {
    switch (p.evento) {
      case 'postulacion_recibida': {
        const res = await manejarPostulacionRecibida(p.codigos || [], esWebhook);
        return jsonResponse(res, res.status ?? 200);
      }

      case 'aprobada_inspeccion':
      case 'activa_publicada':
      case 'rechazada':
      case 'actualizacion_resuelta': {
        const admin = esWebhook ? null : await verificarAdminDesdeRequest(req);
        if (!esWebhook && !admin) {
          return jsonResponse({ ok: false, error: 'Requiere sesión de administrador activa' }, 403);
        }

        if (p.evento === 'aprobada_inspeccion' && p.unidad_id) {
          const res = await manejarAprobadaInspeccion(p.unidad_id, admin?.id ?? null);
          return jsonResponse(res, res.status ?? 200);
        }
        if (p.evento === 'activa_publicada' && p.unidad_id) {
          const res = await manejarActivaPublicada(p.unidad_id, admin?.id ?? null);
          return jsonResponse(res, res.status ?? 200);
        }
        if (p.evento === 'rechazada' && p.unidad_id) {
          const res = await manejarRechazada(p.unidad_id, p.motivo, admin?.id ?? null);
          return jsonResponse(res, res.status ?? 200);
        }
        if (p.evento === 'actualizacion_resuelta' && p.actualizacion_id) {
          const res = await manejarActualizacionResuelta(p.actualizacion_id, admin?.id ?? null);
          return jsonResponse(res, res.status ?? 200);
        }
        return jsonResponse({ ok: false, error: 'Faltan parámetros del evento' }, 400);
      }

      case 'vigencia_confirmada': {
        if (!p.codigo) return jsonResponse({ ok: false, error: 'Falta código de unidad' }, 400);
        const res = await manejarVigenciaConfirmada(p.codigo, esWebhook);
        return jsonResponse(res, res.status ?? 200);
      }

      case 'actualizacion_recibida': {
        if (!p.actualizacion_id) {
          return jsonResponse({ ok: false, error: 'Falta actualizacion_id' }, 400);
        }
        const res = await manejarActualizacionRecibida(p.actualizacion_id, esWebhook);
        return jsonResponse(res, res.status ?? 200);
      }

      case 'solicitud_recibida': {
        if (!p.consulta_id) return jsonResponse({ ok: false, error: 'Falta consulta_id' }, 400);
        const usuario = esWebhook ? null : await verificarUsuarioDesdeRequest(req);
        const res = await manejarSolicitudRecibida(p.consulta_id, usuario?.id ?? null, esWebhook);
        return jsonResponse(res, res.status ?? 200);
      }

      case 'contacto_recibido': {
        if (!p.mensaje_id) return jsonResponse({ ok: false, error: 'Falta mensaje_id' }, 400);
        const res = await manejarContactoRecibido(p.mensaje_id, esWebhook);
        return jsonResponse(res, res.status ?? 200);
      }

      default:
        return jsonResponse({ ok: true, omitido: true, motivo: 'evento_no_soportado' });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error interno en motor de correos';
    console.error('motor-correos-resimet:', msg);
    return jsonResponse({ ok: false, error: msg }, 502);
  }
});
