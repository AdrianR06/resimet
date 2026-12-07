import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CircleUserRound, LogIn, Menu, X } from 'lucide-react';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/useAuth';

/*
 * Encabezado del sitio.
 *
 * - ≥1280 px: enlaces en una fila. Con "¿Quiénes somos?", "Quiero ser proveedor" y
 *   "Admin" el menú ya no cabe antes de 1280 px, así que por debajo se usa la hamburguesa.
 *   En la fila de escritorio "Inicio" no aparece: el logo ya lleva al inicio.
 * - <1280 px: botón de menú (hamburguesa) que abre un panel bajo el encabezado.
 *   Se cierra al elegir un enlace (cambio de ruta), al tocar fuera (velo) o con Esc;
 *   con Esc el foco vuelve al botón. El panel va justo después del botón en el DOM,
 *   así el tabulador entra en él de forma natural.
 * - "Iniciar sesión" cambia a "Mi cuenta" cuando hay sesión.
 * - "Admin" solo aparece si la sesión es de un administrador (isAdmin).
 */

const ENLACES = [
  { to: '/', label: 'Inicio', end: true, soloMovil: true },
  { to: '/quienes-somos', label: '¿Quiénes somos?' },
  { to: '/recomendaciones', label: 'Recomendaciones' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/documentos', label: 'Documentos' },
  { to: '/formularios', label: 'Quiero ser proveedor' },
  { to: '/contacto', label: 'Contacto' },
  { to: '/guia', label: 'Guía' },
];

const ENLACE_ADMIN = { to: '/admin', label: 'Admin' };

function BotonCuenta({ className = '' }) {
  const { user, loading } = useAuth();
  const conSesion = Boolean(user);
  const Icono = conSesion ? CircleUserRound : LogIn;
  return (
    <Link
      to={conSesion ? '/cuenta' : '/acceso'}
      aria-disabled={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-unimet-blue px-4 text-[0.9375rem] whitespace-nowrap font-semibold text-white transition-colors duration-200 hover:bg-unimet-blue-dark ${className}`}
    >
      <Icono aria-hidden="true" strokeWidth={1.75} className="size-4.5" />
      {conSesion ? 'Mi cuenta' : 'Iniciar sesión'}
    </Link>
  );
}

const claseEnlaceEscritorio = ({ isActive }) =>
  `relative inline-flex min-h-11 items-center px-1 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
    isActive
      ? 'text-unimet-blue after:absolute after:inset-x-1 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-unimet-orange'
      : 'text-ink-muted hover:text-unimet-blue'
  }`;

const claseEnlaceMovil = ({ isActive }) =>
  `flex min-h-12 items-center rounded-control px-3 text-base font-medium transition-colors duration-200 ${
    isActive ? 'bg-unimet-blue-50 font-semibold text-unimet-blue' : 'text-ink hover:bg-surface'
  }`;

export default function Encabezado() {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef(null);
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();
  const enlaces = isAdmin ? [...ENLACES, ENLACE_ADMIN] : ENLACES;

  // Cerrar al cambiar de página.
  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  // Cerrar con Esc y devolver el foco al botón.
  useEffect(() => {
    if (!abierto) return undefined;
    function alPresionar(e) {
      if (e.key === 'Escape') {
        setAbierto(false);
        boton.current?.focus();
      }
    }
    document.addEventListener('keydown', alPresionar);
    return () => document.removeEventListener('keydown', alPresionar);
  }, [abierto]);

  return (
    <header className="relative z-40 border-b border-line bg-white">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 bg-white px-4 py-3">
        <Link to="/" aria-label="RESIMET, ir al inicio" className="rounded-control py-1">
          <Logo tone="light" />
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-4 xl:flex">
          <ul className="flex items-center gap-3">
            {enlaces
              .filter((e) => !e.soloMovil)
              .map((e) => (
                <li key={e.to}>
                  <NavLink to={e.to} end={e.end} className={claseEnlaceEscritorio}>
                    {e.label}
                  </NavLink>
                </li>
              ))}
          </ul>
          <BotonCuenta />
        </nav>

        <button
          ref={boton}
          type="button"
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          aria-controls="menu-movil"
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-control text-unimet-blue transition-colors hover:bg-surface xl:hidden"
        >
          {abierto ? (
            <X aria-hidden="true" strokeWidth={1.75} className="size-6" />
          ) : (
            <Menu aria-hidden="true" strokeWidth={1.75} className="size-6" />
          )}
          <span className="sr-only">{abierto ? 'Cerrar menú' : 'Abrir menú'}</span>
        </button>
      </div>

      {abierto && (
        <>
          <nav
            id="menu-movil"
            aria-label="Navegación principal"
            className="menu-movil absolute inset-x-0 top-full z-10 border-b border-line bg-white shadow-lift xl:hidden"
          >
            <ul className="mx-auto grid max-w-6xl gap-1 px-4 pt-3 pb-2">
              {enlaces.map((e) => (
                <li key={e.to}>
                  <NavLink to={e.to} end={e.end} className={claseEnlaceMovil}>
                    {e.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mx-auto max-w-6xl px-4 pt-2 pb-5">
              <BotonCuenta className="w-full" />
            </div>
          </nav>
          {/* Velo: tocar fuera del menú lo cierra. */}
          <div
            aria-hidden="true"
            onClick={() => setAbierto(false)}
            className="menu-velo fixed inset-x-0 top-0 -z-10 h-dvh bg-ink/25 xl:hidden"
          />
        </>
      )}
    </header>
  );
}
