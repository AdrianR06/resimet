import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin } from 'lucide-react';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/useAuth';
import { AUTORIDADES_DDBE, CORREO_RESIDENCIAS, DDBE_NOMBRE } from '../../data/ddbe';

/*
 * Pie de página en azul UNIMET.
 * Contacto de la DDBE (gerencia responsable de RESIMET) y correo de residencias
 * cuando esté confirmado (src/data/ddbe.js). "Administración" solo aparece a administradores.
 */

const GERENCIA = AUTORIDADES_DDBE.find((a) => a.cargo.includes('Socioeconómica'));

const ENLACES_PIE = [
  { to: '/quienes-somos', label: '¿Quiénes somos?' },
  { to: '/catalogo', label: 'Catálogo de residencias' },
  { to: '/recomendaciones', label: '¿Cómo elegir mi residencia?' },
  { to: '/documentos', label: 'Documentos' },
  { to: '/formularios', label: 'Quiero ser proveedor' },
];

const enlace =
  'inline-flex min-h-11 items-center gap-1.5 text-white/80 transition-colors duration-200 hover:text-white hover:underline';

function Titulo({ children }) {
  return <h2 className="text-sm font-semibold text-white">{children}</h2>;
}

export default function PiePagina() {
  const { user, isAdmin } = useAuth();

  return (
    <footer className="bg-unimet-blue text-[0.9375rem] text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-8 md:grid-cols-[1.3fr_1fr_1fr] md:gap-12">
        <div className="max-w-sm">
          <Logo tone="dark" />
          <p className="mt-4">
            Programa de residencias estudiantiles de la {DDBE_NOMBRE} (DDBE) de la Universidad
            Metropolitana.
          </p>
        </div>

        <div>
          <Titulo>Contacto</Titulo>
          <ul className="mt-3 grid gap-1">
            {GERENCIA && (
              <li className="pb-2">
                <span className="block text-white">{GERENCIA.cargo}</span>
                {GERENCIA.nombre}
              </li>
            )}
            {CORREO_RESIDENCIAS && (
              <li>
                <a href={`mailto:${CORREO_RESIDENCIAS}`} className={enlace}>
                  <Mail aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                  {CORREO_RESIDENCIAS}
                </a>
              </li>
            )}
            <li className="flex min-h-11 items-center gap-1.5">
              <MapPin aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
              Universidad Metropolitana, Caracas
            </li>
            <li>
              <Link to="/contacto" className={`${enlace} font-semibold text-white`}>
                Escríbenos
                <ArrowRight aria-hidden="true" strokeWidth={1.75} className="size-4" />
              </Link>
            </li>
          </ul>
        </div>

        <nav aria-label="Enlaces del pie de página">
          <Titulo>RESIMET</Titulo>
          <ul className="mt-3 grid">
            {ENLACES_PIE.map((e) => (
              <li key={e.to}>
                <Link to={e.to} className={enlace}>
                  {e.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to={user ? '/cuenta' : '/acceso'} className={enlace}>
                {user ? 'Mi cuenta' : 'Iniciar sesión'}
              </Link>
            </li>
            {isAdmin && (
              <li>
                <Link to="/admin" className={enlace}>
                  Administración
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Universidad Metropolitana · Gerencia de Atención
            Socioeconómica Estudiantil
          </p>
          <Logo brand="unimet" tone="dark" />
        </div>
      </div>
    </footer>
  );
}
