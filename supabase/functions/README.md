# Edge Functions y Motor de Correos — RESIMET (DDBE · UNIMET)

Este directorio contiene las 4 Supabase Edge Functions que implementan el motor completo de correos transaccionales y notificaciones automáticas de **RESIMET** (los 10 disparadores aprobados por la DDBE, además de contacto general y seguimiento de reportes confidenciales).

## Arquitectura de funciones

| Función                                                   | Disparadores cubiertos                                                                                                                                                                                                                                                                                                                                                                                                                         | Autenticación                                                                                                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`motor-correos-resimet`](motor-correos-resimet/index.ts) | **#1** Postulación recibida (Proveedor + Admin)<br>**#2** Aprobada para inspección<br>**#3** Activa / Publicada (+ 11 cláusulas T&C)<br>**#4** Rechazada con motivo<br>**#7** Vigencia confirmada / Actualización aprobada o rechazada<br>**#8** Actualización recibida (aviso de seguridad + Admin)<br>**#9** Solicitud estudiantil (`SOL-XXX` + ficha pública **sin** datos del proveedor + Admin)<br>**Extra:** Mensaje de contacto general | JWT de admin activo (#2, #3, #4, #7b), JWT del estudiante dueño (#9), ventana de recencia + idempotencia en BD (#1, #7a, #8, contacto) o `x-webhook-secret` |
| [`enviar-correo-admin`](enviar-correo-admin/index.ts)     | **#10** Envío directo desde el modal de `/admin` (_Data Residentes_) con plantillas rápidas                                                                                                                                                                                                                                                                                                                                                    | JWT obligatorio de administrador activo (`public.administrador.activo = true`)                                                                              |
| [`vigencia-mensual`](vigencia-mensual/index.ts)           | **#5** Recordatorio Día 30 (`pendiente_confirmacion`)<br>**#6** Baja automática Día 37 (Proveedor + resumen Admin)                                                                                                                                                                                                                                                                                                                             | Secreto compartido `VIGENCIA_CRON_SECRET` (fail-closed), invocado por `.github/workflows/supabase-vigencia-mensual.yml`                                     |
| [`notificar-estudiante`](notificar-estudiante/index.ts)   | Webhook `AFTER UPDATE` sobre `consulta` y `reporte` (UC-16)                                                                                                                                                                                                                                                                                                                                                                                    | Secreto compartido `NOTIFICAR_WEBHOOK_SECRET` (fail-closed)                                                                                                 |

Todas las funciones comparten [`_shared/correo.ts`](_shared/correo.ts):

- **Dos transportes soportados automáticamente (prioridad Plan A → Plan B):**
  1. **Plan A — Resend API** (`RESEND_API_KEY` + `RESEND_FROM_EMAIL`): ideal cuando CETIC configure el DNS `SPF/DKIM/DMARC` para `resimet.unimet.edu.ve` (o un dominio propio económico).
  2. **Plan B gratuito (\$0, sin esperar a CETIC) — Puente Google Apps Script** (`GAS_RELAY_URL` + `GAS_RELAY_SECRET`): envía directamente desde la cuenta oficial `residenciasestudiantiles@unimet.edu.ve` en Google Workspace (~1.500 correos/día, firmado con SPF/DKIM oficial de `unimet.edu.ve` y copia en _Enviados_). Ver [`google-apps-script/resimet-correo-relay.gs`](google-apps-script/resimet-correo-relay.gs).
- Plantilla HTML institucional UNIMET/RESIMET con escape contra XSS y `Reply-To` hacia `residenciasestudiantiles@unimet.edu.ve`.
- Auditoría inmutable de cada intento en `public.bitacora_correo` (solo lectura/escritura para administradores vía RLS).
- **Degradación segura:** si aún no existe ningún transporte configurado, el sistema registra el intento como `omitido_sin_resend` sin romper el flujo, y `/admin` ofrece botones inmediatos `Abrir en mi correo (mailto:)` y `WhatsApp 1-clic`.

---

## Plan B gratuito (\$0 · Activación inmediata SIN esperar DNS de CETIC)

Si CETIC aún no configura los registros DNS, puedes activar **todos los 10 disparadores + el modal de envío directo** hoy mismo enviando desde la cuenta oficial de Google Workspace `residenciasestudiantiles@unimet.edu.ve`:

1. Inicia sesión en [script.google.com](https://script.google.com) con `residenciasestudiantiles@unimet.edu.ve`.
2. Crea un proyecto nuevo (ej. `RESIMET Correo Relay`) y pega completo el contenido de [`google-apps-script/resimet-correo-relay.gs`](google-apps-script/resimet-correo-relay.gs).
3. En **Configuración del proyecto → Propiedades de la secuencia de comandos**, agrega:
   - `GAS_RELAY_SECRET` = `<clave-aleatoria-de-32+-caracteres>`
4. Ejecuta una vez `verificarConfiguracionLocal` desde el editor para autorizar los permisos de `MailApp`.
5. Pulsa **Implementar → Nueva implementación → Aplicación web**:
   - **Ejecutar como:** `Yo (residenciasestudiantiles@unimet.edu.ve)`
   - **Quién tiene acceso:** `Cualquier persona` _(la seguridad se valida en cada POST mediante `GAS_RELAY_SECRET` en tiempo constante)_.
6. Copia la URL `/exec` y carga los secretos en Supabase (sin definir `RESEND_API_KEY`):

```bash
supabase secrets set \
  GAS_RELAY_URL="https://script.google.com/macros/s/REEMPLAZAR/exec" \
  GAS_RELAY_SECRET="<la-misma-clave-aleatoria>" \
  RESEND_REPLY_TO="residenciasestudiantiles@unimet.edu.ve" \
  RESIMET_ADMIN_EMAIL="residenciasestudiantiles@unimet.edu.ve" \
  APP_URL="https://resimet.vercel.app" \
  MOTOR_CORREOS_SECRET="<secreto-aleatorio-largo>" \
  NOTIFICAR_WEBHOOK_SECRET="<secreto-aleatorio-largo>" \
  VIGENCIA_CRON_SECRET="<secreto-aleatorio-largo>"
```

7. Despliega las 4 Edge Functions (ver paso 4 abajo). Cuando más adelante CETIC entregue el DNS y cargues `RESEND_API_KEY` + `RESEND_FROM_EMAIL`, el motor cambiará automáticamente a Resend sin modificar código.

---

## Plan A: Lista de activación cuando CETIC configure el DNS (Resend)

### 1. Ejecutar la migración SQL `007` en Supabase

En **Supabase Dashboard → SQL Editor**, ejecuta el archivo:

- `supabase/migrations/007_bitacora_correos_y_seguimiento.sql`

### 2. Verificar el subdominio de correo en Resend (con CETIC)

1. Crea una cuenta en [Resend](https://resend.com) y agrega el dominio o subdominio autorizado por CETIC (recomendado: `resimet.unimet.edu.ve`).
2. Entrega a CETIC los registros DNS que genere Resend (`SPF`, `DKIM` y `DMARC`).
3. Una vez verificado el dominio en Resend, genera una **API Key** con permiso de envío (`Sending access`).

### 3. Configurar secretos en Supabase

Con Supabase CLI enlazado al proyecto (`supabase link --project-ref <project-ref>`):

```bash
supabase secrets set \
  RESEND_API_KEY="re_xxxxxxxxxxxxxxxxx" \
  RESEND_FROM_EMAIL="RESIMET UNIMET <notificaciones@resimet.unimet.edu.ve>" \
  RESEND_REPLY_TO="residenciasestudiantiles@unimet.edu.ve" \
  RESIMET_ADMIN_EMAIL="residenciasestudiantiles@unimet.edu.ve" \
  APP_URL="https://resimet.unimet.edu.ve" \
  MOTOR_CORREOS_SECRET="<secreto-aleatorio-largo>" \
  NOTIFICAR_WEBHOOK_SECRET="<secreto-aleatorio-largo>" \
  VIGENCIA_CRON_SECRET="<secreto-aleatorio-largo>"
```

> **Nota:** `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente en tiempo de ejecución. Nunca subas estos valores al repositorio.

### 4. Desplegar las 4 Edge Functions

```bash
supabase functions deploy motor-correos-resimet --no-verify-jwt
supabase functions deploy enviar-correo-admin --no-verify-jwt
supabase functions deploy vigencia-mensual --no-verify-jwt
supabase functions deploy notificar-estudiante --no-verify-jwt
```

> El flag `--no-verify-jwt` evita que el gateway bloquee peticiones `OPTIONS` (CORS) o eventos públicos sin cuenta de proveedor; la autorización real se valida estrictamente dentro de cada función (JWT contra `public.administrador`, pertenencia de usuario o secreto compartido en tiempo constante).

### 5. Activar el cron diario de vigencia (GitHub Actions)

En **GitHub → Settings → Secrets and variables → Actions**, registra:

- `SUPABASE_URL`: `https://<project-ref>.supabase.co`
- `VIGENCIA_CRON_SECRET`: el mismo valor configurado en el paso 3.

El workflow `.github/workflows/supabase-vigencia-mensual.yml` se ejecutará todos los días a las 08:00 VET (12:00 UTC).

### 6. (Opcional recomendado) Custom SMTP en Supabase Auth

En **Supabase Dashboard → Authentication → SMTP Settings**, habilita **Custom SMTP** con los datos SMTP de Resend (`smtp.resend.com`, puerto `465`, usuario `resend`, contraseña `RESEND_API_KEY`, remitente `notificaciones@resimet.unimet.edu.ve`) para que los enlaces mágicos de inicio de sesión también salgan con identidad institucional y sin límite de 2 correos/hora.
