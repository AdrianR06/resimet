/**
 * Lleva la vista al inicio de un elemento con scroll suave (o directo si la persona
 * pidió reducir el movimiento en su sistema). El margen superior lo da la clase
 * `scroll-mt-*` del elemento destino.
 */
export function desplazarA(elemento) {
  if (!elemento) return;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  elemento.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
}
