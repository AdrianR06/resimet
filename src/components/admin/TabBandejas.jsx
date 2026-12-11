import { useState } from 'react';
import { Check, Flag, Mail, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';

const LABEL_TIPO_REPORTE = {
  incumplimiento: 'Incumplimiento de condiciones',
  informacion_falsa: 'Información o fotos desactualizadas',
  trato_inadecuado: 'Trato inadecuado / convivencia',
  otro: 'Otra irregularidad',
};

const BADGE_REPORTE = {
  nuevo: 'bg-red-100 text-red-800',
  en_revision: 'bg-unimet-blue-50 text-unimet-blue',
  cerrado: 'bg-emerald-100 text-emerald-800',
};

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function TabBandejas({
  mensajes,
  consultas,
  reportes = [],
  correosPorEstudiante = {},
  onRefrescar,
}) {
  const [procesandoKey, setProcesandoKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function cambiarEstado(tabla, id, nuevoEstado) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoKey(`${tabla}-${id}`);

    const { error } = await supabase.from(tabla).update({ estado: nuevoEstado }).eq('id', id);

    setProcesandoKey(null);
    if (error) {
      setErrorMsg(`No se pudo actualizar el estado: ${error.message}`);
      return;
    }
    onRefrescar();
  }

  return (
    <div className="space-y-8">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Bandeja 1: Reportes confidenciales */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-unimet-blue">
          <Flag aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-red-700" />
          <h2 className="text-h3 text-unimet-blue">Reportes confidenciales ({reportes.length})</h2>
        </div>

        {reportes.length === 0 ? (
          <Card className="border border-line p-5 text-sm text-ink-muted">
            No hay reportes de irregularidades registrados todavía.
          </Card>
        ) : (
          reportes.map((r) => {
            const est = firstOf(r.estudiante);
            const uni = firstOf(r.unidad);
            const correoEst = r.estudiante_id ? correosPorEstudiante[r.estudiante_id] : null;
            const busy = procesandoKey === `reporte-${r.id}`;
            return (
              <Card key={r.id} as="article" className="border border-line p-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          BADGE_REPORTE[r.estado] || 'bg-surface-strong text-ink-muted'
                        }`}
                      >
                        {r.estado.replace('_', ' ')}
                      </span>
                      {uni && (
                        <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                          {uni.codigo}
                        </span>
                      )}
                      <span className="text-xs text-ink-subtle">
                        {new Date(r.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-bold text-unimet-blue">
                      {LABEL_TIPO_REPORTE[r.tipo] || r.tipo}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Reportado por:{' '}
                      <strong className="text-ink">
                        {est ? `${est.nombres} ${est.apellidos}` : 'Estudiante'}
                      </strong>
                      {est?.carnet ? ` · Carnet ${est.carnet}` : ''}
                      {correoEst && (
                        <>
                          {' · '}
                          <a
                            href={`mailto:${correoEst}`}
                            className="font-semibold text-unimet-blue underline hover:text-unimet-orange-ink"
                          >
                            {correoEst}
                          </a>
                        </>
                      )}
                      {uni?.titulo ? ` · Unidad: ${uni.titulo}` : ''}
                    </p>
                    <p className="mt-2 text-ink-muted">{r.descripcion}</p>
                  </div>

                  {r.estado !== 'cerrado' && (
                    <div className="flex flex-wrap gap-2">
                      {r.estado === 'nuevo' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => cambiarEstado('reporte', r.id, 'en_revision')}
                          className="min-h-9 rounded-control border border-unimet-blue px-3 py-1.5 text-xs font-semibold text-unimet-blue transition-colors hover:bg-unimet-blue-50 disabled:opacity-50"
                        >
                          Marcar en revisión
                        </button>
                      )}
                      {r.estado === 'en_revision' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => cambiarEstado('reporte', r.id, 'cerrado')}
                          className="inline-flex min-h-9 items-center gap-1 rounded-control bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark disabled:opacity-50"
                        >
                          <Check aria-hidden="true" className="size-3.5" />
                          Cerrar reporte
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </section>

      {/* Bandeja 2: Mensajes de contacto general */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-unimet-blue">
          <Mail aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <h2 className="text-h3 text-unimet-blue">
            Mensajes de contacto general ({mensajes.length})
          </h2>
        </div>

        {mensajes.length === 0 ? (
          <Card className="border border-line p-5 text-sm text-ink-muted">
            No hay mensajes de contacto recibidos todavía.
          </Card>
        ) : (
          mensajes.map((m) => (
            <Card key={m.id} as="article" className="border border-line p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        m.estado === 'nuevo'
                          ? 'bg-unimet-orange-100 text-unimet-orange-ink'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.estado}
                    </span>
                    <span className="text-xs text-ink-subtle">
                      {m.tipo_remitente} · {new Date(m.creado_en).toLocaleDateString('es-VE')}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-bold text-unimet-blue">{m.asunto}</h3>
                  <p className="text-xs text-ink-muted">
                    De: <strong className="text-ink">{m.nombre}</strong> (
                    <a
                      href={`mailto:${m.correo}`}
                      className="font-semibold text-unimet-blue underline hover:text-unimet-orange-ink"
                    >
                      {m.correo}
                    </a>
                    )
                  </p>
                  <p className="mt-2 text-ink-muted">{m.mensaje}</p>
                </div>

                {m.estado === 'nuevo' && (
                  <button
                    type="button"
                    disabled={procesandoKey === `mensaje_contacto-${m.id}`}
                    onClick={() => cambiarEstado('mensaje_contacto', m.id, 'respondido')}
                    className="inline-flex min-h-9 items-center gap-1 rounded-control bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark disabled:opacity-50"
                  >
                    <Check aria-hidden="true" className="size-3.5" />
                    Marcar respondido
                  </button>
                )}
              </div>
            </Card>
          ))
        )}
      </section>

      {/* Bandeja 3: Consultas de estudiantes */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-unimet-blue">
          <MessageSquare aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <h2 className="text-h3 text-unimet-blue">
            Solicitudes de residencia y consultas ({consultas.length})
          </h2>
        </div>

        {consultas.length === 0 ? (
          <Card className="border border-line p-5 text-sm text-ink-muted">
            No hay consultas de estudiantes recibidas todavía.
          </Card>
        ) : (
          consultas.map((c) => {
            const est = firstOf(c.estudiante);
            const uni = firstOf(c.unidad);
            const correoEst = c.estudiante_id ? correosPorEstudiante[c.estudiante_id] : null;
            const esSolicitudResidencia = (c.asunto || '')
              .toLowerCase()
              .startsWith('solicitud de residencia');
            return (
              <Card key={c.id} as="article" className="border border-line p-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          c.estado === 'nuevo'
                            ? 'bg-unimet-orange-100 text-unimet-orange-ink'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {c.estado}
                      </span>
                      {esSolicitudResidencia && (
                        <span className="rounded-full bg-unimet-blue-50 px-2.5 py-0.5 text-xs font-semibold text-unimet-blue">
                          Solicitud de residencia
                        </span>
                      )}
                      {uni && (
                        <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                          {uni.codigo}
                        </span>
                      )}
                      <span className="text-xs text-ink-subtle">
                        {new Date(c.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-bold text-unimet-blue">{c.asunto}</h3>
                    <p className="text-xs text-ink-muted">
                      Estudiante:{' '}
                      <strong className="text-ink">
                        {est ? `${est.nombres} ${est.apellidos}` : 'Perfil pendiente'}
                      </strong>
                      {est?.carnet ? ` · Carnet ${est.carnet}` : ''}
                      {correoEst && (
                        <>
                          {' · '}
                          <a
                            href={`mailto:${correoEst}`}
                            className="font-semibold text-unimet-blue underline hover:text-unimet-orange-ink"
                          >
                            {correoEst}
                          </a>
                        </>
                      )}
                      {uni?.titulo ? ` · Sobre: ${uni.titulo}` : ''}
                    </p>
                    <p className="mt-2 text-ink-muted">{c.mensaje}</p>
                  </div>

                  {c.estado === 'nuevo' && (
                    <button
                      type="button"
                      disabled={procesandoKey === `consulta-${c.id}`}
                      onClick={() => cambiarEstado('consulta', c.id, 'respondido')}
                      className="inline-flex min-h-9 items-center gap-1 rounded-control bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark disabled:opacity-50"
                    >
                      <Check aria-hidden="true" className="size-3.5" />
                      Marcar respondido
                    </button>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </section>
    </div>
  );
}
