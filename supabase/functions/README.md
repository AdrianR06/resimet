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

- Plantilla HTML institucional UNIMET/RESIMET con escape contra XSS.
- `Reply-To` institucional hacia `residenciasestudiantiles@unimet.edu.ve`.
- Auditoría inmutable de cada intento en `public.bitacora_correo` (solo lectura/escritura para administradores vía RLS).
- **Degradación segura:** si `RESEND_API_KEY` o `RESEND_FROM_EMAIL` aún no están configurados, el sistema registra el intento como `omitido_sin_resend` sin romper el flujo de la aplicación, y el modal de `/admin` ofrece el botón alternativo `Abrir en mi correo (mailto:)`.

---

## Lista de activación cuando CETIC configure el DNS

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
