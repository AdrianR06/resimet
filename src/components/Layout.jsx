import { Outlet, useLocation } from 'react-router-dom';
import Encabezado from './layout/Encabezado';
import PiePagina from './layout/PiePagina';

/**
 * Layout base: encabezado (con menú móvil), contenido de la ruta y pie de página.
 * El inicio controla su propio ancho (hero a todo lo ancho); el resto usa el contenedor.
 */
export default function Layout() {
  const { pathname } = useLocation();
  const anchoCompleto = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-control bg-unimet-blue px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>

      <Encabezado />

      <main
        id="contenido"
        tabIndex={-1}
        className={
          anchoCompleto
            ? 'flex-1 focus:outline-none'
            : 'mx-auto w-full max-w-6xl flex-1 px-4 pt-page pb-section focus:outline-none'
        }
      >
        {/* Aquí React Router renderiza la página correspondiente a la URL activa */}
        <Outlet />
      </main>

      <PiePagina />
    </div>
  );
}
