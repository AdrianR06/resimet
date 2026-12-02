import { useState } from 'react';
import { supabase } from '../../lib/supabase';

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function TabBandejas({ mensajes, consultas, onRefrescar }) {
  const [procesandoKey, setProcesandoKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  async function marcarRespondido(tabla, id) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoKey(`${tabla}-${id}`);

    const { error } = await supabase.from(tabla).update({ estado: 'respondido' }).eq('id', id);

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
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Bandeja 1: Mensajes de contacto general */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-unimet-blue">
          Mensajes de contacto general ({mensajes.length})
        </h2>
        {mensajes.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            No hay mensajes de contacto recibidos todavía.
          </p>
        ) : (
          mensajes.map((m) => (
            <article
              key={m.id}
              className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        m.estado === 'nuevo'
                          ? 'bg-unimet-orange/15 text-unimet-orange-dark'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.estado}
                    </span>
                    <span className="text-xs text-slate-500">
                      {m.tipo_remitente} · {new Date(m.creado_en).toLocaleDateString('es-VE')}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-unimet-blue">{m.asunto}</h3>
                  <p className="text-xs text-slate-600">
                    De: <strong>{m.nombre}</strong> ({m.correo})
                  </p>
                  <p className="mt-2 text-slate-700">{m.mensaje}</p>
                </div>

                {m.estado === 'nuevo' && (
                  <button
                    type="button"
                    disabled={procesandoKey === `mensaje_contacto-${m.id}`}
                    onClick={() => marcarRespondido('mensaje_contacto', m.id)}
                    className="rounded-lg bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-unimet-blue-dark disabled:opacity-50"
                  >
                    Marcar respondido
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </section>

      {/* Bandeja 2: Consultas de estudiantes */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-unimet-blue">
          Consultas de estudiantes ({consultas.length})
        </h2>
        {consultas.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            No hay consultas de estudiantes recibidas todavía.
          </p>
        ) : (
          consultas.map((c) => {
            const est = firstOf(c.estudiante);
            const uni = firstOf(c.unidad);
            return (
              <article
                key={c.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          c.estado === 'nuevo'
                            ? 'bg-unimet-orange/15 text-unimet-orange-dark'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {c.estado}
                      </span>
                      {uni && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                          {uni.codigo}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        {new Date(c.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <h3 className="mt-1 font-bold text-unimet-blue">{c.asunto}</h3>
                    <p className="text-xs text-slate-600">
                      Estudiante:{' '}
                      <strong>
                        {est ? `${est.nombres} ${est.apellidos}` : 'Perfil pendiente'}
                      </strong>
                      {est?.carnet ? ` · Carnet ${est.carnet}` : ''}
                      {uni?.titulo ? ` · Sobre: ${uni.titulo}` : ''}
                    </p>
                    <p className="mt-2 text-slate-700">{c.mensaje}</p>
                  </div>

                  {c.estado === 'nuevo' && (
                    <button
                      type="button"
                      disabled={procesandoKey === `consulta-${c.id}`}
                      onClick={() => marcarRespondido('consulta', c.id)}
                      className="rounded-lg bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-unimet-blue-dark disabled:opacity-50"
                    >
                      Marcar respondido
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
