import { useState } from 'react';
import { Check, Flag, Mail, MessageSquare, Save, Send, StickyNote } from 'lucide-react';
import { ESTADOS_GESTION_CONSULTA, metaEstadoGestion } from '../../lib/correos';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import ModalCorreoResidente from './ModalCorreoResidente';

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
  const [modalConsultaId, setModalConsultaId] = useState(null);
  const [notasEditables, setNotasEditables] = useState({});
  const [notaAbiertaId, setNotaAbiertaId] = useState(null);
  const [avisoCupo, setAvisoCupo] = useState(null); // { consultaId, unidadId, codigo, cupos }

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

  async function cambiarEstadoGestionConsulta(consulta, nuevoEstadoGestion) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoKey(`consulta-gestion-${consulta.id}`);

    const estadoBase = nuevoEstadoGestion === 'pendiente_revision' ? 'nuevo' : 'respondido';
    const { error } = await supabase
      .from('consulta')
      .update({ estado_gestion: nuevoEstadoGestion, estado: estadoBase })
      .eq('id', consulta.id);

    setProcesandoKey(null);
    if (error) {
      setErrorMsg(`No se pudo actualizar el estado de la solicitud: ${error.message}`);
      return;
    }

    const uni = firstOf(consulta.unidad);
    if (
      nuevoEstadoGestion === 'concretada' &&
      uni?.id &&
      typeof uni.cupos_disponibles === 'number' &&
      uni.cupos_disponibles > 0
    ) {
      setAvisoCupo({
        consultaId: consulta.id,
        unidadId: uni.id,
        codigo: uni.codigo,
        cupos: uni.cupos_disponibles,
      });
    } else if (avisoCupo?.consultaId === consulta.id) {
      setAvisoCupo(null);
    }

    onRefrescar();
  }

  async function handleDescontarCupo() {
    if (!supabase || !avisoCupo) return;
    setErrorMsg('');
    setProcesandoKey(`cupo-${avisoCupo.consultaId}`);

    const nuevoCupo = Math.max(0, avisoCupo.cupos - 1);
    const { error } = await supabase.rpc('actualizar_cupos_unidad', {
      p_unidad_id: avisoCupo.unidadId,
      p_cupos: nuevoCupo,
    });

    setProcesandoKey(null);
    if (error) {
      setErrorMsg(`No se pudo descontar el cupo de ${avisoCupo.codigo}: ${error.message}`);
      return;
    }
    setAvisoCupo(null);
    onRefrescar();
  }

  async function guardarNotaInterna(consultaId) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoKey(`nota-${consultaId}`);
    const texto = (notasEditables[consultaId] ?? '').trim();

    const { error } = await supabase
      .from('consulta')
      .update({ notas_internas: texto || null })
      .eq('id', consultaId);

    setProcesandoKey(null);
    if (error) {
      setErrorMsg(`No se pudo guardar la nota interna: ${error.message}`);
      return;
    }
    setNotaAbiertaId(null);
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

      {/* Bandeja 3: Data Residentes — Solicitudes de residencia y consultas */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-unimet-blue">
          <MessageSquare aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <h2 className="text-h3 text-unimet-blue">
            Data Residentes · Solicitudes y consultas ({consultas.length})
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
            const estadoActual =
              c.estado_gestion ||
              (c.estado === 'respondido' ? 'en_contacto' : 'pendiente_revision');
            const metaGestion = metaEstadoGestion(estadoActual);
            const editandoNota = notaAbiertaId === c.id;
            const mostrarDescuentoCupo = avisoCupo?.consultaId === c.id;

            return (
              <Card key={c.id} as="article" className="space-y-3 border border-line p-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {c.ticket_codigo && (
                        <span className="rounded bg-unimet-blue px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {c.ticket_codigo}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${metaGestion.badge}`}
                      >
                        {metaGestion.label}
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
                      {typeof uni?.cupos_disponibles === 'number'
                        ? ` · Cupos actuales: ${uni.cupos_disponibles}`
                        : ''}
                    </p>
                    <p className="mt-2 text-ink-muted">{c.mensaje}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Estado de gestión para ${c.ticket_codigo || `solicitud ${c.id}`}`}
                      value={estadoActual}
                      disabled={procesandoKey === `consulta-gestion-${c.id}`}
                      onChange={(e) => cambiarEstadoGestionConsulta(c, e.target.value)}
                      className="campo-select min-h-9 rounded-control border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink focus-visible:border-unimet-blue focus-visible:outline-none"
                    >
                      {ESTADOS_GESTION_CONSULTA.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setModalConsultaId(c.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-unimet-blue px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark"
                    >
                      <Send aria-hidden="true" className="size-3.5" />
                      Gestionar / Enviar correo
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (editandoNota) {
                          setNotaAbiertaId(null);
                        } else {
                          setNotasEditables((prev) => ({
                            ...prev,
                            [c.id]: c.notas_internas || '',
                          }));
                          setNotaAbiertaId(c.id);
                        }
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
                    >
                      <StickyNote aria-hidden="true" className="size-3.5" />
                      {c.notas_internas ? 'Editar nota' : 'Nota interna'}
                    </button>
                  </div>
                </div>

                {/* Confirmación para descontar cupo al marcar como Concretada */}
                {mostrarDescuentoCupo && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
                  >
                    <span>
                      Marcaste esta solicitud como <strong>Concretada</strong>. ¿Deseas descontar 1
                      cupo disponible de <strong>{avisoCupo.codigo}</strong> (pasará de{' '}
                      {avisoCupo.cupos} a {Math.max(0, avisoCupo.cupos - 1)})?
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={procesandoKey === `cupo-${c.id}`}
                        onClick={handleDescontarCupo}
                        className="rounded-control bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Sí, descontar 1 cupo
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvisoCupo(null)}
                        className="rounded-control border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        Ahora no
                      </button>
                    </div>
                  </div>
                )}

                {/* Vista o edición de notas internas DDBE */}
                {!editandoNota && c.notas_internas && (
                  <p className="rounded-control border border-line bg-surface px-3 py-2 text-xs text-ink-muted">
                    <strong className="text-unimet-blue">Nota interna DDBE:</strong>{' '}
                    {c.notas_internas}
                  </p>
                )}

                {editandoNota && (
                  <div className="space-y-2 rounded-control border border-unimet-blue-100 bg-unimet-blue-50/40 p-3">
                    <label
                      htmlFor={`nota-consulta-${c.id}`}
                      className="block text-xs font-semibold text-unimet-blue"
                    >
                      Notas internas de seguimiento (solo visibles para el equipo DDBE)
                    </label>
                    <textarea
                      id={`nota-consulta-${c.id}`}
                      rows={2}
                      value={notasEditables[c.id] ?? ''}
                      onChange={(e) =>
                        setNotasEditables((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      placeholder="Ej. Se enviaron datos del proveedor; visita pautada para el viernes."
                      className="w-full rounded-control border border-line bg-white px-3 py-2 text-xs text-ink focus:border-unimet-blue focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={procesandoKey === `nota-${c.id}`}
                        onClick={() => guardarNotaInterna(c.id)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-control bg-unimet-blue px-3 py-1 text-xs font-semibold text-white hover:bg-unimet-blue-dark disabled:opacity-50"
                      >
                        <Save aria-hidden="true" className="size-3.5" />
                        Guardar nota
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotaAbiertaId(null)}
                        className="min-h-8 rounded-control border border-line bg-white px-3 py-1 text-xs font-semibold text-ink hover:bg-surface"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </section>

      {modalConsultaId !== null && (
        <ModalCorreoResidente
          consultaId={modalConsultaId}
          onClose={() => setModalConsultaId(null)}
          onEnviado={onRefrescar}
        />
      )}
    </div>
  );
}
