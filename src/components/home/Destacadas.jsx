import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ResidenceCard from '../ui/ResidenceCard';
import { DEMO_RESIDENCIAS } from '../../data/demoResidencias';

/*
 * Fila de residencias destacadas, justo debajo del hero.
 * Por ahora usa los datos de prueba; con Supabase serán unidades aprobadas.
 * Título compacto (sin descripción) para que en una laptop se vean
 * las fotos sin hacer scroll.
 */
export default function Destacadas({ residencias = DEMO_RESIDENCIAS }) {
  return (
    <section
      aria-labelledby="destacadas-titulo"
      className="mx-auto max-w-6xl px-4 pt-block pb-section"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="destacadas-titulo" className="text-h2">
          Residencias destacadas
        </h2>
        <Link
          to="/catalogo"
          className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-unimet-blue hover:underline"
        >
          Ver todo el catálogo
          <ArrowRight
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-4 transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {residencias.map((r) => (
          <ResidenceCard key={r.id} residencia={r} />
        ))}
      </div>
    </section>
  );
}
