import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function Cuenta() {
  const { user, isAdmin, loading, signOut } = useAuth();

  if (loading) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="text-sm text-slate-600">Cargando tu cuenta…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-unimet-orange/10 px-3 py-1 text-xs font-semibold text-unimet-orange-dark">
          Ruta privada · Estudiante
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-unimet-blue">Mi cuenta</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Inicia sesión con Google o mediante enlace por correo para guardar residencias favoritas,
          enviar consultas, registrar solicitudes de búsqueda y reportar irregularidades.
        </p>
        <div className="mt-6">
          <Link
            to="/acceso"
            className="inline-flex items-center rounded-lg bg-unimet-orange px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-orange-dark"
          >
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Sesión verificada
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-unimet-blue">Mi cuenta</h1>
          <p className="mt-2 text-sm text-slate-600">
            Correo conectado: <strong className="text-slate-900">{user.email}</strong>
          </p>
        </div>

        <div className="flex gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-lg bg-unimet-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-unimet-blue-dark"
            >
              Ir a Administración
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

      <p className="mt-6 max-w-2xl text-sm text-slate-600">
        Aquí se conectará el formulario de registro de perfil (estudiante actual / aspirante) junto
        con tus pestañas de Favoritos, Consultas, Solicitudes de búsqueda y Reportes.
      </p>
    </section>
  );
}
