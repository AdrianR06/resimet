import { Building2, ClipboardCheck, ShieldCheck } from 'lucide-react';
import BuscadorResidencias from '../BuscadorResidencias';
import { unsplash } from '../../data/demoResidencias';

/*
 * Hero de la página de inicio, a todo lo ancho.
 *
 * Capas, de atrás hacia adelante:
 *   1. Foto de una habitación (Unsplash, sin personas). Para cambiarla, cambia FOTO_HERO.
 *   2. Velo azul UNIMET semitransparente (bg-unimet-blue/80): garantiza que el texto
 *      blanco tenga contraste AA aunque la foto tenga zonas muy claras.
 *   3. Título, subtítulo, sellos de confianza y buscador.
 */

const FOTO_HERO = {
  id: '1560185893-a55cbc8c57e8',
  alt: '', // decorativa: el contenido importante está en el texto
};

const foto = unsplash(FOTO_HERO.id, { ratio: 16 / 9 });
const srcSetHero = [960, 1600, 2400]
  .map(
    (w) =>
      `https://images.unsplash.com/photo-${FOTO_HERO.id}?w=${w}&h=${Math.round((w * 9) / 16)}&fit=crop&auto=format&q=70 ${w}w`
  )
  .join(', ');

const SELLOS = [
  { icono: ShieldCheck, texto: 'Verificadas por la DDBE' },
  { icono: ClipboardCheck, texto: 'Revisadas antes de publicarse' },
  { icono: Building2, texto: 'Contacto directo con la universidad' },
];

export default function Hero() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative isolate overflow-hidden bg-unimet-blue"
    >
      <img
        src={foto.src}
        srcSet={srcSetHero}
        sizes="100vw"
        alt={FOTO_HERO.alt}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-unimet-blue/80" />

      <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 lg:pt-14 lg:pb-12">
        <h1 id="hero-titulo" className="text-display text-white">
          Tu hogar cerca de la Unimet
        </h1>
        <p className="mt-heading max-w-prose text-lead text-white/90">
          Residencias verificadas para estudiantes que vienen de fuera de Caracas.
        </p>

        <ul className="mt-6 flex flex-col gap-x-7 gap-y-2.5 sm:flex-row sm:flex-wrap">
          {SELLOS.map(({ icono, texto }) => {
            const Icono = icono;
            return (
              <li
                key={texto}
                className="flex items-center gap-2 text-[0.9375rem] font-medium text-white"
              >
                <Icono
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="size-5 shrink-0 text-white/85"
                />
                {texto}
              </li>
            );
          })}
        </ul>

        <div className="mt-8 max-w-5xl">
          <BuscadorResidencias />
        </div>
      </div>
    </section>
  );
}
