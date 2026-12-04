import CategoriaCard from '../components/CategoriaCard';
import { CATEGORIAS, AVISO_BORRADOR, NOTA_TARJETA, SECCION } from '../data/guiaCaracas';

export default function Guia() {
  return (
    <section>
      <header className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-unimet-blue">{SECCION.nombre}</h1>
        <p className="mt-3 text-slate-600">
          Orientación para estudiantes foráneos sobre lugares, transporte, seguridad y actividades
          en Caracas. Página estática; contenido pendiente de validación con la DDBE.
        </p>
      </header>

      <p
        role="note"
        className="mt-6 rounded-xl border border-unimet-orange/30 bg-unimet-orange/10 px-4 py-3 text-sm text-unimet-orange-dark"
      >
        {AVISO_BORRADOR}
      </p>

      <nav aria-label="Categorías de la guía" className="mt-6 flex flex-wrap gap-2">
        {CATEGORIAS.map((c) => (
          <a
            key={c.slug}
            href={`#${c.slug}`}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-unimet-orange hover:text-unimet-blue"
          >
            {c.titulo}
          </a>
        ))}
      </nav>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {CATEGORIAS.map((categoria) => (
          <CategoriaCard key={categoria.id} categoria={categoria} nota={NOTA_TARJETA} />
        ))}
      </div>
    </section>
  );
}
