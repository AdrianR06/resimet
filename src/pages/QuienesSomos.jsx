import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Building2, FileText, Scale, Search } from 'lucide-react';
import { AUTORIDADES_DDBE, DDBE_NOMBRE } from '../data/ddbe';
import { ACLARATORIA_LEGAL, DEFINICION_RESIMET } from '../data/contenidoDDBE';

/*
 * ¿Quiénes somos? / ¿Qué es RESIMET?
 * Definición oficial del programa, quién lo coordina, qué se puede hacer en el sitio
 * y la aclaratoria legal de la UNIMET (PENDIENTE DDBE: ver src/data/contenidoDDBE.js).
 * No se inventan misión, visión ni cifras.
 */

const QUE_PUEDES_HACER = [
  {
    to: '/catalogo',
    icono: Search,
    titulo: 'Buscar residencia',
    texto: 'Opciones revisadas y aprobadas por la DDBE.',
  },
  {
    to: '/recomendaciones',
    icono: BookOpen,
    titulo: 'Elegir con criterio',
    texto: 'Consejos, checklist de visita y presupuesto mensual.',
  },
  {
    to: '/documentos',
    icono: FileText,
    titulo: 'Descargar modelos',
    texto: 'Contrato, normas de convivencia y acta de entrega.',
  },
  {
    to: '/formularios',
    icono: Building2,
    titulo: 'Ofrecer alojamiento',
    texto: 'Postula tu residencia para que la DDBE la revise.',
  },
];

export default function QuienesSomos() {
  return (
    <div className="max-w-5xl">
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">¿Quiénes somos?</h1>
        <h2 className="mt-heading text-h3 text-ink">¿Qué es RESIMET?</h2>
        <p className="mt-4 text-lead text-ink-muted">{DEFINICION_RESIMET}</p>
      </header>

      <section
        aria-labelledby="coordina-titulo"
        className="mt-section grid gap-8 border-t border-line pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-12"
      >
        <div>
          <h2 id="coordina-titulo" className="text-h2 text-ink">
            Quién coordina el programa
          </h2>
          <p className="mt-heading text-ink-muted">
            RESIMET es un programa de la Gerencia de Atención Socioeconómica Estudiantil, de la{' '}
            {DDBE_NOMBRE} (DDBE) de la Universidad Metropolitana.
          </p>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {AUTORIDADES_DDBE.map(({ cargo, nombre }) => (
            <div key={cargo} className="py-3.5">
              <dt className="text-sm text-ink-subtle">{cargo}</dt>
              <dd className="mt-0.5 font-semibold text-ink">{nombre}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="hacer-titulo" className="mt-section">
        <h2 id="hacer-titulo" className="text-h2 text-ink">
          Lo que puedes hacer aquí
        </h2>
        <ul className="mt-content grid gap-3 sm:grid-cols-2">
          {QUE_PUEDES_HACER.map(({ to, icono, titulo, texto }) => {
            const Icono = icono;
            return (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex h-full items-start gap-4 rounded-card border border-line bg-white p-5 transition-[border-color,box-shadow] duration-200 hover:border-unimet-blue/40 hover:shadow-soft"
                >
                  <Icono
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="mt-0.5 size-5.5 shrink-0 text-unimet-blue"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink group-hover:text-unimet-blue">
                      {titulo}
                    </span>
                    <span className="mt-1 block text-sm text-ink-muted">{texto}</span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="mt-1 size-4 shrink-0 text-ink-subtle transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5 group-hover:text-unimet-blue"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Aclaratoria legal: bloque destacado. Texto PENDIENTE DDBE en src/data/contenidoDDBE.js */}
      <section
        aria-labelledby="aclaratoria-titulo"
        className="mt-section rounded-card bg-unimet-blue p-6 text-white sm:p-8"
      >
        <h2 id="aclaratoria-titulo" className="flex items-center gap-3 text-h3 text-white">
          <Scale aria-hidden="true" strokeWidth={1.75} className="size-6 shrink-0" />
          {ACLARATORIA_LEGAL.titulo}
        </h2>
        <p className="mt-3 max-w-prose text-white/85">{ACLARATORIA_LEGAL.texto}</p>
      </section>
    </div>
  );
}
