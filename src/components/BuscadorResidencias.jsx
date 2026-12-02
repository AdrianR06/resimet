import { useNavigate } from 'react-router-dom';
import { ChevronDown, Search } from 'lucide-react';
import Button from './ui/Button';
import { PRECIOS_MAXIMOS, TIPOS_UNIDAD } from '../data/opciones';
import { useZonas } from '../lib/useZonas';

/*
 * Buscador de residencias (zona, tipo de unidad y precio máximo).
 *
 * Al enviarlo lleva a /catalogo con los filtros en la URL, por ejemplo:
 *   /catalogo?zona=la-urbina&tipo=anexo&precioMax=300
 * Los campos que quedan en "Cualquiera" no se agregan a la URL.
 * El catálogo lee esos mismos parámetros para filtrar. Las zonas salen de la tabla `zona`.
 *
 * Escritorio: una sola fila. Móvil: los campos se apilan en vertical.
 */

function Campo({ id, label, children }) {
  return (
    <div className="relative min-w-0 rounded-control px-4 py-2.5 transition-colors hover:bg-surface focus-within:bg-surface">
      <label htmlFor={id} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      {children}
      <ChevronDown
        aria-hidden="true"
        strokeWidth={1.5}
        className="pointer-events-none absolute right-4 bottom-3 size-4 text-ink-subtle"
      />
    </div>
  );
}

// El select ocupa todo el campo para que se pueda tocar en cualquier parte.
const SELECT =
  'block w-full appearance-none truncate bg-transparent pr-6 text-[0.9375rem] text-ink-muted ' +
  'focus-visible:outline-none cursor-pointer';

export default function BuscadorResidencias() {
  const navigate = useNavigate();
  const { zonas } = useZonas();

  function handleSubmit(event) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [clave, valor] of datos) {
      if (valor) params.set(clave, valor);
    }
    const query = params.toString();
    navigate(query ? `/catalogo?${query}` : '/catalogo');
  }

  return (
    <form
      role="search"
      aria-label="Buscar residencias"
      onSubmit={handleSubmit}
      className="grid gap-1 rounded-card bg-white p-2 text-left shadow-lift divide-y divide-line md:grid-cols-[1fr_1fr_1fr_auto] md:items-center md:divide-x md:divide-y-0"
    >
      <Campo id="buscar-zona" label="Zona">
        <select id="buscar-zona" name="zona" defaultValue="" className={SELECT}>
          <option value="">Cualquier zona</option>
          {zonas.map((z) => (
            <option key={z.valor} value={z.valor}>
              {z.etiqueta}
            </option>
          ))}
        </select>
      </Campo>

      <Campo id="buscar-tipo" label="Tipo de unidad">
        <select id="buscar-tipo" name="tipo" defaultValue="" className={SELECT}>
          <option value="">Cualquier tipo</option>
          {TIPOS_UNIDAD.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>
      </Campo>

      <Campo id="buscar-precio" label="Precio máximo">
        <select id="buscar-precio" name="precioMax" defaultValue="" className={SELECT}>
          <option value="">Sin límite</option>
          {PRECIOS_MAXIMOS.map((p) => (
            <option key={p} value={p}>
              Hasta ${p} al mes
            </option>
          ))}
        </select>
      </Campo>

      <div className="pt-1 md:border-none md:pt-0 md:pl-1">
        <Button type="submit" size="lg" icon={Search} fullWidth>
          Encuentra tu residencia
        </Button>
      </div>
    </form>
  );
}
