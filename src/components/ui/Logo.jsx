/*
 * Logos de RESIMET y de la UNIMET.
 *
 * CÓMO PONER LOS LOGOS REALES: copia los archivos en src/assets/ con estos nombres
 * exactos y aparecen solos, sin tocar código:
 *
 *   resimet-logo.png        → edificio en línea blanca, fondo transparente (sobre azul)
 *   unimet-logo-blanco.png  → logo UNIMET para fondo azul
 *   unimet-logo.png         → logo UNIMET para fondo blanco
 *
 * Mientras un archivo no exista, se muestra un logo provisional de texto.
 *
 * Uso:
 *   <Logo />                          → RESIMET sobre fondo azul (header)
 *   <Logo brand="unimet" />           → UNIMET sobre fondo azul (footer)
 *   <Logo brand="unimet" tone="light" /> → UNIMET sobre fondo blanco
 */

// import.meta.glob busca los PNG que existan en src/assets/ al compilar.
// Si un archivo falta, simplemente no aparece aquí (y no rompe el build).
const ARCHIVOS = import.meta.glob('../../assets/*.png', { eager: true, import: 'default' });
const archivo = (nombre) => ARCHIVOS[`../../assets/${nombre}`];

const LOGOS = {
  resimet: {
    dark: { src: archivo('resimet-logo.png'), alt: 'RESIMET' },
    // Todavía no hay versión del logo RESIMET para fondo blanco: se usa el texto.
    light: { src: undefined, alt: 'RESIMET' },
  },
  unimet: {
    dark: { src: archivo('unimet-logo-blanco.png'), alt: 'Universidad Metropolitana' },
    light: { src: archivo('unimet-logo.png'), alt: 'Universidad Metropolitana' },
  },
};

/**
 * @param {'resimet'|'unimet'} brand
 * @param {'dark'|'light'} tone  Color del FONDO donde va el logo: 'dark' = azul, 'light' = blanco.
 */
export default function Logo({ brand = 'resimet', tone = 'dark', className = 'h-10' }) {
  const { src, alt } = LOGOS[brand][tone];

  if (src) {
    return <img src={src} alt={alt} className={`w-auto ${className}`} />;
  }

  // Logo provisional de texto.
  const color = tone === 'dark' ? 'text-white' : 'text-unimet-blue';
  const subColor = tone === 'dark' ? 'text-white/70' : 'text-ink-subtle';

  if (brand === 'unimet') {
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
    <span className={`inline-flex items-baseline gap-2 leading-none ${color}`}>
      <span className="text-[1.375rem] font-bold tracking-[-0.03em]">RESIMET</span>
      <span className={`text-[0.6875rem] font-semibold tracking-[0.08em] ${subColor}`}>
        DDBE · UNIMET
      </span>
    </span>
  );
}
