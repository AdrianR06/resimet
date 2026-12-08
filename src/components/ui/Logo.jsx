/*
 * Logos de RESIMET y de la UNIMET.
 *
 * - RESIMET usa su isotipo arquitectónico vectorizado en SVG (también disponible en
 *   src/assets/resimet-logo.svg), que hereda `currentColor` para adaptarse con nitidez
 *   tanto a fondo blanco (`tone="light"`) como a fondo azul UNIMET (`tone="dark"`).
 * - Para el logo institucional de la UNIMET, si existen `unimet-logo-blanco.png` o
 *   `unimet-logo.png` en `src/assets/`, se cargan automáticamente; de lo contrario,
 *   se muestra la marca tipográfica.
 *
 * Uso:
 *   <Logo tone="light" />                -> RESIMET sobre fondo blanco (header)
 *   <Logo tone="dark" />                 -> RESIMET sobre fondo azul (footer)
 *   <Logo brand="unimet" tone="dark" />  -> UNIMET sobre fondo azul
 */

const ARCHIVOS = import.meta.glob('../../assets/*.png', { eager: true, import: 'default' });
const archivo = (nombre) => ARCHIVOS[`../../assets/${nombre}`];

const LOGOS_UNIMET = {
  dark: { src: archivo('unimet-logo-blanco.png'), alt: 'Universidad Metropolitana' },
  light: { src: archivo('unimet-logo.png'), alt: 'Universidad Metropolitana' },
};

export function ResimetIsotipo({ className = 'h-9 w-auto' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Línea base y cornisa de planta baja */}
      <path d="M7 88H113" />
      <path d="M7 71H113" />

      {/* Muros verticales del cuerpo central */}
      <path d="M30 88V28" />
      <path d="M90 88V28" />

      {/* Techo ondulado frontal y remate trasero */}
      <path d="M30 28C34 26 38 30 42.5 29.5C46.5 29 48.5 27 52 27.5C55.5 28 57.5 30 60 30C62.5 30 64.5 28 68 27.5C71.5 27 73.5 29 77.5 29.5C82 30 86 26 90 28" />
      <path d="M30 28L38 20.5C42 20.5 44 20.5 46.5 19.5C48.5 18.5 52.5 18 55 19.5C57.5 21 62.5 21 65 19.5C67.5 18 71.5 18.5 73.5 19.5C76 20.5 78 20.5 82 20.5L90 28" />
      <path d="M51 18.2V12.5" />
      <path d="M69 18.2V12.5" />

      {/* Alas laterales escalonadas */}
      <path d="M30 33.5H24.5Q21.5 33.5 21.5 36.5V39.5H16Q13 39.5 13 42.5V45.5H10Q7 45.5 7 48.5V88" />
      <path d="M90 33.5H95.5Q98.5 33.5 98.5 36.5V39.5H104Q107 39.5 107 42.5V45.5H110Q113 45.5 113 48.5V88" />

      {/* Ventanas arqueadas: cuerpo central (3 pisos x 4 columnas) */}
      <path d="M30 42.5V38.5A3.5 3.5 0 0 1 37 38.5V42.5Z" />
      <path d="M48 42.5V38.5A3.5 3.5 0 0 1 55 38.5V42.5Z" />
      <path d="M65 42.5V38.5A3.5 3.5 0 0 1 72 38.5V42.5Z" />
      <path d="M83 42.5V38.5A3.5 3.5 0 0 1 90 38.5V42.5Z" />

      <path d="M30 54.5V50.5A3.5 3.5 0 0 1 37 50.5V54.5Z" />
      <path d="M48 54.5V50.5A3.5 3.5 0 0 1 55 50.5V54.5Z" />
      <path d="M65 54.5V50.5A3.5 3.5 0 0 1 72 50.5V54.5Z" />
      <path d="M83 54.5V50.5A3.5 3.5 0 0 1 90 50.5V54.5Z" />

      <path d="M30 66.5V62.5A3.5 3.5 0 0 1 37 62.5V66.5Z" />
      <path d="M48 66.5V62.5A3.5 3.5 0 0 1 55 62.5V66.5Z" />
      <path d="M65 66.5V62.5A3.5 3.5 0 0 1 72 62.5V66.5Z" />
      <path d="M83 66.5V62.5A3.5 3.5 0 0 1 90 62.5V66.5Z" />

      {/* Ventanas arqueadas: alas laterales */}
      <path d="M15 54.5V50.5A3.5 3.5 0 0 1 22 50.5V54.5Z" />
      <path d="M15 66.5V62.5A3.5 3.5 0 0 1 22 62.5V66.5Z" />
      <path d="M98 54.5V50.5A3.5 3.5 0 0 1 105 50.5V54.5Z" />
      <path d="M98 66.5V62.5A3.5 3.5 0 0 1 105 62.5V66.5Z" />

      {/* Planta baja: acceso central y arcos laterales con travesaño */}
      <path d="M54.5 88V81.5A5.5 5.5 0 0 1 65.5 81.5V88" />
      <path d="M30 88V80A3 3 0 0 1 36 80V88M30 83H36" />
      <path d="M42 88V80A3 3 0 0 1 48 80V88M42 83H48" />
      <path d="M72 88V80A3 3 0 0 1 78 80V88M72 83H78" />
      <path d="M84 88V80A3 3 0 0 1 90 80V88M84 83H90" />
    </svg>
  );
}

/**
 * @param {'resimet'|'unimet'} brand
 * @param {'dark'|'light'} tone  Color del FONDO donde va el logo: 'dark' = azul, 'light' = blanco.
 */
export default function Logo({ brand = 'resimet', tone = 'dark', className = 'h-9' }) {
  const color = tone === 'dark' ? 'text-white' : 'text-unimet-blue';
  const subColor = tone === 'dark' ? 'text-white/75' : 'text-ink-subtle';

  if (brand === 'unimet') {
    const { src, alt } = LOGOS_UNIMET[tone];
    if (src) {
      return <img src={src} alt={alt} className={`w-auto ${className}`} />;
    }
    return (
      <span className={`inline-flex flex-col leading-none ${color}`}>
        <span className="text-[0.95rem] font-bold tracking-tight">UNIMET</span>
        <span className={`mt-1 text-[0.6875rem] font-medium ${subColor}`}>
          Universidad Metropolitana
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${color}`}>
      <ResimetIsotipo className={`${className} w-auto shrink-0`} />
      <span className="flex flex-col whitespace-nowrap">
        <span className="text-[1.25rem] font-bold tracking-[-0.03em]">RESIMET</span>
        <span className={`mt-0.5 text-[0.6875rem] font-semibold tracking-[0.08em] ${subColor}`}>
          DDBE · UNIMET
        </span>
      </span>
    </span>
  );
}
