import { ExternalLink } from 'lucide-react';

/*
 * Mapa de Google Maps con la ubicación de la Universidad Metropolitana.
 * - Usa el modo "embed" público: no necesita clave de API.
 * - loading="lazy": el mapa solo se descarga cuando la persona llega a él.
 * - Debajo, un enlace para abrirlo en la app de Google Maps (útil en el móvil).
 */
const LUGAR = 'Universidad Metropolitana, Caracas, Venezuela';
const ZOOM = 15;

// URL de "insertar mapa" de Google (la misma a la que redirige ?output=embed).
const URL_EMBED =
  'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s' +
  encodeURIComponent(LUGAR).replace(/%20/g, '+') +
  `!6i${ZOOM}`;
const URL_MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LUGAR)}`;

export default function MapaUnimet({ className = '' }) {
  return (
    <figure className={className}>
      <div className="aspect-4/3 overflow-hidden rounded-card bg-surface-strong shadow-soft">
        <iframe
          src={URL_EMBED}
          title="Mapa: ubicación de la Universidad Metropolitana en Caracas"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="size-full border-0"
        />
      </div>
      <figcaption className="mt-3">
        <a
          href={URL_MAPS}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-unimet-blue hover:underline"
        >
          Abrir en Google Maps
          <ExternalLink aria-hidden="true" strokeWidth={1.5} className="size-4" />
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </a>
      </figcaption>
    </figure>
  );
}
