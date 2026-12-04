/**
 * Tarjeta de categoría de la Guía Caracas.
 * El contenido es un BORRADOR pendiente de validación con la DDBE.
 */
export default function CategoriaCard({ categoria, nota }) {
  const { slug, titulo, resumen, puntos } = categoria;

  return (
    <article
      id={slug}
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <h2 className="text-lg font-semibold text-unimet-blue">{titulo}</h2>
      <p className="mt-2 text-sm text-slate-600">{resumen}</p>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-700 marker:text-unimet-orange">
        {puntos.map((punto) => (
          <li key={punto}>{punto}</li>
        ))}
      </ul>
      <p className="mt-4 text-xs font-medium text-unimet-orange-dark">{nota}</p>
    </article>
  );
}
