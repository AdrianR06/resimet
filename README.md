# RESIMET — Residencias Estudiantiles UNIMET

Plataforma web del programa **RESIMET** de la Gerencia de Atención Socioeconómica Estudiantil (DDBE) de la Universidad Metropolitana (`residenciasestudiantiles@unimet.edu.ve`). Conecta a estudiantes foráneos y aspirantes con proveedores de alojamiento verificados, reemplazando el flujo manual anterior (Google Sites, Google Forms, Excel y Apps Script).

## Módulos principales

- **Portal público:** Inicio, ¿Quiénes Somos?, ¿Cómo elegir mi residencia?, Catálogo con filtros y fichas protegidas (`RES-XXX`), Documentos oficiales descargables con vista previa y Contacto general.
- **Quiero ser proveedor (sin cuenta):** Aceptación obligatoria de Términos y Condiciones, postulación multipaso con múltiples unidades y compresión de fotos, autogestión de actualización/vigencia y baja con validación segura (`Cédula/RIF + Código + Correo`).
- **Área personal del estudiante (`/cuenta`):** Inicio de sesión sin contraseña (Google OAuth o enlace mágico), perfil socioeconómico único que autocompleta _Solicitar Residencia_, Favoritos, Consultas/Solicitudes, Solicitudes de búsqueda y Reportes confidenciales.
- **Panel administrativo DDBE (`/admin`):** Gestión protegida de proveedores, inspección y ciclo de vida del catálogo, atención de solicitudes estudiantiles y bandejas confidenciales.

## Stack tecnológico

- **Frontend:** React + Vite (JavaScript)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Enrutamiento:** React Router v7
- **Backend / Base de datos:** PostgreSQL en Supabase (Auth, Storage y Row Level Security)
- **Despliegue:** Vercel (producción en `main` y vistas previas automáticas por Pull Request)
- **Calidad de código:** ESLint + Prettier

## Estructura del proyecto

```text
├── public/documentos/   # PDFs descargables servidos directamente desde el sitio
├── src/
│   ├── assets/          # Logotipos y recursos estáticos
│   ├── components/      # Layout y componentes reutilizables
│   ├── lib/             # Cliente de Supabase y utilidades compartidas
│   ├── pages/           # Vistas correspondientes a cada ruta
│   ├── styles/          # Hoja global y tokens visuales (@theme de Tailwind v4)
│   ├── App.jsx          # Definición de rutas públicas y privadas
│   └── main.jsx         # Punto de entrada de React
├── .env.example         # Plantilla de variables de entorno (sin secretos)
└── vercel.json          # Reglas SPA para React Router en Vercel
```

## Cómo correr el proyecto en local

### 1. Requisitos previos

- **Node.js 20+** y **npm 10+**

### 2. Clonar e instalar dependencias

```bash
git clone https://github.com/AdrianR06/resimet.git
cd resimet
npm install
```

### 3. Configurar variables de entorno

Copia la plantilla `.env.example` a `.env` (ignorado por Git) y completa las credenciales de Supabase cuando estén disponibles:

```bash
cp .env.example .env
```

> El frontend puede levantarse y maquetarse en local incluso antes de completar `.env`: el cliente en `src/lib/supabase.js` maneja de forma segura la ausencia de credenciales.

### 4. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abre la URL que muestra Vite en consola (por defecto `http://localhost:5173`).

## Comandos disponibles

| Comando                | Descripción                                       |
| :--------------------- | :------------------------------------------------ |
| `npm run dev`          | Levanta el servidor local con recarga en caliente |
| `npm run build`        | Genera la compilación de producción en `dist/`    |
| `npm run preview`      | Sirve localmente la compilación de `dist/`        |
| `npm run lint`         | Ejecuta ESLint sobre todo el proyecto             |
| `npm run format`       | Formatea el código con Prettier                   |
| `npm run format:check` | Verifica el formato sin modificar archivos        |

## Flujo de trabajo con Git

1. Nunca hagas push directo a `main` (la rama está protegida por Ruleset).
2. Crea una rama desde `main`: `feature/<tarea>` o `fix/<problema>`.
3. Antes de subir, ejecuta `npm run lint` y `npm run build`.
4. Abre un **Pull Request** hacia `main` con el enlace a tu tarjeta de Trello y revisa la vista previa de Vercel.
5. **Privacidad:** este repositorio es público. Nunca subas archivos `.env`, hojas de cálculo reales, cédulas ni fotos personales.

## Mantenimiento automático (Auto-ping de Supabase)

El plan gratuito de Supabase pausa proyectos tras 7 días sin tráfico. Para evitarlo, el workflow [`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml) ejecuta una consulta liviana (`GET /rest/v1/zona?select=id&limit=1`) cada **3 días** a las 10:00 UTC.

### Configuración (una sola vez en GitHub)

En **Settings → Secrets and variables → Actions → New repository secret**, agrega:

- `VITE_SUPABASE_URL` — URL del proyecto de Supabase.
- `VITE_SUPABASE_ANON_KEY` — clave pública (`publishable` / `anon`) de Supabase.

### Cómo verificar que funciona

1. Abre la pestaña **Actions** del repositorio en GitHub.
2. Selecciona **Supabase Keep-Alive** en la columna izquierda.
3. Haz clic en **Run workflow → Run workflow**.
4. Confirma que el paso **Consultar tabla pública zona** termine en verde mostrando `Respuesta HTTP de Supabase: 200`.
