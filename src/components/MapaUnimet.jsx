import { ExternalLink, MapPin } from 'lucide-react';

/*
 * Mapa de Google Maps (modo "embed" público: no necesita clave de API).
 * - Por defecto muestra la Universidad Metropolitana.
 * - Con `lugar` muestra otro sitio; la ficha de residencia lo usa con la ZONA
 *   (nunca con la dirección exacta del inmueble).
 * - loading="lazy": el mapa solo se descarga cuando la persona llega a él.
 * - Debajo, un enlace para abrirlo en la app de Google Maps (útil en el móvil).
 */
const UNIMET = 'Universidad Metropolitana, Caracas, Venezuela';

const urlEmbed = (lugar, zoom) =>
  'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s' +
  encodeURIComponent(lugar).replace(/%20/g, '+') +
  `!6i${zoom}`;
const urlMaps = (lugar) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`;

export default function MapaUnimet({
  lugar = UNIMET,
  titulo = 'Mapa: ubicación de la Universidad Metropolitana en Caracas',
  zoom = 15,
  nota,
  className = '',
}) {
  return (
    <figure className={className}>
      <div className="relative aspect-4/3 overflow-hidden rounded-card bg-surface-strong shadow-soft">
        {/* Estado de carga: queda detrás del mapa y desaparece cuando el mapa pinta. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-ink-muted"
        >
          <MapPin strokeWidth={1.5} className="size-7 text-unimet-blue/60" />
          <span className="text-sm font-medium">{lugar.split(',')[0]}</span>
        </div>
        <iframe
          src={urlEmbed(lugar, zoom)}
          title={titulo}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="relative size-full border-0"
        />
      </div>
      <figcaption className="mt-3">
        {nota && <p className="mb-1 text-[0.9375rem] text-ink-muted">{nota}</p>}
        <a
          href={urlMaps(lugar)}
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
