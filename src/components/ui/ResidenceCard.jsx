import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import Photo from './Photo';

/*
 * Tarjeta de residencia (catálogo, destacadas del inicio).
 *
 * La foto manda: ocupa todo el ancho en 4:3. Debajo, poco texto:
 * tipo → título → zona → precio (al fondo: en una fila los precios quedan alineados).
 * La verificación de la DDBE se explica una vez por página, no en cada tarjeta.
 * Toda la tarjeta es un enlace a la ficha de la residencia.
 *
 * Nunca recibe ni muestra datos personales del proveedor.
 *
 * Props esperadas en `residencia`:
 *   { id, titulo, tipo, zona, precio, foto: { src, srcSet, alt } }
 */
// Precio de referencia en dólares, como lo usa la DDBE: "$220".
const formatoPrecio = (monto) => `$${new Intl.NumberFormat('es-VE').format(monto)}`;

export default function ResidenceCard({ residencia, priority = false, headingLevel = 'h3' }) {
  const { id, codigo, titulo, tipo, banoPrivado, cuposDisponibles, zona, precio, foto } =
    residencia;
  const Heading = headingLevel;

  return (
    <article className="group relative flex flex-col">
      <Photo
        src={foto.src}
        srcSet={foto.srcSet}
        sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
        alt={foto.alt}
        priority={priority}
        className="shadow-soft transition-shadow duration-300 ease-out-soft group-hover:shadow-lift"
        imgClassName="transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]"
      />

      <div className="flex flex-1 flex-col pt-4">
        <p className="text-sm font-medium text-ink-subtle">
          {tipo}
          {typeof banoPrivado === 'boolean' && (
            <>
              <span aria-hidden="true"> · </span>
              {banoPrivado ? 'Baño privado' : 'Baño compartido'}
            </>
          )}
        </p>

        <Heading className="mt-1 text-h3 text-ink">
          {/* El ::after del enlace cubre toda la tarjeta: se puede tocar en cualquier parte. */}
          <Link
            to={`/catalogo/${id}`}
            className="transition-colors duration-200 group-hover:text-unimet-blue after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-unimet-blue"
          >
            {titulo}
          </Link>
        </Heading>

        <p className="mt-1.5 flex items-center gap-1.5 text-[0.9375rem] text-ink-muted">
          <MapPin aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
          <span className="truncate">{zona}</span>
          {codigo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-ink-subtle">{codigo}</span>
            </>
          )}
        </p>

        {/* mt-auto empuja el precio al fondo: en una fila de tarjetas quedan alineados. */}
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-2 pt-3">
          <p className="whitespace-nowrap text-unimet-blue">
            <span className="text-[1.625rem] font-bold tracking-tight tabular-nums">
              {formatoPrecio(precio)}
            </span>
            <span className="ml-1 text-sm text-ink-muted">/ mes</span>
          </p>
          {typeof cuposDisponibles === 'number' && cuposDisponibles > 0 && (
            <span className="rounded-full bg-unimet-blue-50 px-2.5 py-0.5 text-xs font-semibold text-unimet-blue tabular-nums">
              {cuposDisponibles === 1
                ? '1 cupo disponible'
                : `${cuposDisponibles} cupos disponibles`}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
