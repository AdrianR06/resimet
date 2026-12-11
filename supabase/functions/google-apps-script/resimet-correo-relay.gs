/**
 * =============================================================================
 * RESIMET — Puente gratuito de correo vía Google Apps Script (Plan B · $0)
 * =============================================================================
 * Permite que las Edge Functions de RESIMET envíen correos oficiales
 * DIRECTAMENTE desde `residenciasestudiantiles@unimet.edu.ve` (con el SPF/DKIM
 * oficial de Google Workspace UNIMET, cero spam y copia en "Enviados") SIN
 * esperar configuración DNS de CETIC ni contratar servicios pagos.
 *
 * Cuota Google Workspace Education: ~1.500 correos/día (Gmail gratis: 100/día).
 *
 * INSTALACIÓN (1 sola vez, ~3 minutos):
 * 1. Inicia sesión en https://script.google.com con la cuenta
 *    `residenciasestudiantiles@unimet.edu.ve` (autorizada por Carelis/DDBE).
 * 2. Crea un proyecto nuevo (ej. "RESIMET Correo Relay") y pega TODO este archivo.
 * 3. Ve a "Configuración del proyecto" (icono engranaje) -> "Propiedades de la
 *    secuencia de comandos" -> "Agregar propiedad":
 *      Propiedad: GAS_RELAY_SECRET
 *      Valor:     <una clave aleatoria larga de 32+ caracteres>
 *    (NUNCA escribas el secreto en el código fuente.)
 * 4. Ejecuta la función `verificarConfiguracionLocal` una vez desde el editor
 *    para conceder los permisos de envío de correo.
 * 5. Pulsa "Implementar" -> "Nueva implementación" -> tipo "Aplicación web":
 *      - Ejecutar como: "Yo (residenciasestudiantiles@unimet.edu.ve)"
 *      - Quién tiene acceso: "Cualquier persona" (la seguridad la garantiza
 *        el secreto `GAS_RELAY_SECRET` validado en cada POST).
 * 6. Copia la URL de la aplicación web (`https://script.google.com/macros/s/.../exec`)
 *    y cárgala en Supabase Secrets junto al mismo secreto:
 *      supabase secrets set \
 *        GAS_RELAY_URL="https://script.google.com/macros/s/.../exec" \
 *        GAS_RELAY_SECRET="<la-misma-clave-aleatoria>"
 * 7. Cuando CETIC configure el DNS y agregues `RESEND_API_KEY` + `RESEND_FROM_EMAIL`,
 *    el motor de RESIMET conmutará automáticamente a Resend sin cambiar código.
 * =============================================================================
 */

/* global MailApp, ContentService, PropertiesService, Logger */

function respuestaJson_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function compararSecretoSeguro_(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  if (sa.length === 0 || sa.length !== sb.length) return false;
  var diff = 0;
  for (var i = 0; i < sa.length; i += 1) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Endpoint HTTP POST invocado exclusivamente por las Edge Functions de RESIMET.
 */
function doPost(e) {
  try {
    var secretoEsperado = PropertiesService.getScriptProperties().getProperty('GAS_RELAY_SECRET');
    if (!secretoEsperado || secretoEsperado.trim().length < 16) {
      return respuestaJson_({
        ok: false,
        error: 'Falta configurar la propiedad de script GAS_RELAY_SECRET',
      });
    }

    var rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!rawBody) {
      return respuestaJson_({ ok: false, error: 'Cuerpo vacío' });
    }

    var payload = JSON.parse(rawBody);
    if (!compararSecretoSeguro_(payload.secret, secretoEsperado.trim())) {
      return respuestaJson_({ ok: false, error: 'No autorizado' });
    }

    var to = String(payload.to || '').trim();
    var subject = String(payload.subject || '').trim();
    var text = String(payload.text || '').trim();
    var html = String(payload.html || '').trim();
    var cc = String(payload.cc || '').trim();
    var replyTo = String(payload.replyTo || '').trim();
    var senderName = String(payload.senderName || 'RESIMET · UNIMET').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return respuestaJson_({ ok: false, error: 'Destinatario inválido' });
    }
    if (!subject || (!text && !html)) {
      return respuestaJson_({ ok: false, error: 'Faltan asunto o cuerpo del correo' });
    }

    var opciones = {
      to: to,
      subject: subject,
      body: text || 'Mensaje oficial de RESIMET · Universidad Metropolitana',
      name: senderName,
    };
    if (html) opciones.htmlBody = html;
    if (cc) opciones.cc = cc;
    if (replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) {
      opciones.replyTo = replyTo;
    }

    MailApp.sendEmail(opciones);

    return respuestaJson_({
      ok: true,
      cuota_restante: MailApp.getRemainingDailyQuota(),
    });
  } catch (err) {
    return respuestaJson_({
      ok: false,
      error: err && err.message ? err.message : 'Error interno en Apps Script',
    });
  }
}

/**
 * Ejecuta esta función manualmente 1 sola vez desde el editor de Apps Script
 * para autorizar los permisos de MailApp y verificar la cuota diaria disponible.
 */
function verificarConfiguracionLocal() {
  var secreto = PropertiesService.getScriptProperties().getProperty('GAS_RELAY_SECRET');
  var cuota = MailApp.getRemainingDailyQuota();
  Logger.log('GAS_RELAY_SECRET configurado: ' + Boolean(secreto && secreto.trim().length >= 16));
  Logger.log('Cuota diaria restante de MailApp: ' + cuota);
}
