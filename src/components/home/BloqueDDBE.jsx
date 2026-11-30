import { Mail } from 'lucide-react';
import Button from '../ui/Button';
import MapaUnimet from '../MapaUnimet';

/*
 * Bloque de la Dirección de Desarrollo y Bienestar Estudiantil (DDBE) + mapa.
 * Escritorio: texto a la izquierda y mapa a la derecha. Móvil: uno debajo del otro
 * (primero la DDBE, luego el mapa).
 */
const AUTORIDADES = [
  { cargo: 'Dirección', nombre: 'Cledy Parejo' },
  { cargo: 'Gerencia de Atención Socioeconómica Estudiantil', nombre: 'Carelis Oropeza' },
  { cargo: 'Gerencia de Asesoramiento y Desarrollo Estudiantil', nombre: 'Vanessa Betancourt' },
];

export default function BloqueDDBE() {
  return (
    <section aria-labelledby="ddbe-titulo" className="mx-auto max-w-6xl px-4 py-section">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        <div>
          <h2 id="ddbe-titulo" className="text-h2">
            Dirección de Desarrollo y Bienestar Estudiantil
          </h2>
          <p className="mt-heading text-lead text-ink-muted">
            RESIMET es un programa de la DDBE de la Universidad Metropolitana.
          </p>

          <dl className="mt-content divide-y divide-line border-y border-line">
            {AUTORIDADES.map(({ cargo, nombre }) => (
              <div key={cargo} className="py-4">
                <dt className="text-sm text-ink-subtle">{cargo}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{nombre}</dd>
              </div>
            ))}
          </dl>

          <Button to="/contacto" variant="secondary" size="lg" icon={Mail} className="mt-8">
            Contáctanos
          </Button>
        </div>

        <MapaUnimet />
      </div>
    </section>
  );
}
