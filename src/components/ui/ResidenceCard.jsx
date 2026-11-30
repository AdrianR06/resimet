import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck } from 'lucide-react';
import Photo from './Photo';

/*
 * Tarjeta de residencia (catálogo, destacadas del inicio).
 *
 * La foto manda: ocupa todo el ancho en 4:3. Debajo, poco texto:
 * tipo → título → zona → precio grande en azul → sello "Verificada por la DDBE".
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
  const { id, titulo, tipo, zona, precio, foto } = residencia;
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
        <p className="w-fit rounded-full bg-surface-strong px-2.5 py-1 text-[0.8125rem] leading-none font-medium text-ink-muted">
          {tipo}
        </p>

        <Heading className="mt-3 text-h3 text-ink">
          {/* El ::after del enlace cubre toda la tarjeta: se puede tocar en cualquier parte. */}
          <Link
            to={`/catalogo/${id}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-unimet-blue"
          >
            {titulo}
          </Link>
        </Heading>

        <p className="mt-1.5 flex items-center gap-1.5 text-[0.9375rem] text-ink-muted">
          <MapPin aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
          {zona}
        </p>

        {/* mt-auto empuja precio y sello al fondo: en una fila de tarjetas quedan alineados. */}
        <div className="mt-auto pt-4">
          <p className="whitespace-nowrap text-unimet-blue">
            <span className="text-[1.625rem] font-bold tracking-tight tabular-nums">
              {formatoPrecio(precio)}
            </span>
            <span className="ml-1 text-sm text-ink-muted">/ mes</span>
          </p>
          <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-[0.8125rem] font-medium text-unimet-blue">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
            Verificada por la DDBE
          </p>
        </div>
      </div>
    </article>
  );
}
