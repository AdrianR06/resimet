/*
 * Tarjeta base: superficie blanca, borde redondeado de 16 px y sombra muy suave.
 * Úsala para agrupar contenido (contacto, documentos, consejos…).
 * Para las residencias usa <ResidenceCard>, que ya está construida sobre las mismas reglas.
 *
 *   <Card className="p-6">…</Card>
 *   <Card as="article">…</Card>
 */
export default function Card({ as = 'div', className = '', children, ...props }) {
  const Tag = as;
  return (
    <Tag className={`rounded-card bg-white shadow-soft ${className}`} {...props}>
      {children}
    </Tag>
  );
}
