import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  Check,
  Home,
  Info,
  MapPin,
  RotateCcw,
  SearchX,
  ShieldCheck,
  Users,
} from 'lucide-react';
import AccionesResidencia from '../components/catalogo/AccionesResidencia';
import MapaUnimet from '../components/MapaUnimet';
import Button from '../components/ui/Button';
import Photo from '../components/ui/Photo';
import { etiquetaSexo } from '../data/opciones';
import { obtenerUnidad } from '../lib/catalogo';
import { isSupabaseConfigured } from '../lib/supabase';

/*
 * Ficha pública de una unidad aprobada.
 * Nunca muestra datos del proveedor ni la dirección exacta: el mapa es de la ZONA.
 */

const formatoPrecio = (monto) => `$${new Intl.NumberFormat('es-VE').format(monto)}`;
const meses = (n) => (n === 1 ? '1 mes' : `${n} meses`);

function formatoFecha(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-VE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(a, m - 1, d));
}

function formatoFechaTimestamp(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('es-VE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function VolverAlCatalogo() {
  const navigate = useNavigate();
  const location = useLocation();
  // Si se llegó desde el catálogo, volver atrás conserva los filtros.
  const vieneDeLaApp = location.key !== 'default';
  const clases =
    'inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-unimet-blue hover:underline';
  const contenido = (
    <>
      <ArrowLeft aria-hidden="true" strokeWidth={1.75} className="size-4" />
      Volver al catálogo
    </>
  );
  return vieneDeLaApp ? (
    <button type="button" onClick={() => navigate(-1)} className={clases}>
      {contenido}
    </button>
  ) : (
    <Link to="/catalogo" className={clases}>
      {contenido}
    </Link>
  );
}

function Galeria({ fotos, titulo }) {
  const [actual, setActual] = useState(0);
  const foto = fotos[actual];

  if (fotos.length === 0) {
    return <Photo ratio="3/2" alt={`${titulo} (sin fotos)`} />;
  }

  return (
    <div>
      <Photo
        key={foto.src}
        ratio="3/2"
        imgClassName="foto-fundido"
        src={foto.src}
        srcSet={foto.srcSet}
        sizes="(min-width: 1024px) 46rem, 100vw"
        alt={foto.alt}
        priority
      />
      {fotos.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Fotos de la residencia">
          {fotos.map((f, i) => (
            <li key={f.src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActual(i)}
                aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                aria-current={i === actual}
                className={`block w-20 overflow-hidden rounded-control ring-offset-2 transition-opacity sm:w-24 ${
                  i === actual ? 'ring-2 ring-unimet-blue' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Photo src={f.src} alt="" ratio="4/3" rounded={false} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Seccion({ titulo, children }) {
  return (
    <section className="border-t border-line pt-8">
      <h2 className="text-h3 text-ink">{titulo}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ListaConCheck({ items, vacio }) {
  if (!items.length) return <p className="text-ink-muted">{vacio}</p>;
  return (
    <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-ink">
          <Check
            aria-hidden="true"
            strokeWidth={2}
            className="mt-1 size-4 shrink-0 text-unimet-blue"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Estado({ titulo, children, accion }) {
  return (
    <div className="mx-auto mt-8 flex max-w-md flex-col items-center rounded-card bg-surface px-6 py-12 text-center">
      <SearchX aria-hidden="true" strokeWidth={1.5} className="size-10 text-unimet-blue/70" />
      <h1 className="mt-4 text-h3 text-ink">{titulo}</h1>
      <p className="mt-2 text-ink-muted">{children}</p>
      <div className="mt-6">{accion}</div>
    </div>
  );
}

function Cargando() {
  return (
    <div
      role="status"
      aria-label="Cargando residencia"
      className="mt-4 grid animate-pulse gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="aspect-3/2 rounded-card bg-surface-strong" />
      <div className="h-80 rounded-card bg-surface-strong" />
    </div>
  );
}

export default function DetalleResidencia() {
  const { id } = useParams();
  const [estado, setEstado] = useState({
    cargando: isSupabaseConfigured,
    error: null,
    unidad: null,
  });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let activo = true;
    setEstado({ cargando: true, error: null, unidad: null });
    obtenerUnidad(id)
      .then((unidad) => activo && setEstado({ cargando: false, error: null, unidad }))
      .catch((error) => activo && setEstado({ cargando: false, error, unidad: null }));
    return () => {
      activo = false;
    };
  }, [id, intento]);

  const { cargando, error, unidad: u } = estado;
  const alCatalogo = (
    <Button variant="outline" to="/catalogo">
      Ver el catálogo
    </Button>
  );

  if (cargando) {
    return (
      <div>
        <VolverAlCatalogo />
        <Cargando />
      </div>
    );
  }
  if (!isSupabaseConfigured) {
    return (
      <Estado titulo="Esta ficha no está disponible por ahora" accion={alCatalogo}>
        Estamos terminando de conectar la plataforma. Vuelve pronto.
      </Estado>
    );
  }
  if (error) {
    return (
      <Estado
        titulo="No pudimos cargar esta residencia"
        accion={
          <Button variant="outline" icon={RotateCcw} onClick={() => setIntento((n) => n + 1)}>
            Intentar de nuevo
          </Button>
        }
      >
        Revisa tu conexión a internet e inténtalo otra vez.
      </Estado>
    );
  }
  if (!u) {
    return (
      <Estado titulo="Esta residencia ya no está disponible" accion={alCatalogo}>
        Puede que ya se haya alquilado o que el enlace no sea correcto. En el catálogo hay otras
        opciones verificadas.
      </Estado>
    );
  }

  const zonaCompleta = [u.zona.nombre, u.zona.municipio, u.zona.estado].filter(Boolean).join(', ');
  const condiciones = [
    ['Depósito', u.mesesDeposito > 0 ? meses(u.mesesDeposito) : 'Sin depósito'],
    ['Pago por adelantado', u.mesesAdelantados > 0 ? meses(u.mesesAdelantados) : 'No se pide'],
    ['Duración del contrato', u.duracionMeses ? meses(u.duracionMeses) : 'A convenir'],
    ['Disponible desde', u.disponibleDesde ? formatoFecha(u.disponibleDesde) : 'Inmediato'],
  ];

  return (
    <div>
      <VolverAlCatalogo />

      <div className="mt-2 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-10">
        <div className="lg:col-start-1 lg:row-start-1">
          <Galeria fotos={u.fotos} titulo={u.titulo} />
        </div>

        <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="rounded-card bg-white p-5 shadow-soft sm:p-6">
            <p className="text-sm font-medium text-ink-subtle">{u.tipo}</p>
            <h1 className="mt-1.5 text-[1.5rem] leading-tight font-bold tracking-tight text-ink">
              {u.titulo}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-[0.9375rem] text-ink-muted">
              <MapPin aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0" />
              {u.zona.nombre}
              <span aria-hidden="true">·</span>
              <span className="text-ink-subtle">{u.codigo}</span>
            </p>

            <p className="mt-5 text-unimet-blue">
              <span className="text-[2rem] font-bold tracking-tight tabular-nums">
                {formatoPrecio(u.precio)}
              </span>
              <span className="ml-1 text-ink-muted">/ mes</span>
            </p>

            <ul className="mt-4 grid gap-2 border-y border-line py-4 text-[0.9375rem] text-ink">
              <li className="flex items-center gap-2.5">
                <Users aria-hidden="true" strokeWidth={1.5} className="size-4 text-ink-subtle" />
                {u.capacidad === 1 ? '1 persona' : `Hasta ${u.capacidad} personas`} ·{' '}
                {etiquetaSexo(u.sexoAceptado)}
                {typeof u.cuposDisponibles === 'number' && (
                  <span className="ml-auto rounded-full bg-unimet-blue-50 px-2 py-0.5 text-xs font-semibold text-unimet-blue tabular-nums">
                    {u.cuposDisponibles === 1 ? '1 cupo' : `${u.cuposDisponibles} cupos`}
                  </span>
                )}
              </li>
              <li className="flex items-center gap-2.5">
                <Bath aria-hidden="true" strokeWidth={1.5} className="size-4 text-ink-subtle" />
                {u.banoPrivado ? 'Baño privado' : 'Baño compartido'}
              </li>
              {typeof u.responsableReside === 'boolean' && (
                <li className="flex items-center gap-2.5">
                  <Home aria-hidden="true" strokeWidth={1.5} className="size-4 text-ink-subtle" />
                  {u.responsableReside
                    ? 'El responsable reside en el inmueble'
                    : 'El responsable no reside en el inmueble'}
                </li>
              )}
              <li className="flex items-start gap-2.5 font-medium text-unimet-blue">
                <ShieldCheck
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>
                  Verificada por la DDBE
                  {formatoFechaTimestamp(u.ultimaActualizacion) && (
                    <span className="block text-xs font-normal text-ink-subtle">
                      Última confirmación: {formatoFechaTimestamp(u.ultimaActualizacion)}
                    </span>
                  )}
                </span>
              </li>
            </ul>

            <div className="mt-5">
              <AccionesResidencia unidad={u} />
            </div>
            <p className="mt-4 border-t border-line pt-4 text-sm text-ink-muted">
              Las consultas le llegan a RESIMET, no al proveedor. Así la universidad te orienta y
              conoce cada caso.
            </p>
          </div>
        </aside>

        <div className="grid gap-8 lg:col-start-1 lg:row-start-2">
          {u.descripcion && (
            <section>
              <h2 className="sr-only">Descripción</h2>
              <p className="max-w-prose text-lead text-ink-muted">{u.descripcion}</p>
            </section>
          )}

          <section
            aria-labelledby="condiciones-titulo"
            className="rounded-card bg-surface p-6 sm:p-7"
          >
            <h2 id="condiciones-titulo" className="text-h3 text-ink">
              Condiciones del alquiler
            </h2>
            <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {condiciones.map(([dt, dd]) => (
                <div key={dt}>
                  <dt className="text-sm font-medium text-ink-subtle">{dt}</dt>
                  <dd className="mt-1 text-lg font-semibold text-ink tabular-nums">{dd}</dd>
                </div>
              ))}
            </dl>
          </section>

          <Seccion titulo="Servicios del inmueble">
            <ListaConCheck items={u.servicios} vacio="El proveedor no indicó servicios." />
            {u.problemasServicios && (
              <div className="mt-5 flex items-start gap-2.5 rounded-control border border-unimet-blue-100 bg-unimet-blue-50/70 p-4 text-sm text-ink">
                <Info
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="mt-0.5 size-4 shrink-0 text-unimet-blue"
                />
                <div>
                  <p className="font-semibold text-unimet-blue">
                    Reporte transparente sobre servicios básicos
                  </p>
                  <p className="mt-1 text-ink-muted">{u.problemasServicios}</p>
                </div>
              </div>
            )}
          </Seccion>

          <Seccion titulo="Comodidades de la unidad">
            <ListaConCheck items={u.comodidades} vacio="El proveedor no indicó comodidades." />
          </Seccion>

          <Seccion titulo="Formas de pago">
            <ListaConCheck items={u.formasPago} vacio="A convenir con el proveedor." />
            {u.otrasFormasPago && (
              <p className="mt-3 text-sm text-ink-muted">
                <strong className="text-ink">Otras formas aceptadas:</strong> {u.otrasFormasPago}
              </p>
            )}
          </Seccion>

          {u.convivencia && (
            <Seccion titulo="Normas de convivencia">
              <p className="max-w-prose text-ink-muted">{u.convivencia}</p>
            </Seccion>
          )}

          <Seccion titulo="Ubicación">
            <MapaUnimet
              lugar={`${zonaCompleta}, Venezuela`}
              titulo={`Mapa de la zona ${u.zona.nombre}`}
              zoom={14}
              nota={`Zona aproximada: ${zonaCompleta}. Por seguridad, no publicamos la dirección exacta.`}
              className="max-w-xl"
            />
          </Seccion>
        </div>
      </div>
    </div>
  );
}
