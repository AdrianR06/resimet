import { BookOpen } from 'lucide-react';
import Button from '../ui/Button';

/*
 * Invitación corta a la guía "¿Cómo elegir mi residencia?" (/recomendaciones).
 * Franja en gris cálido para separarla de las destacadas sin decoración extra.
 */
export default function InvitacionGuia() {
  return (
    <section aria-labelledby="guia-titulo" className="bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-panel md:flex-row md:items-center md:justify-between md:gap-10">
        <div className="max-w-prose">
          <h2 id="guia-titulo" className="text-h2">
            ¿Cómo elegir mi residencia?
          </h2>
          <p className="mt-heading text-lead text-ink-muted">
            Si aún no sabes por dónde empezar, revisa nuestros seis consejos sobre zona, transporte,
            seguridad, costo, servicios y condiciones.
          </p>
        </div>
        <Button
          to="/recomendaciones"
          variant="secondary"
          size="lg"
          icon={BookOpen}
          className="shrink-0"
        >
          Ver la guía
        </Button>
      </div>
    </section>
  );
}
