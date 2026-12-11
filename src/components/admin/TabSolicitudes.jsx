import { useState } from 'react';
import Card from '../ui/Card';
import { TIPOS_UNIDAD } from '../../lib/postulacionValidation';

const ESTADOS_SOLICITUD = [
  { value: 'activa', label: 'Activas' },
  { value: 'atendida', label: 'Atendidas' },
  { value: 'cerrada', label: 'Cerradas' },
  { value: 'todas', label: 'Todas' },
];

const CAMPO =
  'campo-select block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function firstOf(val) {
  return Array.isArray(val) ? val[0] : val;
}

function labelTipo(value) {
  return TIPOS_UNIDAD.find((t) => t.value === value)?.label || value.replaceAll('_', ' ');
}

function ordenarDesc(mapa) {
  return Object.values(mapa).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es')
  );
}

function zonasDeSolicitud(s) {
  const pref = [...(s.solicitud_zona_preferida || [])]
    .sort((a, b) => a.prioridad - b.prioridad)
    .map((row) => ({
      prioridad: row.prioridad,
      zona: firstOf(row.zona),
    }))
    .filter((row) => row.zona);
  if (pref.length > 0) return pref;
  const legacy = firstOf(s.zona);
  return legacy ? [{ prioridad: 1, zona: legacy }] : [];
}

export default function TabSolicitudes({ solicitudes = [], correosPorEstudiante = {} }) {
  const [filtroEstado, setFiltroEstado] = useState('activa');
  const [filtroZona, setFiltroZona] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');

  // Zonas disponibles para filtrar (incluye múltiples zonas por prioridad)
  const mapaZonasDisponibles = new Map();
  for (const s of solicitudes) {
    for (const item of zonasDeSolicitud(s)) {
      mapaZonasDisponibles.set(String(item.zona.id), item.zona.nombre);
    }
  }
  const zonasDisponibles = Array.from(mapaZonasDisponibles.entries()).sort((a, b) =>
    a[1].localeCompare(b[1], 'es')
  );

  const sinZonaCount = solicitudes.filter((s) => zonasDeSolicitud(s).length === 0).length;

  // Filtrado (lista + agregación comparten la misma base)
  const filtradas = solicitudes.filter((s) => {
    if (filtroEstado !== 'todas' && s.estado !== filtroEstado) return false;
    const zonasSol = zonasDeSolicitud(s);
    if (filtroZona === '__sin_zona__') {
      if (zonasSol.length > 0) return false;
    } else if (filtroZona) {
      const tieneZona = zonasSol.some((z) => String(z.zona.id) === filtroZona);
      if (!tieneZona) return false;
    }
    if (filtroTipo) {
      const tipos = (s.solicitud_tipo_alojamiento || []).map((t) => t.tipo_unidad);
      if (!tipos.includes(filtroTipo)) return false;
    }
    return true;
  });

  // --- Demanda por zona y tipo (sobre `filtradas`; default activas) ---
  const demandaZonaMapa = {};
  const demandaTipoMapa = {};

  for (const s of filtradas) {
    const zonasSol = zonasDeSolicitud(s);
    if (zonasSol.length === 0) {
      const zonaKey = 'z:__ninguna__';
      if (!demandaZonaMapa[zonaKey]) {
        demandaZonaMapa[zonaKey] = { label: 'Cualquier zona', count: 0 };
      }
      demandaZonaMapa[zonaKey].count += 1;
    } else {
      for (const item of zonasSol) {
        const zonaKey = `z:${item.zona.id}`;
        if (!demandaZonaMapa[zonaKey]) {
          demandaZonaMapa[zonaKey] = { label: item.zona.nombre, count: 0 };
        }
        demandaZonaMapa[zonaKey].count += 1;
      }
    }

    const tipos = s.solicitud_tipo_alojamiento || [];
    // Una solicitud sin tipos no aporta a "demanda por tipo"
    for (const t of tipos) {
      const key = `t:${t.tipo_unidad}`;
      if (!demandaTipoMapa[key])
        demandaTipoMapa[key] = { label: labelTipo(t.tipo_unidad), count: 0 };
      demandaTipoMapa[key].count += 1;
    }
  }

  const demandaZona = ordenarDesc(demandaZonaMapa);
  const demandaTipo = ordenarDesc(demandaTipoMapa);

  return (
    <div className="space-y-6">
      {/* Resumen de demanda */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border border-line p-5">
          <h2 className="text-h3 text-unimet-blue">Demanda por zona</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Solicitudes por zona ({filtradas.length} en la selección). “Cualquier zona” = sin zona
            preferida.
          </p>
          {demandaZona.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Sin datos.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {demandaZona.map((d) => (
                <li key={d.label} className="flex items-center justify-between gap-3">
                  <span className="text-ink">{d.label}</span>
                  <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-unimet-blue">
                    {d.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="border border-line p-5">
          <h2 className="text-h3 text-unimet-blue">Demanda por tipo</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Una solicitud con varios tipos cuenta en cada tipo. No se suma presupuesto.
          </p>
          {demandaTipo.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">Sin datos.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {demandaTipo.map((d) => (
                <li key={d.label} className="flex items-center justify-between gap-3">
                  <span className="text-ink">{d.label}</span>
                  <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-unimet-blue">
                    {d.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Filtros */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="sol-adm-estado"
            className="mb-1 block text-xs font-semibold text-ink-muted"
          >
            Estado
          </label>
          <select
            id="sol-adm-estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className={CAMPO}
          >
            {ESTADOS_SOLICITUD.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sol-adm-zona" className="mb-1 block text-xs font-semibold text-ink-muted">
            Zona
          </label>
          <select
            id="sol-adm-zona"
            value={filtroZona}
            onChange={(e) => setFiltroZona(e.target.value)}
            className={CAMPO}
          >
            <option value="">Todas las zonas</option>
            <option value="__sin_zona__">
              Cualquier zona (sin preferencia){sinZonaCount ? ` (${sinZonaCount})` : ''}
            </option>
            {zonasDisponibles.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sol-adm-tipo" className="mb-1 block text-xs font-semibold text-ink-muted">
            Tipo de alojamiento
          </label>
          <select
            id="sol-adm-tipo"
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className={CAMPO}
          >
            <option value="">Todos los tipos</option>
            {TIPOS_UNIDAD.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Listado */}
      {filtradas.length === 0 ? (
        <Card className="border border-line p-6 text-center text-sm text-ink-muted">
          No hay solicitudes de búsqueda que coincidan con los filtros.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtradas.map((s) => {
            const zonasSol = zonasDeSolicitud(s);
            const est = firstOf(s.estudiante);
            const correoEst = s.estudiante_id ? correosPorEstudiante[s.estudiante_id] : null;
            const tipos = (s.solicitud_tipo_alojamiento || []).map((t) => labelTipo(t.tipo_unidad));
            return (
              <Card key={s.id} as="article" className="border border-line p-5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      s.estado === 'activa'
                        ? 'bg-unimet-blue-50 text-unimet-blue'
                        : s.estado === 'atendida'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-surface-strong text-ink-muted'
                    }`}
                  >
                    {s.estado}
                  </span>
                  <span className="text-xs text-ink-subtle">
                    {new Date(s.creado_en).toLocaleDateString('es-VE')}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {zonasSol.length > 0 ? (
                    zonasSol.map((item) => (
                      <span
                        key={`${s.id}-${item.zona.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink"
                      >
                        <span className="text-unimet-blue">#{item.prioridad}</span>
                        {item.zona.nombre}
                      </span>
                    ))
                  ) : (
                    <span className="font-semibold text-ink">Cualquier zona</span>
                  )}
                  {s.presupuesto_max && (
                    <span className="text-sm font-semibold tabular-nums text-unimet-blue">
                      · Hasta ${Number(s.presupuesto_max).toFixed(0)}/mes
                    </span>
                  )}
                </div>

                {tipos.length > 0 && (
                  <p className="mt-1 text-xs text-ink-muted">Alojamiento: {tipos.join(', ')}</p>
                )}

                <p className="mt-1 text-xs text-ink-muted">
                  Solicita:{' '}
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
                  {est?.rol ? ` · ${est.rol === 'actual' ? 'Actual' : 'Aspirante'}` : ''}
                  {est ? ` · ${est.verificado ? 'Verificado' : 'Pendiente verificación'}` : ''}
                </p>

                {s.comentarios && <p className="mt-2 text-sm text-ink-muted">{s.comentarios}</p>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
