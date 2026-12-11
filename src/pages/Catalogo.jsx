import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, RotateCcw, SearchX } from 'lucide-react';
import Button from '../components/ui/Button';
import ResidenceCard from '../components/ui/ResidenceCard';
import { OPCIONES_BANO, PRECIOS_MAXIMOS, SEXO_ACEPTADO, TIPOS_UNIDAD } from '../data/opciones';
import { listarUnidades, ORDENES } from '../lib/catalogo';
import { isSupabaseConfigured } from '../lib/supabase';
import { useZonas } from '../lib/useZonas';

/*
 * Catálogo público: cuadrícula de unidades APROBADAS con filtros.
 *
 * Los filtros viven en la URL (?zona=la-urbina&tipo=anexo&precioMax=300&sexo=femenino):
 * así funcionan los enlaces del buscador del inicio y se pueden compartir.
 * Un valor desconocido en la URL se ignora en lugar de dejar la página vacía.
 */

const SELECT =
  'block min-h-11 w-full cursor-pointer appearance-none truncate rounded-control border border-line ' +
  'bg-white py-2 pr-9 pl-3.5 text-[0.9375rem] text-ink transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function Filtro({ id, label, value, onChange, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <select id={id} value={value} onChange={onChange} className={SELECT}>
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-subtle"
        />
      </div>
    </div>
  );
}

function TarjetaCargando() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="aspect-4/3 rounded-card bg-surface-strong" />
      <div className="mt-4 h-5 w-28 rounded-full bg-surface-strong" />
      <div className="mt-3 h-6 w-4/5 rounded bg-surface-strong" />
      <div className="mt-2 h-4 w-1/2 rounded bg-surface-strong" />
      <div className="mt-5 h-7 w-24 rounded bg-surface-strong" />
    </div>
  );
}

function Mensaje({ titulo, children, accion }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-card bg-surface px-6 py-12 text-center">
      <SearchX aria-hidden="true" strokeWidth={1.5} className="size-10 text-unimet-blue/70" />
      <h2 className="mt-4 text-h3 text-ink">{titulo}</h2>
      <p className="mt-2 text-ink-muted">{children}</p>
      {accion && <div className="mt-6">{accion}</div>}
    </div>
  );
}

const valido = (lista, valor) => (lista.some((o) => o.valor === valor) ? valor : '');

export default function Catalogo() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { zonas, listas: zonasListas } = useZonas();

  // Filtros activos (solo valores válidos).
  const zona = zonasListas
    ? valido(zonas, searchParams.get('zona'))
    : searchParams.get('zona') || '';
  const tipo = valido(TIPOS_UNIDAD, searchParams.get('tipo'));
  const bano = valido(OPCIONES_BANO, searchParams.get('bano'));
  const sexo = valido(SEXO_ACEPTADO, searchParams.get('sexo'));
  const precioCrudo = Number(searchParams.get('precioMax'));
  const precioMax = Number.isFinite(precioCrudo) && precioCrudo > 0 ? String(precioCrudo) : '';
  const zonaId = zonas.find((z) => z.valor === zona)?.id ?? null;
  const hayFiltros = Boolean(zona || tipo || bano || sexo || precioMax);
  const orden = valido(ORDENES, searchParams.get('orden')) || 'recientes';

  // Si la URL trae un precio que no está en la lista (p. ej. 350), se agrega como opción.
  const precios = useMemo(() => {
    const lista = [...PRECIOS_MAXIMOS];
    if (precioMax && !lista.includes(Number(precioMax))) lista.push(Number(precioMax));
    return lista.sort((a, b) => a - b);
  }, [precioMax]);

  const [estado, setEstado] = useState({ cargando: isSupabaseConfigured, error: null, items: [] });
  const [intento, setIntento] = useState(0);

  // Con filtro de zona hay que esperar a conocer su id para no mostrar resultados sin filtrar.
  const esperandoZona = Boolean(zona) && !zonasListas;

  useEffect(() => {
    if (!isSupabaseConfigured || esperandoZona) return undefined;
    let activo = true;
    setEstado((e) => ({ ...e, cargando: true, error: null }));

    listarUnidades({
      zonaId,
      tipo: tipo || undefined,
      bano: bano || undefined,
      sexo: sexo || undefined,
      precioMax: precioMax ? Number(precioMax) : undefined,
      orden,
    })
      .then((items) => activo && setEstado({ cargando: false, error: null, items }))
      .catch((error) => activo && setEstado({ cargando: false, error, items: [] }));

    return () => {
      activo = false;
    };
  }, [zonaId, tipo, bano, sexo, precioMax, orden, esperandoZona, intento]);

  function cambiar(clave) {
    return (event) => {
      const siguiente = new URLSearchParams(searchParams);
      const valor = event.target.value;
      // 'recientes' es el orden por defecto: no hace falta en la URL.
      if (valor && !(clave === 'orden' && valor === 'recientes')) siguiente.set(clave, valor);
      else siguiente.delete(clave);
      setSearchParams(siguiente, { replace: true });
    };
  }

  // Quitar filtros conserva el orden elegido.
  const limpiar = () => setSearchParams(orden === 'recientes' ? {} : { orden }, { replace: true });
  const { cargando, error, items } = estado;

  let contenido;
  if (!isSupabaseConfigured) {
    contenido = (
      <Mensaje titulo="El catálogo no está disponible por ahora">
        Estamos terminando de conectar la plataforma. Escríbenos y te ayudamos a encontrar
        residencia.
      </Mensaje>
    );
  } else if (cargando || esperandoZona) {
    contenido = (
      <div
        role="status"
        aria-label="Cargando residencias"
        className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <TarjetaCargando key={i} />
        ))}
      </div>
    );
  } else if (error) {
    contenido = (
      <Mensaje
        titulo="No pudimos cargar las residencias"
        accion={
          <Button variant="outline" icon={RotateCcw} onClick={() => setIntento((n) => n + 1)}>
            Intentar de nuevo
          </Button>
        }
      >
        Revisa tu conexión a internet e inténtalo otra vez.
      </Mensaje>
    );
  } else if (items.length === 0) {
    contenido = hayFiltros ? (
      <Mensaje
        titulo="No hay residencias con esos filtros"
        accion={
          <Button variant="outline" icon={RotateCcw} onClick={limpiar}>
            Quitar filtros
          </Button>
        }
      >
        Prueba con otra zona, otro tipo de unidad o un precio máximo más alto.
      </Mensaje>
    ) : (
      <Mensaje
        titulo="Todavía no hay residencias publicadas"
        accion={
          <Button variant="outline" to="/contacto">
            Escríbenos
          </Button>
        }
      >
        La DDBE revisa nuevas ofertas. Vuelve pronto o escríbenos y te ayudamos a buscar.
      </Mensaje>
    );
  } else {
    contenido = (
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r, i) => (
          <ResidenceCard key={r.id} residencia={r} headingLevel="h2" priority={i < 3} />
        ))}
      </div>
    );
  }

  return (
    <div>
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">
          Residencias <span className="visto-bueno">verificadas</span>
        </h1>
        <p className="mt-heading text-lead text-ink-muted">
          La DDBE revisó y aprobó cada residencia de este catálogo.
        </p>
      </header>

      <form
        role="search"
        aria-label="Filtrar residencias"
        onSubmit={(e) => e.preventDefault()}
        className="mt-6 grid grid-cols-2 gap-3 rounded-card bg-surface p-4 sm:p-5 lg:grid-cols-5 lg:gap-4"
      >
        <Filtro id="filtro-zona" label="Zona" value={zona} onChange={cambiar('zona')}>
          <option value="">Todas las zonas</option>
          {zonas.map((z) => (
            <option key={z.valor} value={z.valor}>
              {z.etiqueta}
            </option>
          ))}
        </Filtro>

        <Filtro id="filtro-tipo" label="Tipo de unidad" value={tipo} onChange={cambiar('tipo')}>
          <option value="">Todos los tipos</option>
          {TIPOS_UNIDAD.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </Filtro>

        <Filtro id="filtro-bano" label="Baño" value={bano} onChange={cambiar('bano')}>
          <option value="">Cualquiera</option>
          {OPCIONES_BANO.map((b) => (
            <option key={b.valor} value={b.valor}>
              {b.etiqueta}
            </option>
          ))}
        </Filtro>

        <Filtro
          id="filtro-precio"
          label="Precio máximo"
          value={precioMax}
          onChange={cambiar('precioMax')}
        >
          <option value="">Sin límite</option>
          {precios.map((p) => (
            <option key={p} value={p}>
              Hasta ${p} al mes
            </option>
          ))}
        </Filtro>

        <Filtro id="filtro-sexo" label="Acepta a" value={sexo} onChange={cambiar('sexo')}>
          <option value="">Cualquiera</option>
          {SEXO_ACEPTADO.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.etiqueta}
            </option>
          ))}
        </Filtro>
      </form>

      <div className="mt-4 mb-6 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p aria-live="polite" className="text-[0.9375rem] text-ink-muted">
          {isSupabaseConfigured &&
            !cargando &&
            !esperandoZona &&
            !error &&
            (items.length === 1 ? '1 residencia' : `${items.length} residencias`)}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {hayFiltros && (
            <button
              type="button"
              onClick={limpiar}
              className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold text-unimet-blue hover:underline"
            >
              <RotateCcw aria-hidden="true" strokeWidth={1.75} className="size-4" />
              Quitar filtros
            </button>
          )}
          <div className="flex items-center gap-2">
            <label htmlFor="orden" className="text-[0.9375rem] text-ink-muted">
              Ordenar por
            </label>
            <div className="relative">
              <select
                id="orden"
                value={orden}
                onChange={cambiar('orden')}
                className="min-h-11 cursor-pointer appearance-none rounded-control bg-transparent py-2 pr-7 pl-2 text-[0.9375rem] font-semibold text-ink hover:bg-surface"
              >
                {ORDENES.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.etiqueta}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 right-1.5 size-4 -translate-y-1/2 text-ink-subtle"
              />
            </div>
          </div>
        </div>
      </div>

      {contenido}
    </div>
  );
}
