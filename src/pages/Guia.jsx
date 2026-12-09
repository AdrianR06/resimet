import { Link } from 'react-router-dom';
import { ArrowRight, BusFront, Clock, MapPin, Phone, Store } from 'lucide-react';

/*
 * Guía de Caracas para estudiantes que llegan de otras ciudades: PRÓXIMAMENTE.
 * El nombre y el contenido definitivos los valida la DDBE (pregunta pendiente para Carelis).
 * Mientras tanto se anuncia qué tendrá y se ofrecen las páginas que ya ayudan.
 */

const TEMAS = [
  { icono: BusFront, texto: 'Cómo llegar a la Unimet en metro y en transporte público' },
  { icono: MapPin, texto: 'Las zonas cercanas a la universidad y cómo es vivir en ellas' },
  { icono: Store, texto: 'Servicios útiles: farmacias, supermercados y centros de salud' },
  { icono: Phone, texto: 'Números de emergencia y contactos de la universidad' },
];

const enlace =
  'group inline-flex min-h-11 items-center gap-1.5 font-semibold text-unimet-blue hover:underline';

export default function Guia() {
  return (
    <div className="max-w-4xl">
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">Guía turística de Caracas</h1>
        <p className="mt-heading text-lead text-ink-muted">
          Estamos preparando con la DDBE una guía para quienes llegan de otras ciudades, para que te
          muevas por Caracas con confianza desde el primer día.
        </p>
      </header>

      <section
        aria-labelledby="guia-proximamente"
        className="mt-content rounded-card bg-surface p-6 sm:p-8"
      >
        <p
          id="guia-proximamente"
          className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-unimet-blue shadow-soft"
        >
          <Clock aria-hidden="true" strokeWidth={1.75} className="size-4" />
          Próximamente
        </p>
        <h2 className="mt-5 text-h3 text-ink">Lo que vas a encontrar</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {TEMAS.map(({ icono, texto }) => {
            const Icono = icono;
            return (
              <li key={texto} className="flex items-start gap-3 text-ink">
                <Icono
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="mt-0.5 size-5 shrink-0 text-unimet-blue"
                />
                {texto}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-8 flex flex-col gap-x-8 gap-y-1 sm:flex-row sm:items-center">
        <p className="text-ink-muted">Mientras tanto:</p>
        <Link to="/recomendaciones" className={enlace}>
          ¿Cómo elegir mi residencia?
          <ArrowRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-4 transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5"
          />
        </Link>
        <Link to="/catalogo" className={enlace}>
          Ver el catálogo
          <ArrowRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-4 transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </div>
  );
}
