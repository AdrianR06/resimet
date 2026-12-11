import { Camera, Check, Plus, Star, Trash2 } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import { SEXOS_ACEPTADOS, TIPOS_UNIDAD, crearUnidadInicial } from '../../lib/postulacionValidation';

const MAX_FOTOS_POR_UNIDAD = 5;

const CAMPO =
  'mt-1.5 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function PasoUnidades({ unidades, catalogos, erroresPorUnidad, onChange }) {
  function actualizarUnidad(index, patch) {
    const siguientes = unidades.map((u, i) => (i === index ? { ...u, ...patch } : u));
    onChange(siguientes);
  }

  function agregarUnidad() {
    onChange([...unidades, crearUnidadInicial()]);
  }

  function eliminarUnidad(index) {
    if (unidades.length <= 1) return;
    unidades[index].fotos.forEach((f) => URL.revokeObjectURL(f.preview));
    onChange(unidades.filter((_, i) => i !== index));
  }

  function toggleComodidad(index, comodidadId) {
    const actuales = unidades[index].comodidad_ids;
    const existe = actuales.includes(comodidadId);
    actualizarUnidad(index, {
      comodidad_ids: existe
        ? actuales.filter((id) => id !== comodidadId)
        : [...actuales, comodidadId],
    });
  }

  function agregarFotos(index, fileList) {
    const actuales = unidades[index].fotos;
    const disponibles = MAX_FOTOS_POR_UNIDAD - actuales.length;
    if (disponibles <= 0) return;

    const nuevosArchivos = Array.from(fileList).slice(0, disponibles);
    const nuevasFotos = nuevosArchivos.map((file, idx) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      es_portada: actuales.length === 0 && idx === 0,
    }));

    actualizarUnidad(index, { fotos: [...actuales, ...nuevasFotos] });
  }

  function eliminarFoto(unitIndex, fotoId) {
    const foto = unidades[unitIndex].fotos.find((f) => f.id === fotoId);
    if (foto) URL.revokeObjectURL(foto.preview);

    const restantes = unidades[unitIndex].fotos.filter((f) => f.id !== fotoId);
    if (restantes.length > 0 && !restantes.some((f) => f.es_portada)) {
      restantes[0] = { ...restantes[0], es_portada: true };
    }
    actualizarUnidad(unitIndex, { fotos: restantes });
  }

  function marcarPortada(unitIndex, fotoId) {
    const actualizadas = unidades[unitIndex].fotos.map((f) => ({
      ...f,
      es_portada: f.id === fotoId,
    }));
    actualizarUnidad(unitIndex, { fotos: actualizadas });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-h3 text-unimet-blue">3. Unidades en alquiler y fotografías</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Si el inmueble ofrece más de una habitación o espacio independiente, agrégalos aquí en
            una sola postulación sin repetir tus datos.
          </p>
        </div>

        <button
          type="button"
          onClick={agregarUnidad}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-unimet-orange-100 bg-unimet-orange-50 px-3.5 py-2 text-xs font-semibold text-unimet-orange-ink transition-colors hover:bg-unimet-orange-100"
        >
          <Plus aria-hidden="true" className="size-4" />
          Agregar otra unidad
        </button>
      </div>

      {unidades.map((unidad, index) => {
        const err = erroresPorUnidad[index] || {};
        return (
          <article
            key={unidad.localId}
            className="space-y-5 rounded-card border border-line bg-surface p-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-base font-bold text-unimet-blue">Unidad #{index + 1}</h3>
              {unidades.length > 1 && (
                <button
                  type="button"
                  onClick={() => eliminarUnidad(index)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  Eliminar unidad
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`titulo-${index}`}
                  className="flex items-center gap-1.5 text-sm font-semibold text-ink"
                >
                  <span>Título de la publicación *</span>
                  <AyudaCampo
                    titulo="Título de la publicación"
                    ejemplos={[
                      'Habitación luminosa con baño privado en Terrazas del Ávila',
                      'Anexo independiente amoblado cerca del Metro Los Dos Caminos',
                    ]}
                    nota="Resume el tipo de espacio, un atributo clave y la zona. Evita usar todo en mayúsculas."
                  />
                </label>
                <input
                  id={`titulo-${index}`}
                  type="text"
                  placeholder="Ej. Habitación luminosa con baño privado en Terrazas del Ávila"
                  value={unidad.titulo}
                  onChange={(e) => actualizarUnidad(index, { titulo: e.target.value })}
                  className={CAMPO}
                />
                {err.titulo && <p className="mt-1 text-xs text-red-600">{err.titulo}</p>}
              </div>

              <div>
                <label
                  htmlFor={`tipo-unidad-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Tipo de unidad *
                </label>
                <select
                  id={`tipo-unidad-${index}`}
                  value={unidad.tipo_unidad}
                  onChange={(e) => actualizarUnidad(index, { tipo_unidad: e.target.value })}
                  className={`${CAMPO} campo-select`}
                >
                  {TIPOS_UNIDAD.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`sexo-${index}`} className="block text-sm font-semibold text-ink">
                  Sexo aceptado *
                </label>
                <select
                  id={`sexo-${index}`}
                  value={unidad.sexo_aceptado}
                  onChange={(e) => actualizarUnidad(index, { sexo_aceptado: e.target.value })}
                  className={`${CAMPO} campo-select`}
                >
                  {SEXOS_ACEPTADOS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Condiciones económicas y capacidad */}
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label
                  htmlFor={`precio-${index}`}
                  className="flex items-center gap-1.5 text-sm font-semibold text-ink"
                >
                  <span>Canon mensual (USD) *</span>
                  <AyudaCampo
                    titulo="Canon mensual en USD"
                    ejemplos={['280', '350']}
                    nota="Escribe solo el monto numérico mensual en dólares estadounidenses, sin símbolos ni comas."
                  />
                </label>
                <input
                  id={`precio-${index}`}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="280"
                  value={unidad.precio_mensual}
                  onChange={(e) => actualizarUnidad(index, { precio_mensual: e.target.value })}
                  className={CAMPO}
                />
                {err.precio_mensual && (
                  <p className="mt-1 text-xs text-red-600">{err.precio_mensual}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`capacidad-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Capacidad (pers.) *
                </label>
                <input
                  id={`capacidad-${index}`}
                  type="number"
                  min="1"
                  max="10"
                  value={unidad.capacidad}
                  onChange={(e) => actualizarUnidad(index, { capacidad: e.target.value })}
                  className={CAMPO}
                />
                {err.capacidad && <p className="mt-1 text-xs text-red-600">{err.capacidad}</p>}
              </div>

              <div>
                <label
                  htmlFor={`deposito-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Meses depósito *
                </label>
                <input
                  id={`deposito-${index}`}
                  type="number"
                  min="0"
                  max="12"
                  value={unidad.meses_deposito}
                  onChange={(e) => actualizarUnidad(index, { meses_deposito: e.target.value })}
                  className={CAMPO}
                />
                {err.meses_deposito && (
                  <p className="mt-1 text-xs text-red-600">{err.meses_deposito}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`adelantados-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Meses adelantados *
                </label>
                <input
                  id={`adelantados-${index}`}
                  type="number"
                  min="0"
                  max="12"
                  value={unidad.meses_adelantados}
                  onChange={(e) => actualizarUnidad(index, { meses_adelantados: e.target.value })}
                  className={CAMPO}
                />
                {err.meses_adelantados && (
                  <p className="mt-1 text-xs text-red-600">{err.meses_adelantados}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor={`duracion-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Duración contrato (meses)
                </label>
                <input
                  id={`duracion-${index}`}
                  type="number"
                  min="1"
                  max="36"
                  placeholder="Ej. 6"
                  value={unidad.duracion_contrato_meses}
                  onChange={(e) =>
                    actualizarUnidad(index, { duracion_contrato_meses: e.target.value })
                  }
                  className={CAMPO}
                />
                {err.duracion_contrato_meses && (
                  <p className="mt-1 text-xs text-red-600">{err.duracion_contrato_meses}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`disponible-${index}`}
                  className="block text-sm font-semibold text-ink"
                >
                  Disponible desde
                </label>
                <input
                  id={`disponible-${index}`}
                  type="date"
                  value={unidad.disponible_desde}
                  onChange={(e) => actualizarUnidad(index, { disponible_desde: e.target.value })}
                  className={CAMPO}
                />
              </div>

              <div className="flex items-end pb-2.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={unidad.bano_privado}
                    onChange={(e) => actualizarUnidad(index, { bano_privado: e.target.checked })}
                    className="size-4 rounded border-line accent-unimet-orange"
                  />
                  <span>Incluye baño privado</span>
                </label>
              </div>
            </div>

            <div>
              <label
                htmlFor={`descripcion-${index}`}
                className="block text-sm font-semibold text-ink"
              >
                Descripción adicional (opcional)
                <AyudaCampo
                  titulo="Qué incluir en la descripción"
                  ejemplos={[
                    'Habitación de 14 m² con cama matrimonial, escritorio amplio, clóset empotrado y buena ventilación natural.',
                    'Incluye derecho a cocina equipada y lavadora una vez por semana.',
                  ]}
                />
              </label>
              <textarea
                id={`descripcion-${index}`}
                rows={2}
                placeholder="Detalles útiles para el estudiante: tamaño, iluminación, mobiliario, etc."
                value={unidad.descripcion}
                onChange={(e) => actualizarUnidad(index, { descripcion: e.target.value })}
                className={`${CAMPO} resize-y`}
              />
            </div>

            {/* Comodidades específicas de la unidad */}
            <div>
              <span className="block text-sm font-semibold text-unimet-blue">
                Comodidades propias de esta unidad
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {catalogos.comodidades.map((c) => {
                  const activa = unidad.comodidad_ids.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => toggleComodidad(index, c.id)}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activa
                          ? 'border-unimet-blue bg-unimet-blue text-white'
                          : 'border-line bg-white text-ink hover:border-unimet-blue hover:text-unimet-blue'
                      }`}
                    >
                      {activa && <Check aria-hidden="true" className="size-3.5" />}
                      {c.nombre}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fotografías de la unidad */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-unimet-blue">
                  Fotografías de esta unidad * ({unidad.fotos.length}/{MAX_FOTOS_POR_UNIDAD})
                </span>
                {unidad.fotos.length < MAX_FOTOS_POR_UNIDAD && (
                  <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control bg-unimet-blue px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark">
                    <Camera aria-hidden="true" className="size-3.5" />
                    Subir fotos
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          agregarFotos(index, e.target.files);
                          e.target.value = '';
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-subtle">
                Se comprimen automáticamente antes de enviarse. Elige cuál foto será la portada.
              </p>

              {err.fotos && <p className="mt-1.5 text-xs text-red-600">{err.fotos}</p>}

              {unidad.fotos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {unidad.fotos.map((foto) => (
                    <div
                      key={foto.id}
                      className={`overflow-hidden rounded-control border bg-white shadow-soft ${
                        foto.es_portada
                          ? 'border-unimet-orange ring-2 ring-unimet-orange/35'
                          : 'border-line'
                      }`}
                    >
                      <img
                        src={foto.preview}
                        alt="Vista previa unidad"
                        className="h-24 w-full object-cover"
                      />
                      <div className="flex items-center justify-between px-2 py-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => marcarPortada(index, foto.id)}
                          className={`inline-flex items-center gap-1 font-semibold ${
                            foto.es_portada
                              ? 'text-unimet-orange-ink'
                              : 'text-ink-subtle hover:text-unimet-blue'
                          }`}
                        >
                          <Star
                            aria-hidden="true"
                            className={`size-3 ${foto.es_portada ? 'fill-unimet-orange text-unimet-orange' : ''}`}
                          />
                          {foto.es_portada ? 'Portada' : 'Usar de portada'}
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarFoto(index, foto.id)}
                          className="font-medium text-red-700 hover:underline"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
