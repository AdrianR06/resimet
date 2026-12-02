import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ResidenceCard from '../ui/ResidenceCard';
import { DEMO_RESIDENCIAS } from '../../data/demoResidencias';
import { listarUnidades } from '../../lib/catalogo';
import { isSupabaseConfigured } from '../../lib/supabase';

/*
 * Fila de residencias destacadas, justo debajo del hero.
 * Muestra las 4 unidades aprobadas más recientes de Supabase. Si Supabase no está
 * configurado usa los datos de prueba; si falla o no hay unidades, la sección no se muestra.
 * Título compacto (sin descripción) para que en una laptop se vean
 * las fotos sin hacer scroll.
 */
const CANTIDAD = 4;

export default function Destacadas() {
  const [residencias, setResidencias] = useState(isSupabaseConfigured ? null : DEMO_RESIDENCIAS);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let activo = true;
    listarUnidades({ limite: CANTIDAD })
      .then((items) => activo && setResidencias(items))
      .catch(() => activo && setResidencias([]));
    return () => {
      activo = false;
    };
  }, []);

  if (residencias?.length === 0) return null;

  return (
    <section
      aria-labelledby="destacadas-titulo"
      className="mx-auto max-w-6xl px-4 pt-4 pb-section lg:pt-2"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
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
        {residencias
          ? residencias.map((r) => <ResidenceCard key={r.id} residencia={r} />)
          : Array.from({ length: CANTIDAD }, (_, i) => (
              <div key={i} aria-hidden="true" className="animate-pulse">
                <div className="aspect-4/3 rounded-card bg-surface-strong" />
                <div className="mt-4 h-5 w-28 rounded-full bg-surface-strong" />
                <div className="mt-3 h-6 w-4/5 rounded bg-surface-strong" />
              </div>
            ))}
      </div>
    </section>
  );
}
