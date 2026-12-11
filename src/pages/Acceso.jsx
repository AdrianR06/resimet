import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleCheck, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const REDIRECT_STORAGE_KEY = 'resimet_post_auth_redirect';

function rutaRetornoSegura(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const limpia = raw.trim();
  if (!limpia.startsWith('/') || limpia.startsWith('//')) return '';
  return limpia;
}

const CAMPO =
  'mt-1.5 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30 disabled:bg-surface-strong';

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

  const [searchParams] = useSearchParams();
  const nextPath = rutaRetornoSegura(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!nextPath) return;
    try {
      sessionStorage.setItem(REDIRECT_STORAGE_KEY, nextPath);
    } catch {
      // Ignorar si el navegador restringe sessionStorage.
    }
  }, [nextPath]);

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
      <Card as="section" className="mx-auto max-w-md border border-line p-8 text-center">
        <p className="text-sm text-ink-muted">Verificando sesión…</p>
      </Card>
    );
  }

  if (user) {
    return (
      <Card as="section" className="entrada mx-auto max-w-md border border-line p-6 sm:p-8">
        <div className="flex items-center gap-2 text-emerald-700">
          <CircleCheck aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <span className="text-sm font-semibold">Sesión activa</span>
        </div>
        <h1 className="mt-3 text-h2 text-unimet-blue">Ya iniciaste sesión</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Conectado como <span className="font-semibold text-ink">{user.email}</span>.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          {nextPath && (
            <Button variant="primary" to={nextPath}>
              Volver a la residencia
            </Button>
          )}
          <Button variant={nextPath ? 'outline' : 'primary'} to="/cuenta" icon={UserRound}>
            Ir a Mi cuenta
          </Button>
          {isAdmin && (
            <Button variant="secondary" to="/admin" icon={ShieldCheck}>
              Panel DDBE
            </Button>
          )}
          <Button variant="outline" onClick={signOut} icon={LogOut}>
            Cerrar sesión
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card as="section" className="entrada mx-auto max-w-md border border-line p-6 sm:p-8">
      <h1 className="text-h2 text-unimet-blue">Inicia sesión en RESIMET</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Usa tu cuenta de Google (institucional UNIMET o Gmail) o recibe un enlace de acceso directo
        en cualquier otro correo (Outlook, Yahoo, iCloud).
      </p>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mt-4 rounded-control border border-unimet-orange-100 bg-unimet-orange-50 p-3.5 text-xs text-ink"
        >
          <strong className="text-unimet-orange-ink">Modo vista previa:</strong> las variables de
          entorno de Supabase aún no están cargadas en este entorno.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {magicLinkSent && (
        <div
          role="status"
          className="mt-4 rounded-control border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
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
          className="flex min-h-11 w-full items-center justify-center gap-3 rounded-control border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-soft transition-colors hover:border-unimet-blue/40 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
        <div className="h-px flex-1 bg-line" />
        <span className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
          o con otro correo
        </span>
        <div className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
        <div>
          <label htmlFor="magic-email" className="block text-sm font-semibold text-ink">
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
            className={CAMPO}
          />
        </div>

        <Button
          type="submit"
          variant="secondary"
          icon={Mail}
          fullWidth
          disabled={submitting || !isSupabaseConfigured}
        >
          {submitting ? 'Enviando enlace…' : 'Recibir enlace por correo'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-subtle">
        ¿Solo quieres explorar residencias?{' '}
        <Link to="/catalogo" className="font-semibold text-unimet-orange-ink hover:underline">
          El catálogo es público y no requiere cuenta
        </Link>
        .
      </p>
    </Card>
  );
}
