/*
 * Título de sección: una etiqueta pequeña en naranja encima del título grande en azul.
 *
 * Props:
 *   eyebrow     → etiqueta pequeña (opcional). Ej.: "Catálogo"
 *   title       → título principal
 *   description → texto corto debajo (opcional)
 *   as          → etiqueta HTML del título: 'h1' en la cabecera de una página,
 *                 'h2' (por defecto) en las secciones internas.
 *   align       → 'left' (por defecto) o 'center'
 */
export default function SectionTitle({
  eyebrow,
  title,
  description,
  as: Heading = 'h2',
  align = 'left',
  className = '',
}) {
  const centered = align === 'center';
  const size = Heading === 'h1' ? 'text-h1' : 'text-h2';

  return (
    <header className={`max-w-prose ${centered ? 'mx-auto text-center' : ''} ${className}`}>
      {eyebrow && (
        <p className="mb-3 text-label font-semibold text-unimet-orange-ink uppercase">{eyebrow}</p>
      )}
      <Heading className={size}>{title}</Heading>
      {description && <p className="mt-heading text-lead text-ink-muted">{description}</p>}
    </header>
  );
}
