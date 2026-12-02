import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { supabase } from '../../lib/supabase';

function firstOf(val) {
  return Array.isArray(val) ? val[0] : val;
}

export default function TabFavoritos({ favoritos, userId, onRefrescar }) {
  const [quitandoId, setQuitandoId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function quitarFavorito(unidadId) {
    if (!supabase) return;
    setErrorMsg('');
    setQuitandoId(unidadId);

    const { error } = await supabase
      .from('unidad_favorita')
      .delete()
      .eq('estudiante_id', userId)
      .eq('unidad_id', unidadId);

    setQuitandoId(null);
    if (error) {
      setErrorMsg('No pudimos quitar esta residencia de favoritos. Intenta de nuevo.');
      return;
    }
    onRefrescar();
  }

  if (favoritos.length === 0) {
    return (
      <Card className="entrada border border-line p-8 text-center">
        <Heart aria-hidden="true" strokeWidth={1.5} className="mx-auto size-9 text-ink-subtle" />
        <h2 className="mt-3 text-h3 text-ink">Aún no tienes residencias favoritas</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Explora el catálogo y guarda las opciones que te interesen para compararlas fácilmente
          desde aquí.
        </p>
        <div className="mt-5">
          <Button to="/catalogo" variant="primary" icon={ArrowRight} iconPosition="end">
            Explorar catálogo
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="entrada space-y-4">
      {errorMsg && (
        <p
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorMsg}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {favoritos.map((fav) => {
          const u = firstOf(fav.unidad);
          if (!u) return null;
          const inm = firstOf(u.inmueble);
          const zona = firstOf(inm?.zona);
          const fotos = [...(u.imagen || [])].sort((a, b) => a.orden - b.orden);
          const portada = fotos.find((f) => f.es_portada) || fotos[0];

          return (
            <Card
              key={fav.unidad_id}
              as="article"
              className="flex flex-col overflow-hidden border border-line transition-shadow duration-200 hover:shadow-lift"
            >
              <Link to={`/catalogo/${u.id}`} className="block bg-surface-strong">
                {portada ? (
                  <img
                    src={portada.ruta}
                    alt={u.titulo}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center text-xs text-ink-subtle">
                    Sin fotografía
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                  <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                    <MapPin aria-hidden="true" className="size-3.5 text-unimet-orange-ink" />
                    {zona?.nombre || 'Caracas'}
                  </span>
                  <span className="font-mono font-semibold text-unimet-blue">{u.codigo}</span>
                </div>

                <Link
                  to={`/catalogo/${u.id}`}
                  className="mt-2 font-semibold text-ink hover:text-unimet-blue"
                >
                  {u.titulo}
                </Link>

                <p className="mt-2 text-lg font-bold text-unimet-blue">
                  ${Number(u.precio_mensual).toFixed(0)}
                  <span className="text-xs font-normal text-ink-subtle"> / mes</span>
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                  <Link
                    to={`/catalogo/${u.id}`}
                    className="text-sm font-semibold text-unimet-blue hover:underline"
                  >
                    Ver ficha
                  </Link>
                  <button
                    type="button"
                    disabled={quitandoId === u.id}
                    onClick={() => quitarFavorito(u.id)}
                    className="inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-xs font-semibold text-ink-subtle transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Quitar
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
