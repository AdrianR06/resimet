import { Link } from 'react-router-dom';

/*
 * Botón base de RESIMET.
 *
 * Variantes:
 *   primary   → naranja. SOLO para la acción principal de la pantalla.
 *   secondary → azul UNIMET relleno.
 *   outline   → contorno azul, para acciones de apoyo.
 *
 * Se convierte en el elemento correcto según lo que reciba:
 *   to="/catalogo"     → <Link> de React Router (navegación interna)
 *   href="https://…"   → <a> (enlaces externos o descargas)
 *   (ninguno)          → <button>
 *
 * Ejemplo:
 *   <Button to="/catalogo" icon={Search}>Encuentra tu residencia</Button>
 */

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap ' +
  'transition-[background-color,border-color,color,transform] duration-200 ease-out-soft ' +
  'active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ' +
  'aria-disabled:pointer-events-none aria-disabled:opacity-45';

const VARIANTS = {
  // Texto gris oscuro sobre naranja: el blanco no alcanza el contraste AA.
  primary: 'bg-unimet-orange text-ink hover:bg-unimet-orange-hover',
  secondary: 'bg-unimet-blue text-white hover:bg-unimet-blue-dark',
  outline:
    'border-[1.5px] border-unimet-blue/30 bg-white text-unimet-blue hover:border-unimet-blue hover:bg-unimet-blue-50',
};

// md y lg cumplen el mínimo táctil de 44 px; sm (40 px) es para acciones secundarias
// dentro de tarjetas y paneles (descargas, editar, cancelar).
const SIZES = {
  sm: 'min-h-10 px-4 text-sm',
  md: 'min-h-11 px-5 text-[0.9375rem]',
  lg: 'min-h-13 px-7 text-base',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  to,
  href,
  icon: Icon,
  iconPosition = 'start',
  fullWidth = false,
  className = '',
  children,
  ...props
}) {
  const classes = [BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className]
    .filter(Boolean)
    .join(' ');

  const iconEl = Icon ? (
    <Icon aria-hidden="true" className="size-[1.125em]" strokeWidth={1.75} />
  ) : null;
  const content = (
    <>
      {iconPosition === 'start' && iconEl}
      {children}
      {iconPosition === 'end' && iconEl}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  );
}
