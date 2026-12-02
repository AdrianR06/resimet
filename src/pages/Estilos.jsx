import { ArrowRight, Download, Heart, MessageCircle, Search } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Logo from '../components/ui/Logo';
import Photo from '../components/ui/Photo';
import ResidenceCard from '../components/ui/ResidenceCard';
import SectionTitle from '../components/ui/SectionTitle';
import { DEMO_RESIDENCIAS, unsplash } from '../data/demoResidencias';

/*
 * /estilos — guía visual SOLO PARA DESARROLLO.
 * Muestra los tokens del tema y los componentes base para revisarlos.
 * La ruta solo existe con `npm run dev`; no se incluye en el build de producción.
 */

const COLORES = [
  {
    grupo: 'Marca',
    items: [
      { token: 'unimet-blue', hex: '#003087', uso: 'Header, footer, títulos y enlaces' },
      {
        token: 'unimet-orange',
        hex: '#FD8204',
        uso: 'Solo la acción principal (≤10 % de la pantalla)',
      },
      { token: 'unimet-orange-hover', hex: '#F27D00', uso: 'Hover del naranja' },
      { token: 'unimet-orange-ink', hex: '#A85500', uso: 'Texto naranja pequeño (contraste AA)' },
    ],
  },
  {
    grupo: 'Tonos derivados (se recalculan si cambia la marca)',
    items: [
      { token: 'unimet-blue-50', uso: 'Hover suave, fondos informativos' },
      { token: 'unimet-blue-100', uso: 'Fondos de aviso' },
      { token: 'unimet-blue-200', uso: 'Bordes azules suaves' },
      { token: 'unimet-blue-dark', uso: 'Hover del botón azul' },
      { token: 'unimet-orange-50', uso: 'Detalle muy sutil' },
      { token: 'unimet-orange-100', uso: 'Selección de texto' },
    ],
  },
  {
    grupo: 'Neutros',
    items: [
      { token: 'ink', hex: '#1F2937', uso: 'Texto principal' },
      { token: 'ink-muted', hex: '#4B5563', uso: 'Texto secundario' },
      { token: 'ink-subtle', hex: '#6B7280', uso: 'Notas y metadatos' },
      { token: 'surface', hex: '#FAF8F5', uso: 'Secciones alternas' },
      { token: 'surface-strong', hex: '#F2EEE8', uso: 'Etiquetas, foto cargando' },
      { token: 'line', hex: '#E8E4DE', uso: 'Bordes y separadores' },
    ],
  },
];

const TIPOGRAFIA = [
  { clase: 'text-display', muestra: 'Encuentra tu residencia', nota: '40→68 px · bold · −0.035em' },
  { clase: 'text-h1', muestra: 'Catálogo de residencias', nota: '32→48 px · bold · −0.03em' },
  { clase: 'text-h2', muestra: '¿Cómo elegir mi residencia?', nota: '26→36 px · bold · −0.025em' },
  { clase: 'text-h3', muestra: 'Zona y ubicación', nota: '20 px · semibold' },
  {
    clase: 'text-lead',
    muestra: 'Hospedaje verificado y cercano a la Universidad Metropolitana.',
    nota: '18 px · interlineado 1.6',
  },
  {
    clase: 'text-body',
    muestra:
      'Las Residencias Estudiantiles de la Universidad Metropolitana (RESIMET) se constituyen en un servicio de alojamiento que se ofrece a la población estudiantil que proviene de lugares alejados a su centro de estudio.',
    nota: '16 px · interlineado 1.6',
  },
];

function Bloque({ titulo, descripcion, tono = 'white', children }) {
  return (
    <section
      className={`rounded-card px-5 py-panel sm:px-10 ${tono === 'surface' ? 'bg-surface' : 'bg-white'}`}
    >
      <div className="mb-content max-w-prose">
        <h2 className="text-h2">{titulo}</h2>
        {descripcion && <p className="mt-heading text-ink-muted">{descripcion}</p>}
      </div>
      {children}
    </section>
  );
}

function Muestra({ token, hex, uso }) {
  return (
    <li className="flex items-center gap-4">
      <span
        className="size-14 shrink-0 rounded-control ring-1 ring-black/5"
        style={{ backgroundColor: `var(--color-${token})` }}
      />
      <span className="min-w-0">
        <span className="block font-mono text-sm font-medium text-ink">{token}</span>
        <span className="block text-sm text-ink-subtle">
          {hex ? `${hex} · ` : 'derivado · '}
          {uso}
        </span>
      </span>
    </li>
  );
}

export default function Estilos() {
  const destacada = DEMO_RESIDENCIAS[0];

  return (
    <div className="space-y-stack">
      <header className="max-w-prose py-6 lg:py-2">
        <p className="mb-3 text-label font-semibold text-unimet-orange-ink uppercase">
          Solo en desarrollo
        </p>
        <h1 className="text-display">Tema visual</h1>
        <p className="mt-5 text-lead text-ink-muted lg:mt-heading">
          Colores, tipografía y componentes base de RESIMET. Esta página no existe en producción.
        </p>
      </header>

      {/* ── Tarjeta de residencia ─────────────────────────────── */}
      <Bloque
        titulo="Tarjeta de residencia"
        descripcion="La foto manda. Datos y fotos de ejemplo (inventados)."
        tono="surface"
      >
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_RESIDENCIAS.map((r, i) => (
            <ResidenceCard key={r.id} residencia={r} priority={i === 0} />
          ))}
        </div>
      </Bloque>

      {/* ── Colores ───────────────────────────────────────────── */}
      <Bloque
        titulo="Colores"
        descripcion="Los valores de marca se escriben una sola vez, en @theme de src/styles/index.css."
      >
        <div className="grid gap-12 lg:grid-cols-3">
          {COLORES.map(({ grupo, items }) => (
            <div key={grupo}>
              <h3 className="mb-5 text-base font-semibold text-ink">{grupo}</h3>
              <ul className="space-y-4">
                {items.map((c) => (
                  <Muestra key={c.token} {...c} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Bloque>

      {/* ── Tipografía ────────────────────────────────────────── */}
      <Bloque
        titulo="Tipografía"
        descripcion="Solo Inter. La elegancia viene del contraste de tamaños."
        tono="surface"
      >
        <dl className="divide-y divide-line">
          {TIPOGRAFIA.map(({ clase, muestra, nota }) => (
            <div key={clase} className="grid gap-2 py-6 md:grid-cols-[12rem_1fr] md:gap-8">
              <dt className="text-sm">
                <span className="block font-mono font-medium text-ink">{clase}</span>
                <span className="text-ink-subtle">{nota}</span>
              </dt>
              <dd
                className={`${clase} max-w-prose ${clase.startsWith('text-h') || clase === 'text-display' ? 'text-unimet-blue' : 'text-ink'}`}
              >
                {muestra}
              </dd>
            </div>
          ))}
        </dl>
      </Bloque>

      {/* ── Botones ───────────────────────────────────────────── */}
      <Bloque
        titulo="Botones"
        descripcion="Mínimo 44 px de alto. El naranja se reserva para una sola acción principal por pantalla."
      >
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-4">
            <Button to="/catalogo" icon={Search}>
              Encuentra tu residencia
            </Button>
            <Button variant="secondary" icon={MessageCircle}>
              Consultar sobre esta residencia
            </Button>
            <Button variant="outline" icon={Heart}>
              Guardar en favoritos
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button size="lg" icon={ArrowRight} iconPosition="end">
              Grande
            </Button>
            <Button variant="secondary" size="lg">
              Contáctanos
            </Button>
            <Button variant="outline" href="#" icon={Download}>
              Descargar PDF
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button disabled>Deshabilitado</Button>
            <Button variant="secondary" disabled>
              Deshabilitado
            </Button>
            <Button variant="outline" disabled>
              Deshabilitado
            </Button>
          </div>
          <div className="max-w-sm">
            <Button fullWidth icon={Search}>
              Ancho completo (móvil)
            </Button>
          </div>
        </div>
      </Bloque>

      {/* ── Títulos de sección ────────────────────────────────── */}
      <Bloque titulo="Título de sección" tono="surface">
        <div className="grid gap-14 lg:grid-cols-2">
          <SectionTitle
            eyebrow="Catálogo"
            title="Residencias destacadas"
            description="Habitaciones verificadas por la DDBE, cerca de la universidad."
          />
          <SectionTitle
            eyebrow="Guía"
            title="¿Cómo elegir mi residencia?"
            description="Seis consejos para decidir con calma."
            align="center"
          />
        </div>
      </Bloque>

      {/* ── Tarjeta base, fotos y formas ──────────────────────── */}
      <Bloque titulo="Tarjeta base, fotos y formas">
        <div className="grid gap-10 lg:grid-cols-3">
          <Card className="p-6">
            <h3 className="text-h3">Tarjeta base</h3>
            <p className="mt-2 text-ink-muted">
              Fondo blanco, borde de 16 px y sombra muy suave. Para contacto, documentos o consejos.
            </p>
          </Card>
          <div>
            <Photo
              {...unsplash('1484154218962-a197022b5858', { ratio: 3 / 2 })}
              alt="Cocina blanca con nevera de acero y barra"
              ratio="3/2"
            />
            <p className="mt-3 text-sm text-ink-subtle">Foto 3:2 · carga diferida</p>
          </div>
          <div>
            <Photo alt="" />
            <p className="mt-3 text-sm text-ink-subtle">Así se ve una foto mientras carga</p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap gap-8">
          {[
            ['rounded-control', '12 px · botones y campos'],
            ['rounded-card', '16 px · tarjetas y fotos'],
          ].map(([clase, nota]) => (
            <div key={clase} className="flex items-center gap-4">
              <span
                className={`size-16 border-[1.5px] border-unimet-blue/30 bg-unimet-blue-50 ${clase}`}
              />
              <span className="text-sm">
                <span className="block font-mono font-medium">{clase}</span>
                <span className="text-ink-subtle">{nota}</span>
              </span>
            </div>
          ))}
          {[
            ['shadow-soft', 'reposo'],
            ['shadow-lift', 'hover'],
          ].map(([clase, nota]) => (
            <div key={clase} className="flex items-center gap-4">
              <span className={`size-16 rounded-card bg-white ${clase}`} />
              <span className="text-sm">
                <span className="block font-mono font-medium">{clase}</span>
                <span className="text-ink-subtle">{nota}</span>
              </span>
            </div>
          ))}
        </div>
      </Bloque>

      {/* ── Logos ─────────────────────────────────────────────── */}
      <Bloque
        titulo="Logos"
        descripcion="Provisionales de texto. Copia los PNG en src/assets/ (ver Logo.jsx) y aparecen solos."
        tono="surface"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex min-h-32 items-center justify-between gap-6 rounded-card bg-unimet-blue px-8">
            <Logo />
            <Logo brand="unimet" />
          </div>
          <div className="flex min-h-32 items-center justify-between gap-6 rounded-card bg-white px-8 shadow-soft">
            <Logo tone="light" />
            <Logo brand="unimet" tone="light" />
          </div>
        </div>
      </Bloque>

      <p className="pb-4 text-sm text-ink-subtle">
        Ejemplo destacado: {destacada.codigo} · datos inventados · foto de Unsplash.
      </p>
    </div>
  );
}
