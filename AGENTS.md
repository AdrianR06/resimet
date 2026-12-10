# AGENTS.md — Guía técnica del repositorio RESIMET

Este documento define el contexto técnico, la arquitectura y las convenciones de ingeniería del proyecto **RESIMET** (Plataforma de Residencias Estudiantiles de la DDBE — Universidad Metropolitana) para colaboradores humanos y agentes de código.

## 1. Stack tecnológico

- **Frontend:** React 19 + Vite 6 (JavaScript `.jsx`)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`, tokens en `src/styles/index.css` dentro de `@theme`)
- **Enrutamiento:** React Router v7 (`src/App.jsx`, rewrite SPA en `vercel.json`)
- **Backend / Base de datos:** PostgreSQL en Supabase (`@supabase/supabase-js`, Auth con Google OAuth + enlace mágico por correo, Storage y Row Level Security)
- **Despliegue:** Vercel (`main` → producción; cada Pull Request genera vista previa)
- **Calidad de código:** ESLint 9 (flat config) + Prettier

## 2. Estructura de carpetas

```text
├── public/documentos/       # PDFs descargables servidos directamente desde el sitio
├── src/
│   ├── assets/              # Logotipos y recursos gráficos estáticos
│   ├── components/          # Layout global y componentes reutilizables
│   ├── lib/                 # Cliente de Supabase (defensivo si falta .env) y utilidades
│   ├── pages/               # Vistas por ruta (públicas y privadas)
│   ├── styles/              # Estilos globales y tokens @theme de Tailwind v4
│   ├── App.jsx              # Definición de rutas
│   └── main.jsx             # Punto de entrada
├── supabase/migrations/     # Migraciones SQL versionadas (esquema, triggers, RLS, seed dev)
├── .env.example             # Plantilla de variables de entorno (sin valores reales)
└── vercel.json              # Reglas de reescritura SPA
```

## 3. Rutas principales

- **Públicas:** `/`, `/quienes-somos` _(Sprint 3)_, `/recomendaciones`, `/catalogo`, `/catalogo/:id`, `/documentos`, `/formularios` (_Quiero ser proveedor_: postulación, actualización/vigencia y baja), `/contacto`, `/guia`
- **Acceso y privadas:** `/acceso`, `/cuenta` (perfil enriquecido del estudiante/aspirante, favoritos, solicitudes de residencia, búsquedas y reportes), `/admin` (personal DDBE: `Data Proveedores`, `Data Catálogo`, `Data Residentes` y bandejas)

## 4. Invariantes de arquitectura y modelo de datos

Respetar siempre estas reglas al proponer cambios de frontend o base de datos:

1. **Separación `inmueble` vs. `unidad`:** un proveedor puede ofrecer múltiples inmuebles y cada inmueble múltiples unidades arrendables (`sexo_aceptado`, `cupos_disponibles`, etc.). Los `servicios` pertenecen al `inmueble`; las `comodidades` y las `imagenes` pertenecen a la `unidad`.
2. **Proveedor con generalización disjunta y T&C obligatorios:** `proveedor` se especializa en `persona_natural` (cédula `V`/`E`) u `organizacion` (RIF `J`/`G`). Toda postulación requiere aceptar previamente los **Términos y Condiciones (11 cláusulas)** registrando `tyc_aceptado_en`. La autogestión sin contraseña (_Actualizar Residencia / Confirmar Vigencia_ y _Dar de baja_) exige siempre validación combinada (**Cédula/RIF + Código `RES-XXX` + Correo registrado**), nunca solo cédula.
3. **Nada se borra, se registra historial (ciclo de vida auditable):** el frontend nunca ejecuta `DELETE` sobre unidades ni cambia estados destructivamente; las transiciones quedan registradas en `revision`, `inspeccion`, `actualizacion_unidad` y `baja` (evolucionando en Migración `004` hacia el ciclo de 8 estados aprobado por DDBE con inspección presencial y vigencia mensual 30+7 días).
4. **Identidad en Supabase Auth y flujo híbrido de estudiantes:** `estudiante.id` y `administrador.id` referencian `auth.users.id`; el correo electrónico no se duplica en tablas propias. El estudiante completa su perfil socioeconómico una sola vez en `/cuenta` y al pulsar **"Solicitar Residencia"** desde `/catalogo/:id` se precargan sus datos automáticamente y se crea un Ticket en `Data Residentes` sin exponer jamás los datos del proveedor.
5. **Seguridad por diseño (RLS) y soportes privados solo-admin:** el catálogo público solo lee unidades activas con cupos disponibles y jamás expone datos personales del proveedor. Los documentos sensibles del proveedor (cédula y titularidad) viven en un bucket estrictamente privado (`soportes-proveedores`) accesible únicamente por `public.es_administrador()` mediante URLs firmadas cortas.
6. **Cliente Supabase defensivo:** `src/lib/supabase.js` exporta `isSupabaseConfigured` y devuelve `null` si aún no existen variables `.env`, evitando romper el desarrollo de vistas estáticas.

## 5. Convenciones de código y Git

- **Ramas:** `main` está protegida por Ruleset. Todo cambio entra mediante rama `feature/<tarea>`, `fix/<problema>` o `chore/<tarea>` y Pull Request hacia `main`.
- **Trazabilidad obligatoria (Trello):** al redactar **cada commit** (en el cuerpo/descripción) y al abrir **cada Pull Request**, incluir siempre el enlace a la tarjeta de Trello correspondiente (`https://trello.com/c/...`).
- **Verificación obligatoria antes de abrir PR:**
  - `npm run format:check` (o `npm run format`)
  - `npm run lint` (0 errores)
  - `npm run build` (compilación limpia)
- **Estilos:** usar utilidades de Tailwind CSS v4 y tokens definidos en `@theme` (`src/styles/index.css`). Diseñar _mobile-first_ y responsive.

## 6. Regla estricta de privacidad (repositorio público)

Este repositorio es **público**. Bajo ninguna circunstancia se deben subir:

- Archivos `.env` o claves reales de API / Supabase / Google OAuth.
- Hojas de cálculo reales, exportaciones de formularios, cédulas, teléfonos, correos personales o fotos reales de proveedores/estudiantes.
- Para pruebas y desarrollo usar exclusivamente datos ficticios.
