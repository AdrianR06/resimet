import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

const NAV_LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/recomendaciones', label: 'Recomendaciones' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/documentos', label: 'Documentos' },
  { to: '/formularios', label: 'Formularios' },
  { to: '/contacto', label: 'Contacto' },
  { to: '/guia', label: 'Guía' },
];

/**
 * Layout base de la aplicación.
 * Contiene un header y footer mínimos para que todas las rutas sean navegables
 * desde el primer día. Se refinará en "[Vyckhy] S1 · Layout base".
 */
export default function Layout() {
  // El inicio controla su propio ancho (hero a todo lo ancho); el resto usa el contenedor.
  const { pathname } = useLocation();
  const anchoCompleto = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="text-xl font-bold tracking-tight text-unimet-blue">
            RESIMET <span className="text-unimet-orange">UNIMET</span>
          </Link>

          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-4">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-unimet-orange' : 'text-slate-600 hover:text-unimet-blue'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <Link
              to="/acceso"
              className="rounded-lg bg-unimet-blue px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-unimet-blue-dark"
            >
              Iniciar sesión
            </Link>
          </nav>
        </div>
      </header>

      <main
        className={
          anchoCompleto ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 pt-page pb-block'
        }
      >
        {/* Aquí React Router renderiza la página correspondiente a la URL activa */}
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>
            RESIMET · Gerencia de Atención Socioeconómica Estudiantil (DDBE — Universidad
            Metropolitana)
          </p>
          <div className="flex gap-4">
            <Link to="/cuenta" className="hover:text-unimet-blue">
              Mi cuenta
            </Link>
            <Link to="/admin" className="hover:text-unimet-blue">
              Administración
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
