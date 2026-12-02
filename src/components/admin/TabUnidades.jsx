import { useState } from 'react';
import { supabase } from '../../lib/supabase';

const FILTROS = [
  { value: 'aprobada', label: 'Aprobadas' },
  { value: 'rechazada', label: 'Rechazadas' },
  { value: 'baja', label: 'Dadas de baja' },
  { value: 'todas', label: 'Todas' },
];

const BADGE_ESTADO = {
  aprobada: 'bg-emerald-100 text-emerald-800',
  rechazada: 'bg-red-100 text-red-800',
  baja: 'bg-slate-200 text-slate-700',
  pendiente: 'bg-amber-100 text-amber-800',
};

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function TabUnidades({ unidades, onRefrescar }) {
  const [filtro, setFiltro] = useState('aprobada');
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

  const visibles = unidades.filter((u) => {
    if (filtro === 'todas') return u.estado !== 'pendiente';
    return u.estado === filtro;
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
      {/* Filtros por estado */}
      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => {
          const count =
            f.value === 'todas'
              ? unidades.filter((u) => u.estado !== 'pendiente').length
              : unidades.filter((u) => u.estado === f.value).length;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setFiltro(f.value)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                filtro === f.value
                  ? 'border-unimet-blue bg-unimet-blue text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-unimet-blue'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {visibles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No hay unidades en este estado.
        </div>
      ) : (
        <div className="space-y-3">
          {visibles.map((u) => {
            const inm = firstOf(u.inmueble);
            const zona = firstOf(inm?.zona);
            const ocupada = procesandoId === u.id;
            const ultimaRevision = [...(u.revision || [])].sort(
              (a, b) => new Date(b.fecha) - new Date(a.fecha)
            )[0];
            const ultimaBaja = [...(u.baja || [])].sort(
              (a, b) => new Date(b.fecha) - new Date(a.fecha)
            )[0];

            return (
              <article
                key={u.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                        {u.codigo}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          BADGE_ESTADO[u.estado] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.estado}
                      </span>
                    </div>
                    <h3 className="mt-1 font-bold text-unimet-blue">{u.titulo}</h3>
                    <p className="text-xs text-slate-600">
                      {zona?.nombre || 'Sin zona'} · ${Number(u.precio_mensual).toFixed(2)}/mes ·{' '}
                      {u.tipo_unidad.replaceAll('_', ' ')}
                    </p>
                    {u.estado === 'rechazada' && ultimaRevision?.motivo && (
                      <p className="mt-1 text-xs text-red-700">
                        <strong>Motivo de rechazo:</strong> {ultimaRevision.motivo}
                      </p>
                    )}
                    {u.estado === 'baja' && ultimaBaja && (
                      <p className="mt-1 text-xs text-slate-600">
                        <strong>Baja ({ultimaBaja.motivo}):</strong>{' '}
                        {ultimaBaja.motivo === 'alquilada'
                          ? ultimaBaja.alquilada_a_unimet
                            ? 'Alquilada a estudiante UNIMET'
                            : 'Alquilada fuera de UNIMET'
                          : ultimaBaja.comentario || 'Sin comentario'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => abrirEdicion(u)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Editar
                    </button>

                    {u.estado === 'aprobada' && (
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => {
                          setEditandoId(null);
                          setBajaId(bajaId === u.id ? null : u.id);
                          setErrorMsg('');
                        }}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Dar de baja
                      </button>
                    )}

                    {(u.estado === 'baja' || u.estado === 'rechazada') && (
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => handleRepublicar(u.id)}
                        className="rounded-lg bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-unimet-blue-dark disabled:opacity-50"
                      >
                        Enviar a revisión (republicar)
                      </button>
                    )}
                  </div>
                </div>

                {/* Editor inline */}
                {editandoId === u.id && (
                  <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                    <p className="text-xs font-semibold text-unimet-blue">
                      Editar datos de {u.codigo}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700">Título</label>
                        <input
                          type="text"
                          value={formEdit.titulo}
                          onChange={(e) => setFormEdit({ ...formEdit, titulo: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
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
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Disponible desde
                        </label>
                        <input
                          type="date"
                          value={formEdit.disponible_desde}
                          onChange={(e) =>
                            setFormEdit({ ...formEdit, disponible_desde: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700">
                          Descripción
                        </label>
                        <input
                          type="text"
                          value={formEdit.descripcion}
                          onChange={(e) =>
                            setFormEdit({ ...formEdit, descripcion: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => guardarEdicion(u.id)}
                        className="rounded-lg bg-unimet-orange px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-unimet-orange-dark"
                      >
                        Guardar cambios
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Formulario inline de baja (sin borrar el registro) */}
                {bajaId === u.id && (
                  <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm">
                    <p className="text-xs font-semibold text-amber-900">
                      Registrar baja de {u.codigo} (la unidad sale del catálogo y conserva su
                      historial)
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">Motivo</label>
                        <select
                          value={formBaja.motivo}
                          onChange={(e) => setFormBaja({ ...formBaja, motivo: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="alquilada">Alquilada</option>
                          <option value="retirada">Retirada por el proveedor</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>

                      {formBaja.motivo === 'alquilada' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            ¿Alquilada a estudiante UNIMET?
                          </label>
                          <select
                            value={formBaja.alquilada_a_unimet}
                            onChange={(e) =>
                              setFormBaja({ ...formBaja, alquilada_a_unimet: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                          >
                            <option value="si">Sí, estudiante UNIMET</option>
                            <option value="no">No</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Comentario (opcional)
                        </label>
                        <input
                          type="text"
                          value={formBaja.comentario}
                          onChange={(e) => setFormBaja({ ...formBaja, comentario: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => confirmarBaja(u.id)}
                        className="rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                      >
                        Confirmar baja
                      </button>
                      <button
                        type="button"
                        onClick={() => setBajaId(null)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
