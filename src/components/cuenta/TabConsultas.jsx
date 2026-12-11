import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { metaEstadoGestion } from '../../lib/correos';
import Button from '../ui/Button';
import Card from '../ui/Card';

function firstOf(val) {
  return Array.isArray(val) ? val[0] : val;
}

export default function TabConsultas({ consultas }) {
  if (consultas.length === 0) {
    return (
      <Card className="entrada border border-line p-8 text-center">
        <MessageCircle
          aria-hidden="true"
          strokeWidth={1.5}
          className="mx-auto size-9 text-ink-subtle"
        />
        <h2 className="mt-3 text-h3 text-ink">No has enviado consultas todavía</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Desde la ficha de cualquier residencia en el catálogo puedes pulsar “Consultar” para
          escribirle directamente a RESIMET.
        </p>
        <div className="mt-5">
          <Button to="/catalogo" variant="secondary" icon={ArrowRight} iconPosition="end">
            Ir al catálogo
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="entrada space-y-3">
      {consultas.map((c) => {
        const u = firstOf(c.unidad);
        const estadoClave =
          c.estado_gestion || (c.estado === 'respondido' ? 'en_contacto' : 'pendiente_revision');
        const meta = metaEstadoGestion(estadoClave);

        return (
          <Card key={c.id} as="article" className="border border-line p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {c.ticket_codigo && (
                    <span className="rounded bg-unimet-blue px-2 py-0.5 font-mono text-xs font-bold text-white">
                      {c.ticket_codigo}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                  >
                    {meta.labelEstudiante}
                  </span>
                  {u && (
                    <Link
                      to={`/catalogo/${u.id}`}
                      className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue hover:underline"
                    >
                      {u.codigo}
                    </Link>
                  )}
                  <span className="text-xs text-ink-subtle">
                    {new Date(c.creado_en).toLocaleDateString('es-VE')}
                  </span>
                </div>

                <h3 className="mt-2 font-semibold text-ink">{c.asunto}</h3>
                {u?.titulo && <p className="text-xs text-ink-subtle">Residencia: {u.titulo}</p>}
                <p className="mt-2 text-sm text-ink-muted">{c.mensaje}</p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
