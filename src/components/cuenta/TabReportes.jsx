import { useState } from 'react';
import { CircleCheck, Flag, ShieldAlert } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { supabase } from '../../lib/supabase';

const TIPOS_REPORTE = [
  { value: 'incumplimiento', label: 'Incumplimiento de condiciones ofrecidas' },
  { value: 'informacion_falsa', label: 'Información o fotos desactualizadas / falsas' },
  { value: 'trato_inadecuado', label: 'Trato inadecuado o problemas de convivencia' },
  { value: 'otro', label: 'Otra irregularidad' },
];

const BADGE_REPORTE = {
  nuevo: 'bg-unimet-orange-100 text-unimet-orange-ink',
  en_revision: 'bg-unimet-blue-50 text-unimet-blue',
  cerrado: 'bg-emerald-100 text-emerald-800',
};

const LABEL_ESTADO = {
  nuevo: 'Recibido',
  en_revision: 'En revisión',
  cerrado: 'Cerrado',
};

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function firstOf(val) {
  return Array.isArray(val) ? val[0] : val;
}

export default function TabReportes({ reportes, unidadesCatalogo, userId, onRefrescar }) {
  const [unidadId, setUnidadId] = useState('');
  const [tipo, setTipo] = useState('incumplimiento');
  const [descripcion, setDescripcion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [exito, setExito] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');
    setExito(false);

    if (!unidadId) {
      setErrorMsg('Selecciona la residencia sobre la cual deseas reportar.');
      return;
    }
    if (descripcion.trim().length < 15) {
      setErrorMsg(
        'Describe lo ocurrido con al menos 15 caracteres para ayudar al equipo de RESIMET.'
      );
      return;
    }
    if (!supabase) return;

    setEnviando(true);
    const { error } = await supabase.from('reporte').insert({
      estudiante_id: userId,
      unidad_id: unidadId,
      tipo,
      descripcion: descripcion.trim(),
      estado: 'nuevo',
    });

    setEnviando(false);
    if (error) {
      setErrorMsg(`No pudimos registrar el reporte: ${error.message}`);
      return;
    }

    setUnidadId('');
    setTipo('incumplimiento');
    setDescripcion('');
    setExito(true);
    onRefrescar();
  }

  return (
    <div className="entrada grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Card className="border border-line p-6">
        <h2 className="text-h3 text-unimet-blue">Reportar una irregularidad</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Los reportes son confidenciales y solo los revisa el personal autorizado de RESIMET.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="rep-unidad" className="mb-1.5 block text-sm font-semibold text-ink">
              Residencia involucrada *
            </label>
            <select
              id="rep-unidad"
              value={unidadId}
              onChange={(e) => setUnidadId(e.target.value)}
              className={CAMPO}
            >
              <option value="">Selecciona una unidad del catálogo…</option>
              {unidadesCatalogo.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.codigo} · {u.titulo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-tipo" className="mb-1.5 block text-sm font-semibold text-ink">
              Tipo de situación *
            </label>
            <select
              id="rep-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className={CAMPO}
            >
              {TIPOS_REPORTE.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-desc" className="mb-1.5 block text-sm font-semibold text-ink">
              Descripción de lo ocurrido *
            </label>
            <textarea
              id="rep-desc"
              rows={4}
              maxLength={2000}
              placeholder="Indica qué sucedió y cualquier detalle relevante para que RESIMET pueda dar seguimiento."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className={`${CAMPO} resize-y`}
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {errorMsg}
            </p>
          )}

          {exito && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
              Reporte enviado a RESIMET de forma confidencial.
            </p>
          )}

          <Button type="submit" variant="secondary" icon={Flag} disabled={enviando} fullWidth>
            {enviando ? 'Enviando reporte…' : 'Enviar reporte confidencial'}
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        <h2 className="text-h3 text-unimet-blue">Tus reportes ({reportes.length})</h2>
        {reportes.length === 0 ? (
          <Card className="border border-line p-6 text-center text-sm text-ink-muted">
            <ShieldAlert
              aria-hidden="true"
              strokeWidth={1.5}
              className="mx-auto size-8 text-ink-subtle"
            />
            <p className="mt-2">No has registrado ningún reporte.</p>
          </Card>
        ) : (
          reportes.map((r) => {
            const u = firstOf(r.unidad);
            const tipoLabel = TIPOS_REPORTE.find((t) => t.value === r.tipo)?.label || r.tipo;
            return (
              <Card key={r.id} as="article" className="border border-line p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      BADGE_REPORTE[r.estado] || 'bg-surface-strong text-ink-muted'
                    }`}
                  >
                    {LABEL_ESTADO[r.estado] || r.estado}
                  </span>
                  {u && (
                    <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                      {u.codigo}
                    </span>
                  )}
                  <span className="text-xs text-ink-subtle">
                    {new Date(r.creado_en).toLocaleDateString('es-VE')}
                  </span>
                </div>
                <p className="mt-2 font-semibold text-ink">{tipoLabel}</p>
                {u?.titulo && <p className="text-xs text-ink-subtle">{u.titulo}</p>}
                <p className="mt-2 text-sm text-ink-muted">{r.descripcion}</p>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
