import { useState } from 'react';
import { CircleCheck, Plus, Search } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { TIPOS_UNIDAD } from '../../lib/postulacionValidation';
import { supabase } from '../../lib/supabase';

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

const BADGE_SOLICITUD = {
  activa: 'bg-unimet-blue-50 text-unimet-blue',
  atendida: 'bg-emerald-100 text-emerald-800',
  cerrada: 'bg-surface-strong text-ink-subtle',
};

function firstOf(val) {
  return Array.isArray(val) ? val[0] : val;
}

function labelTipo(value) {
  return TIPOS_UNIDAD.find((t) => t.value === value)?.label || value.replaceAll('_', ' ');
}

export default function TabSolicitudes({ solicitudes, zonas, userId, onRefrescar }) {
  const [zonaId, setZonaId] = useState('');
  const [presupuestoMax, setPresupuestoMax] = useState('');
  const [tipos, setTipos] = useState(['habitacion_individual']);
  const [comentarios, setComentarios] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cerrandoId, setCerrandoId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [exito, setExito] = useState(false);

  function toggleTipo(value) {
    setTipos((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));
  }

  async function handleCrear(event) {
    event.preventDefault();
    setErrorMsg('');
    setExito(false);

    if (tipos.length === 0) {
      setErrorMsg('Selecciona al menos un tipo de alojamiento deseado.');
      return;
    }

    if (
      presupuestoMax !== '' &&
      (Number.isNaN(Number(presupuestoMax)) || Number(presupuestoMax) <= 0)
    ) {
      setErrorMsg('Ingresa un presupuesto máximo válido mayor a 0 USD.');
      return;
    }

    if (!supabase) return;
    setEnviando(true);

    const { data: creada, error: solErr } = await supabase
      .from('solicitud_busqueda')
      .insert({
        estudiante_id: userId,
        zona_id: zonaId ? Number(zonaId) : null,
        presupuesto_max: presupuestoMax ? Number(presupuestoMax) : null,
        comentarios: comentarios.trim() || null,
      })
      .select('id')
      .single();

    if (solErr || !creada) {
      setEnviando(false);
      setErrorMsg(`No se pudo registrar tu solicitud: ${solErr?.message || 'error inesperado'}`);
      return;
    }

    const { error: tiposErr } = await supabase.from('solicitud_tipo_alojamiento').insert(
      tipos.map((tipo_unidad) => ({
        solicitud_id: creada.id,
        tipo_unidad,
      }))
    );

    setEnviando(false);
    if (tiposErr) {
      setErrorMsg(`Solicitud creada, pero falló guardar los tipos: ${tiposErr.message}`);
      return;
    }

    setZonaId('');
    setPresupuestoMax('');
    setTipos(['habitacion_individual']);
    setComentarios('');
    setExito(true);
    onRefrescar();
  }

  async function cerrarSolicitud(id) {
    if (!supabase) return;
    setCerrandoId(id);
    await supabase
      .from('solicitud_busqueda')
      .update({ estado: 'cerrada' })
      .eq('id', id)
      .eq('estudiante_id', userId);
    setCerrandoId(null);
    onRefrescar();
  }

  return (
    <div className="entrada grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Formulario de nueva solicitud */}
      <Card className="border border-line p-6">
        <h2 className="text-h3 text-unimet-blue">Registrar solicitud de búsqueda</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Cuéntale a la DDBE qué zona y presupuesto buscas. Esto ayuda a orientar nuevas ofertas de
          proveedores.
        </p>

        <form onSubmit={handleCrear} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sol-zona" className="mb-1.5 block text-sm font-semibold text-ink">
                Zona preferida
              </label>
              <select
                id="sol-zona"
                value={zonaId}
                onChange={(e) => setZonaId(e.target.value)}
                className={CAMPO}
              >
                <option value="">Cualquier zona cercana</option>
                {zonas.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sol-pres" className="mb-1.5 block text-sm font-semibold text-ink">
                Presupuesto máximo (USD/mes)
              </label>
              <input
                id="sol-pres"
                type="number"
                min="1"
                step="10"
                placeholder="Ej. 300"
                value={presupuestoMax}
                onChange={(e) => setPresupuestoMax(e.target.value)}
                className={CAMPO}
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-ink">
              Tipos de alojamiento deseados *
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIPOS_UNIDAD.map((t) => {
                const activo = tipos.includes(t.value);
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => toggleTipo(t.value)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activo
                        ? 'border-unimet-blue bg-unimet-blue text-white'
                        : 'border-line bg-white text-ink hover:border-unimet-blue'
                    }`}
                  >
                    {activo ? '✓ ' : ''}
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="sol-com" className="mb-1.5 block text-sm font-semibold text-ink">
              Comentarios adicionales (opcional)
            </label>
            <textarea
              id="sol-com"
              rows={3}
              maxLength={800}
              placeholder="Ej. Busco ingreso para el trimestre de enero, ideal con Wi-Fi y baño privado"
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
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
              Solicitud registrada correctamente.
            </p>
          )}

          <Button type="submit" variant="primary" icon={Plus} disabled={enviando} fullWidth>
            {enviando ? 'Registrando solicitud…' : 'Guardar solicitud de búsqueda'}
          </Button>
        </form>
      </Card>

      {/* Historial de solicitudes */}
      <div className="space-y-3">
        <h2 className="text-h3 text-unimet-blue">Tus solicitudes ({solicitudes.length})</h2>
        {solicitudes.length === 0 ? (
          <Card className="border border-line p-6 text-center text-sm text-ink-muted">
            <Search
              aria-hidden="true"
              strokeWidth={1.5}
              className="mx-auto size-8 text-ink-subtle"
            />
            <p className="mt-2">Todavía no has registrado ninguna solicitud de búsqueda.</p>
          </Card>
        ) : (
          solicitudes.map((s) => {
            const zona = firstOf(s.zona);
            const tiposGuardados = (s.solicitud_tipo_alojamiento || []).map((t) =>
              labelTipo(t.tipo_unidad)
            );
            return (
              <Card key={s.id} as="article" className="border border-line p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        BADGE_SOLICITUD[s.estado] || 'bg-surface-strong text-ink-muted'
                      }`}
                    >
                      {s.estado}
                    </span>
                    <span className="text-xs text-ink-subtle">
                      {new Date(s.creado_en).toLocaleDateString('es-VE')}
                    </span>
                  </div>

                  {s.estado === 'activa' && (
                    <button
                      type="button"
                      disabled={cerrandoId === s.id}
                      onClick={() => cerrarSolicitud(s.id)}
                      className="text-xs font-semibold text-ink-subtle hover:text-red-700"
                    >
                      Cerrar solicitud
                    </button>
                  )}
                </div>

                <p className="mt-2 font-semibold text-ink">
                  {zona?.nombre || 'Cualquier zona'}
                  {s.presupuesto_max ? ` · Hasta $${Number(s.presupuesto_max).toFixed(0)}/mes` : ''}
                </p>

                {tiposGuardados.length > 0 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Alojamiento: {tiposGuardados.join(', ')}
                  </p>
                )}

                {s.comentarios && <p className="mt-2 text-sm text-ink-muted">{s.comentarios}</p>}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
