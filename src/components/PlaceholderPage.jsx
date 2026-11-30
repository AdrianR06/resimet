import { Link } from 'react-router-dom';

/**
 * Pantalla provisional reutilizable mientras se construye cada módulo.
 * Permite verificar el enrutamiento desde el primer despliegue en Vercel.
 */
export default function PlaceholderPage({ title, description, badge, actionTo, actionLabel }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
      {badge && (
        <span className="inline-block rounded-full bg-unimet-orange/10 px-3 py-1 text-xs font-semibold text-unimet-orange-dark">
          {badge}
        </span>
      )}
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-unimet-blue">{title}</h1>
      <p className="mt-3 max-w-2xl text-slate-600">{description}</p>
      {actionTo && actionLabel && (
        <div className="mt-6">
          <Link
            to={actionTo}
            className="inline-flex items-center rounded-lg bg-unimet-orange px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-orange-dark"
          >
            {actionLabel}
          </Link>
        </div>
      )}
    </section>
  );
}
