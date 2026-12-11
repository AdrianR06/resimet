import { useState } from 'react';
import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import Card from '../ui/Card';

const FILTROS = [
  { value: 'aprobada', label: 'Aprobadas' },
  { value: 'rechazada', label: 'Rechazadas' },
  { value: 'baja', label: 'Dadas de baja' },
  { value: 'todas', label: 'Todas' },
];

const BADGE_ESTADO = {
  aprobada: 'bg-emerald-100 text-emerald-800',
  rechazada: 'bg-red-100 text-red-800',
  baja: 'bg-surface-strong text-ink-muted',
  pendiente: 'bg-unimet-orange-100 text-unimet-orange-ink',
};

const CAMPO =
  'mt-1 block min-h-10 w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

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
              className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
          No hay unidades en este estado.
        </Card>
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
              <Card key={u.id} as="article" className="space-y-3 border border-line p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                        {u.codigo}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          BADGE_ESTADO[u.estado] || 'bg-surface-strong text-ink-muted'
                        }`}
                      >
                        {u.estado}
                      </span>
                      {u.estado === 'aprobada' && u.aviso_vigencia_enviado_en && (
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
                    </p>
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

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => abrirEdicion(u)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-unimet-blue hover:text-unimet-blue"
                    >
                      <Pencil aria-hidden="true" className="size-3.5" />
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
