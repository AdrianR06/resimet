import { useState } from 'react';
import { Minus, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { metaEstadoUnidad } from '../../data/estadosUnidad';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import Card from '../ui/Card';

const FILTROS = [
  { value: 'aprobada', label: 'Activas / Publicadas' },
  { value: 'pendiente_confirmacion', label: 'Pend. confirmación' },
  { value: 'actualizacion_en_revision', label: 'Actualiz. en revisión' },
  { value: 'aprobada_inspeccion', label: 'Aprobadas p/ inspección' },
  { value: 'pendiente', label: 'Pend. rev. documental' },
  { value: 'sin_cupos', label: 'Sin cupos' },
  { value: 'baja', label: 'Suspendidas / Inactivas' },
  { value: 'rechazada', label: 'Rechazadas' },
  { value: 'todas', label: 'Todas' },
];

const CAMPO =
  'mt-1 block min-h-10 w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function TabUnidades({ unidades, onRefrescar }) {
  const [filtro, setFiltro] = useState('aprobada');
  const [busqueda, setBusqueda] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [formEdit, setFormEdit] = useState({
    titulo: '',
    precio_mensual: '',
    disponible_desde: '',
    descripcion: '',
  });

  const [bajaId, setBajaId] = useState(null);
  const [formBaja, setFormBaja] = useState({
    motivo: 'alquilada',
    alquilada_a_unimet: 'si',
    comentario: '',
  });

  const [procesandoId, setProcesandoId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const termino = busqueda.trim().toLowerCase();

  const visibles = unidades.filter((u) => {
    if (filtro !== 'todas' && u.estado !== filtro) return false;
    if (!termino) return true;
    const inm = firstOf(u.inmueble);
    const zona = firstOf(inm?.zona);
    const prov = firstOf(inm?.proveedor);
    const pn = firstOf(prov?.persona_natural);
    const org = firstOf(prov?.organizacion);
    const texto = [
      u.codigo,
      u.titulo,
      zona?.nombre,
      prov?.documento,
      prov?.correo,
      pn ? `${pn.nombres} ${pn.apellidos}` : org?.razon_social,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return texto.includes(termino);
  });

  function abrirEdicion(u) {
    setErrorMsg('');
    setBajaId(null);
    setEditandoId(u.id);
    setFormEdit({
      titulo: u.titulo || '',
      precio_mensual: String(u.precio_mensual ?? ''),
      disponible_desde: u.disponible_desde || '',
      descripcion: u.descripcion || '',
    });
  }

  async function guardarEdicion(unidadId) {
    if (!supabase) return;
    const precio = Number(formEdit.precio_mensual);
    if (!formEdit.titulo.trim() || Number.isNaN(precio) || precio <= 0) {
      setErrorMsg('Ingresa un título y un canon mensual mayor a 0.');
      return;
    }

    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase
      .from('unidad')
      .update({
        titulo: formEdit.titulo.trim(),
        precio_mensual: precio,
        disponible_desde: formEdit.disponible_desde || null,
        descripcion: formEdit.descripcion.trim() || null,
      })
      .eq('id', unidadId);

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudo actualizar la unidad: ${error.message}`);
      return;
    }

    setEditandoId(null);
    onRefrescar();
  }

  async function ajustarCupos(unidadId, nuevosCupos) {
    if (!supabase || nuevosCupos < 0) return;
    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase.rpc('actualizar_cupos_unidad', {
      p_unidad_id: unidadId,
      p_cupos: nuevosCupos,
    });

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudieron actualizar los cupos: ${error.message}`);
      return;
    }
    onRefrescar();
  }

  async function confirmarBaja(unidadId) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase.from('baja').insert({
      unidad_id: unidadId,
      motivo: formBaja.motivo,
      alquilada_a_unimet:
        formBaja.motivo === 'alquilada' ? formBaja.alquilada_a_unimet === 'si' : null,
      comentario: formBaja.comentario.trim() || null,
    });

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudo registrar la baja: ${error.message}`);
      return;
    }

    setBajaId(null);
    setFormBaja({ motivo: 'alquilada', alquilada_a_unimet: 'si', comentario: '' });
    onRefrescar();
  }

  async function handleRepublicar(unidadId) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase.rpc('republicar_unidad', { p_unidad_id: unidadId });

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudo republicar la unidad: ${error.message}`);
      return;
    }
    onRefrescar();
  }

  return (
    <div className="space-y-4">
      {/* Filtros de los 8 estados del ciclo de vida + búsqueda rápida */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTROS.map((f) => {
            const count =
              f.value === 'todas'
                ? unidades.length
                : unidades.filter((u) => u.estado === f.value).length;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFiltro(f.value)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filtro === f.value
                    ? 'border-unimet-blue bg-unimet-blue text-white'
                    : 'border-line bg-white text-ink hover:border-unimet-blue hover:text-unimet-blue'
                }`}
              >
                {f.label} <span className="tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
          />
          <input
            type="search"
            aria-label="Buscar por código, título, zona o proveedor"
            placeholder="Buscar RES-XXX, zona o proveedor…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="block min-h-10 w-full rounded-control border border-line bg-white py-1.5 pr-3 pl-9 text-xs text-ink placeholder:text-ink-subtle focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30"
          />
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {visibles.length === 0 ? (
        <Card className="border border-line p-8 text-center text-sm text-ink-muted">
          No hay residencias en este estado o que coincidan con tu búsqueda.
        </Card>
      ) : (
        <div className="space-y-3">
          {visibles.map((u) => {
            const inm = firstOf(u.inmueble);
            const zona = firstOf(inm?.zona);
            const ocupada = procesandoId === u.id;
            const estadoMeta = metaEstadoUnidad(u.estado);
            const cupos = u.cupos_disponibles ?? u.capacidad ?? 1;
            const ultimaRevision = [...(u.revision || [])].sort(
              (a, b) => new Date(b.fecha) - new Date(a.fecha)
            )[0];
            const ultimaInspeccion = [...(u.inspeccion || [])].sort(
              (a, b) => new Date(b.creado_en) - new Date(a.creado_en)
            )[0];
            const ultimaBaja = [...(u.baja || [])].sort(
              (a, b) => new Date(b.fecha) - new Date(a.fecha)
            )[0];

            const puedeDarBaja = [
              'aprobada',
              'pendiente_confirmacion',
              'actualizacion_en_revision',
              'sin_cupos',
            ].includes(u.estado);

            return (
              <Card key={u.id} as="article" className="space-y-3 border border-line p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                        {u.codigo}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${estadoMeta.badge}`}
                      >
                        {estadoMeta.label}
                      </span>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
                        Cupos: {cupos} / {u.capacidad}
                      </span>
                      {(u.estado === 'aprobada' || u.estado === 'pendiente_confirmacion') &&
                        u.aviso_vigencia_enviado_en && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                            Aviso mensual enviado · 7 días para confirmar
                          </span>
                        )}
                    </div>
                    <h3 className="mt-1.5 font-bold text-unimet-blue">{u.titulo}</h3>
                    <p className="text-xs text-ink-muted">
                      {zona?.nombre || 'Sin zona'} ·{' '}
                      <strong className="tabular-nums text-ink">
                        ${Number(u.precio_mensual).toFixed(2)}/mes
                      </strong>{' '}
                      · {u.tipo_unidad.replaceAll('_', ' ')}
                      {u.fecha_aprobacion_publicacion && (
                        <>
                          {' · '}Publicada:{' '}
                          {new Date(u.fecha_aprobacion_publicacion).toLocaleDateString('es-VE')}
                        </>
                      )}
                      {u.fecha_ultima_confirmacion && (
                        <>
                          {' · '}Vigencia:{' '}
                          {new Date(u.fecha_ultima_confirmacion).toLocaleDateString('es-VE')}
                        </>
                      )}
                    </p>
                    {ultimaInspeccion && (
                      <p className="mt-1 text-xs text-ink-muted">
                        <strong>Última inspección ({ultimaInspeccion.fecha_visita}):</strong>{' '}
                        {ultimaInspeccion.nombre_inspector}
                        {ultimaInspeccion.observaciones
                          ? ` — ${ultimaInspeccion.observaciones}`
                          : ''}
                      </p>
                    )}
                    {u.estado === 'rechazada' && ultimaRevision?.motivo && (
                      <p className="mt-1 text-xs text-red-700">
                        <strong>Motivo de rechazo:</strong> {ultimaRevision.motivo}
                      </p>
                    )}
                    {u.estado === 'baja' && ultimaBaja && (
                      <p className="mt-1 text-xs text-ink-muted">
                        <strong>Baja ({ultimaBaja.motivo}):</strong>{' '}
                        {ultimaBaja.motivo === 'alquilada'
                          ? ultimaBaja.alquilada_a_unimet
                            ? 'Alquilada a estudiante UNIMET'
                            : 'Alquilada fuera de UNIMET'
                          : ultimaBaja.comentario || 'Sin comentario'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Ajuste rápido de cupos (0 -> Sin cupos automáticamente) */}
                    {puedeDarBaja && (
                      <div
                        className="inline-flex min-h-9 items-center overflow-hidden rounded-control border border-line bg-white"
                        aria-label={`Ajustar cupos de ${u.codigo}`}
                      >
                        <button
                          type="button"
                          disabled={ocupada || cupos <= 0}
                          onClick={() => ajustarCupos(u.id, cupos - 1)}
                          aria-label="Restar 1 cupo"
                          className="inline-flex size-9 items-center justify-center text-ink transition-colors hover:bg-surface disabled:opacity-40"
                        >
                          <Minus aria-hidden="true" className="size-3.5" />
                        </button>
                        <span className="px-2 text-xs font-semibold tabular-nums text-unimet-blue">
                          {cupos} cupo{cupos === 1 ? '' : 's'}
                        </span>
                        <button
                          type="button"
                          disabled={ocupada || cupos >= 20}
                          onClick={() => ajustarCupos(u.id, cupos + 1)}
                          aria-label="Sumar 1 cupo"
                          className="inline-flex size-9 items-center justify-center text-ink transition-colors hover:bg-surface disabled:opacity-40"
                        >
                          <Plus aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => abrirEdicion(u)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-unimet-blue hover:text-unimet-blue"
                    >
                      <Pencil aria-hidden="true" className="size-3.5" />
                      Editar
                    </button>

                    {puedeDarBaja && (
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => {
                          setEditandoId(null);
                          setBajaId(bajaId === u.id ? null : u.id);
                          setErrorMsg('');
                        }}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-unimet-orange-100 bg-unimet-orange-50 px-3 py-1.5 text-xs font-semibold text-unimet-orange-ink transition-colors hover:bg-unimet-orange-100"
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        Dar de baja
                      </button>
                    )}

                    {(u.estado === 'baja' || u.estado === 'rechazada') && (
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => handleRepublicar(u.id)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-control bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark disabled:opacity-50"
                      >
                        <RotateCcw aria-hidden="true" className="size-3.5" />
                        Enviar a revisión
                      </button>
                    )}
                  </div>
                </div>

                {/* Editor inline */}
                {editandoId === u.id && (
                  <div className="space-y-3 rounded-control border border-line bg-surface p-4 text-sm">
                    <p className="text-xs font-semibold text-unimet-blue">
                      Editar datos de {u.codigo}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-ink">Título</label>
                        <input
                          type="text"
                          value={formEdit.titulo}
                          onChange={(e) => setFormEdit({ ...formEdit, titulo: e.target.value })}
                          className={CAMPO}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink">
                          Canon mensual (USD)
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={formEdit.precio_mensual}
                          onChange={(e) =>
                            setFormEdit({ ...formEdit, precio_mensual: e.target.value })
                          }
                          className={CAMPO}
                        />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink">
                          Disponible desde
                        </label>
                        <input
                          type="date"
                          value={formEdit.disponible_desde}
                          onChange={(e) =>
                            setFormEdit({ ...formEdit, disponible_desde: e.target.value })
                          }
                          className={CAMPO}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-ink">Descripción</label>
                        <input
                          type="text"
                          value={formEdit.descripcion}
                          onChange={(e) =>
                            setFormEdit({ ...formEdit, descripcion: e.target.value })
                          }
                          className={CAMPO}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={ocupada}
                        onClick={() => guardarEdicion(u.id)}
                      >
                        Guardar cambios
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditandoId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {/* Formulario inline de baja (sin borrar el registro) */}
                {bajaId === u.id && (
                  <div className="space-y-3 rounded-control border border-unimet-orange-100 bg-unimet-orange-50/70 p-4 text-sm">
                    <p className="text-xs font-semibold text-unimet-orange-ink">
                      Registrar baja de {u.codigo} (la unidad sale del catálogo y conserva su
                      historial)
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-ink">Motivo</label>
                        <select
                          value={formBaja.motivo}
                          onChange={(e) => setFormBaja({ ...formBaja, motivo: e.target.value })}
                          className={CAMPO}
                        >
                          <option value="alquilada">Alquilada</option>
                          <option value="retirada">Retirada por el proveedor</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>

                      {formBaja.motivo === 'alquilada' && (
                        <div>
                          <label className="block text-xs font-semibold text-ink">
                            ¿Alquilada a estudiante UNIMET?
                          </label>
                          <select
                            value={formBaja.alquilada_a_unimet}
                            onChange={(e) =>
                              setFormBaja({ ...formBaja, alquilada_a_unimet: e.target.value })
                            }
                            className={CAMPO}
                          >
                            <option value="si">Sí, estudiante UNIMET</option>
                            <option value="no">No</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-ink">
                          Comentario (opcional)
                        </label>
                        <input
                          type="text"
                          value={formBaja.comentario}
                          onChange={(e) => setFormBaja({ ...formBaja, comentario: e.target.value })}
                          className={CAMPO}
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={ocupada}
                        onClick={() => confirmarBaja(u.id)}
                      >
                        Confirmar baja
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setBajaId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
