import Button from './ui/Button';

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
          {/* Botón estándar: texto oscuro sobre naranja (el blanco no alcanza contraste AA). */}
          <Button to={actionTo}>{actionLabel}</Button>
        </div>
      )}
    </section>
  );
}
