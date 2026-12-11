import { useState } from 'react';
import { ArrowDown, ArrowUp, CircleCheck, Plus, Search, X } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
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

function normalizarPresupuesto(raw) {
  const limpio = String(raw ?? '')
    .trim()
    .replace(/[$\s]/g, '')
    .replace(',', '.');
  if (!limpio) return { vacio: true, valor: null };
  const numero = Number(limpio);
  if (!Number.isFinite(numero) || numero <= 0 || numero > 999999) {
    return { vacio: false, invalido: true, valor: null };
  }
  return { vacio: false, invalido: false, valor: Math.round(numero * 100) / 100 };
}

function zonasOrdenadasDeSolicitud(s) {
  const preferidas = [...(s.solicitud_zona_preferida || [])]
    .sort((a, b) => a.prioridad - b.prioridad)
    .map((item) => ({
      prioridad: item.prioridad,
      nombre: firstOf(item.zona)?.nombre,
    }))
    .filter((item) => Boolean(item.nombre));

  if (preferidas.length > 0) return preferidas;
  const unica = firstOf(s.zona);
  return unica?.nombre ? [{ prioridad: 1, nombre: unica.nombre }] : [];
}

export default function TabSolicitudes({ solicitudes, zonas, userId, onRefrescar }) {
  const [zonaSeleccionada, setZonaSeleccionada] = useState('');
  const [zonasPrioridad, setZonasPrioridad] = useState([]); // array de zona.id en orden de prioridad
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

  function agregarZonaPrioridad() {
    if (!zonaSeleccionada) return;
    const idNum = Number(zonaSeleccionada);
    if (zonasPrioridad.includes(idNum)) {
      setZonaSeleccionada('');
      return;
    }
    setZonasPrioridad((prev) => [...prev, idNum]);
    setZonaSeleccionada('');
  }

  function moverZona(index, delta) {
    const destino = index + delta;
    if (destino < 0 || destino >= zonasPrioridad.length) return;
    setZonasPrioridad((prev) => {
      const copia = [...prev];
      [copia[index], copia[destino]] = [copia[destino], copia[index]];
      return copia;
    });
  }

  function quitarZona(idNum) {
    setZonasPrioridad((prev) => prev.filter((id) => id !== idNum));
  }

  async function handleCrear(event) {
    event.preventDefault();
    setErrorMsg('');
    setExito(false);

    if (tipos.length === 0) {
      setErrorMsg('Selecciona al menos un tipo de alojamiento deseado.');
      return;
    }

    const pres = normalizarPresupuesto(presupuestoMax);
    if (pres.invalido) {
      setErrorMsg('Ingresa un presupuesto máximo válido en USD (por ejemplo: 300 o 250.50).');
      return;
    }

    if (!supabase) return;
    setEnviando(true);

    // Si el usuario eligió una zona en el selector y olvidó pulsar "+ Agregar", incluirla automáticamente
    const zonasFinales =
      zonaSeleccionada && !zonasPrioridad.includes(Number(zonaSeleccionada))
        ? [...zonasPrioridad, Number(zonaSeleccionada)]
        : zonasPrioridad;

    const { data: creada, error: solErr } = await supabase
      .from('solicitud_busqueda')
      .insert({
        estudiante_id: userId,
        zona_id: zonasFinales.length > 0 ? zonasFinales[0] : null,
        presupuesto_max: pres.valor,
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

    if (tiposErr) {
      setEnviando(false);
      setErrorMsg(`Solicitud creada, pero falló guardar los tipos: ${tiposErr.message}`);
      return;
    }

    if (zonasFinales.length > 0) {
      const { error: zonasErr } = await supabase.from('solicitud_zona_preferida').insert(
        zonasFinales.map((zona_id, idx) => ({
          solicitud_id: creada.id,
          zona_id,
          prioridad: idx + 1,
        }))
      );
      // Si la tabla todavía no existe en BD remota, la prioridad 1 ya quedó guardada en zona_id
      if (zonasErr && !String(zonasErr.message || '').includes('solicitud_zona_preferida')) {
        setEnviando(false);
        setErrorMsg(
          `Solicitud creada, pero falló guardar las zonas por prioridad: ${zonasErr.message}`
        );
        return;
      }
    }

    setEnviando(false);
    setZonaSeleccionada('');
    setZonasPrioridad([]);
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

  const zonasDisponibles = zonas.filter((z) => !zonasPrioridad.includes(z.id));

  return (
    <div className="entrada grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Formulario de nueva solicitud */}
      <Card className="border border-line p-6">
        <h2 className="text-h3 text-unimet-blue">Registrar solicitud de búsqueda</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Cuéntale a RESIMET qué zonas prefieres (en orden de prioridad) y cuál es tu presupuesto.
          Esto ayuda a orientar nuevas ofertas de proveedores.
        </p>

        <form onSubmit={handleCrear} className="mt-5 space-y-4" noValidate>
          {/* Zonas preferidas por prioridad */}
          <div>
            <label htmlFor="sol-zona" className="mb-1.5 block text-sm font-semibold text-ink">
              Zonas preferidas por orden de prioridad
              <AyudaCampo
                titulo="Zonas por prioridad"
                ejemplos={[
                  '1.ª prioridad: Terrazas del Ávila',
                  '2.ª prioridad: La Urbina',
                  '3.ª prioridad: Los Dos Caminos',
                ]}
                nota="Puedes agregar varias zonas y reordenarlas con las flechas. Si no agregas ninguna, se considera cualquier zona cercana."
              />
            </label>

            <div className="flex gap-2">
              <select
                id="sol-zona"
                value={zonaSeleccionada}
                onChange={(e) => setZonaSeleccionada(e.target.value)}
                className={`campo-select ${CAMPO}`}
              >
                <option value="">
                  {zonasPrioridad.length === 0
                    ? 'Selecciona una zona (o deja abierto)…'
                    : 'Agregar otra zona…'}
                </option>
                {zonasDisponibles.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={agregarZonaPrioridad}
                disabled={!zonaSeleccionada}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control border border-unimet-blue bg-white px-3.5 text-xs font-semibold text-unimet-blue transition-colors hover:bg-unimet-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus aria-hidden="true" className="size-4" />
                Agregar
              </button>
            </div>

            {zonasPrioridad.length > 0 && (
              <ol
                className="mt-2.5 space-y-1.5"
                aria-label="Zonas seleccionadas en orden de prioridad"
              >
                {zonasPrioridad.map((zId, idx) => {
                  const zObj = zonas.find((z) => z.id === zId);
                  return (
                    <li
                      key={zId}
                      className="flex items-center justify-between gap-2 rounded-control border border-unimet-blue-100 bg-unimet-blue-50/70 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-unimet-blue font-mono text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        {zObj?.nombre || `Zona #${zId}`}
                      </span>
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moverZona(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Subir prioridad de ${zObj?.nombre}`}
                          className="rounded p-1 text-ink-muted hover:bg-white hover:text-unimet-blue disabled:opacity-30"
                        >
                          <ArrowUp aria-hidden="true" className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moverZona(idx, 1)}
                          disabled={idx === zonasPrioridad.length - 1}
                          aria-label={`Bajar prioridad de ${zObj?.nombre}`}
                          className="rounded p-1 text-ink-muted hover:bg-white hover:text-unimet-blue disabled:opacity-30"
                        >
                          <ArrowDown aria-hidden="true" className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => quitarZona(zId)}
                          aria-label={`Quitar ${zObj?.nombre}`}
                          className="rounded p-1 text-ink-muted hover:bg-red-50 hover:text-red-700"
                        >
                          <X aria-hidden="true" className="size-3.5" />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <div>
            <label htmlFor="sol-pres" className="mb-1.5 block text-sm font-semibold text-ink">
              Presupuesto máximo (USD/mes)
              <AyudaCampo
                titulo="Presupuesto mensual"
                ejemplos={['250', '300', '450']}
                nota="Indica el monto aproximado mensual en dólares (puedes usar decimales como 280.50 o dejarlo vacío si es flexible)."
              />
            </label>
            <input
              id="sol-pres"
              type="text"
              inputMode="decimal"
              placeholder="Ej. 300"
              value={presupuestoMax}
              onChange={(e) => setPresupuestoMax(e.target.value)}
              className={CAMPO}
            />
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
              <AyudaCampo
                titulo="Comentarios útiles"
                ejemplos={[
                  'Busco ingreso para el trimestre de enero, ideal con Wi-Fi estable y baño privado.',
                  'Necesito cercanía a transporte directo hacia la UNIMET.',
                ]}
              />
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
              Solicitud registrada correctamente en RESIMET.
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
            const zonasOrd = zonasOrdenadasDeSolicitud(s);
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

                <div className="mt-2">
                  {zonasOrd.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {zonasOrd.map((z) => (
                        <span
                          key={`${s.id}-z-${z.prioridad}`}
                          className="inline-flex items-center gap-1 rounded-full bg-surface-strong px-2.5 py-0.5 text-xs font-semibold text-ink"
                        >
                          <span className="text-unimet-blue">#{z.prioridad}</span>
                          {z.nombre}
                        </span>
                      ))}
                      {s.presupuesto_max && (
                        <span className="text-sm font-semibold text-unimet-blue">
                          · Hasta ${Number(s.presupuesto_max).toFixed(0)}/mes
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="font-semibold text-ink">
                      Cualquier zona
                      {s.presupuesto_max
                        ? ` · Hasta $${Number(s.presupuesto_max).toFixed(0)}/mes`
                        : ''}
                    </p>
                  )}
                </div>

                {tiposGuardados.length > 0 && (
                  <p className="mt-1.5 text-xs text-ink-muted">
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
