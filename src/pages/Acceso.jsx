import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function Acceso() {
  const {
    user,
    isAdmin,
    loading,
    isSupabaseConfigured,
    signInWithGoogle,
    signInWithMagicLink,
    signOut,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleGoogleLogin() {
    setErrorMessage('');
    setSubmitting(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setErrorMessage(error.message || 'No se pudo iniciar sesión con Google.');
      setSubmitting(false);
    }
  }

  async function handleMagicLinkSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setMagicLinkSent(false);

    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    const { error } = await signInWithMagicLink(cleaned);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error.message || 'No se pudo enviar el enlace de acceso.');
      return;
    }

    setMagicLinkSent(true);
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <p className="text-sm text-slate-600">Verificando sesión…</p>
      </section>
    );
  }

  if (user) {
    return (
      <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Sesión activa
        </span>
        <h1 className="mt-3 text-2xl font-bold text-unimet-blue">Ya iniciaste sesión</h1>
        <p className="mt-2 text-sm text-slate-600">
          Conectado como <span className="font-semibold text-slate-900">{user.email}</span>.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/cuenta"
            className="rounded-lg bg-unimet-orange px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-orange-dark"
          >
            Ir a Mi cuenta
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-lg bg-unimet-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-blue-dark"
            >
              Panel DDBE
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cerrar sesión
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      <span className="inline-block rounded-full bg-unimet-orange/10 px-3 py-1 text-xs font-semibold text-unimet-orange-dark">
        Acceso sin contraseña
      </span>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-unimet-blue">
        Inicia sesión en RESIMET
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Usa tu cuenta de Google (institucional UNIMET o Gmail) o recibe un enlace de acceso directo
        en cualquier otro correo (Outlook, Yahoo, iCloud).
      </p>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
        >
          <strong>Modo vista previa:</strong> las variables de entorno de Supabase aún no están
          cargadas en este entorno. Cuando se configuren, ambos métodos quedarán activos al
          instante.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {magicLinkSent && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          Enviamos un enlace de acceso a <strong>{email.trim()}</strong>. Revisa tu bandeja de
          entrada (y la carpeta de spam) y haz clic en el botón para entrar.
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting || !isSupabaseConfigured}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.82-.07-1.64-.22-2.43H12v4.61h6.46a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.81Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.09A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.28a12 12 0 0 0 0 10.74l4.01-3.09Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.63l4.01 3.09c.94-2.84 3.59-4.95 6.71-4.95Z"
            />
          </svg>
          Continuar con Google
        </button>
      </div>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
          o con otro correo
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
        <div>
          <label htmlFor="magic-email" className="block text-sm font-medium text-slate-700">
            Correo electrónico
          </label>
          <input
            id="magic-email"
            type="email"
            required
            autoComplete="email"
            placeholder="nombre@correo.unimet.edu.ve"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting || !isSupabaseConfigured}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-unimet-blue focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !isSupabaseConfigured}
          className="w-full rounded-lg bg-unimet-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Enviando enlace…' : 'Recibir enlace por correo'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        ¿Solo quieres explorar residencias?{' '}
        <Link to="/catalogo" className="font-medium text-unimet-orange hover:underline">
          El catálogo es público y no requiere cuenta
        </Link>
        .
      </p>
    </section>
  );
}
