import { SEXOS_ACEPTADOS, TIPOS_UNIDAD, crearUnidadInicial } from '../../lib/postulacionValidation';

const MAX_FOTOS_POR_UNIDAD = 5;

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
          <h2 className="text-xl font-bold text-unimet-blue">
            3. Unidades en alquiler y fotografías
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Si el inmueble ofrece más de una habitación o espacio independiente, agrégalos aquí en
            una sola postulación sin repetir tus datos.
          </p>
        </div>

        <button
          type="button"
          onClick={agregarUnidad}
          className="rounded-lg border border-unimet-orange bg-unimet-orange/10 px-3.5 py-2 text-xs font-semibold text-unimet-orange-dark transition-colors hover:bg-unimet-orange/20"
        >
          + Agregar otra unidad
        </button>
      </div>

      {unidades.map((unidad, index) => {
        const err = erroresPorUnidad[index] || {};
        return (
          <article
            key={unidad.localId}
            className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-unimet-blue">Unidad #{index + 1}</h3>
              {unidades.length > 1 && (
                <button
                  type="button"
                  onClick={() => eliminarUnidad(index)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Eliminar unidad
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`titulo-${index}`}
                  className="block text-sm font-medium text-slate-700"
                >
                  Título de la publicación *
                </label>
                <input
                  id={`titulo-${index}`}
                  type="text"
                  placeholder="Ej. Habitación luminosa con baño privado en Terrazas del Ávila"
                  value={unidad.titulo}
                  onChange={(e) => actualizarUnidad(index, { titulo: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
                {err.titulo && <p className="mt-1 text-xs text-red-600">{err.titulo}</p>}
              </div>

              <div>
                <label
                  htmlFor={`tipo-unidad-${index}`}
                  className="block text-sm font-medium text-slate-700"
                >
                  Tipo de unidad *
                </label>
                <select
                  id={`tipo-unidad-${index}`}
                  value={unidad.tipo_unidad}
                  onChange={(e) => actualizarUnidad(index, { tipo_unidad: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                >
                  {TIPOS_UNIDAD.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`sexo-${index}`}
                  className="block text-sm font-medium text-slate-700"
                >
                  Sexo aceptado *
                </label>
                <select
                  id={`sexo-${index}`}
                  value={unidad.sexo_aceptado}
                  onChange={(e) => actualizarUnidad(index, { sexo_aceptado: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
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
                  className="block text-sm font-medium text-slate-700"
                >
                  Canon mensual (USD) *
                </label>
                <input
                  id={`precio-${index}`}
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="280"
                  value={unidad.precio_mensual}
                  onChange={(e) => actualizarUnidad(index, { precio_mensual: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
                {err.precio_mensual && (
                  <p className="mt-1 text-xs text-red-600">{err.precio_mensual}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`capacidad-${index}`}
                  className="block text-sm font-medium text-slate-700"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
                {err.capacidad && <p className="mt-1 text-xs text-red-600">{err.capacidad}</p>}
              </div>

              <div>
                <label
                  htmlFor={`deposito-${index}`}
                  className="block text-sm font-medium text-slate-700"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
                {err.meses_deposito && (
                  <p className="mt-1 text-xs text-red-600">{err.meses_deposito}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`adelantados-${index}`}
                  className="block text-sm font-medium text-slate-700"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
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
                  className="block text-sm font-medium text-slate-700"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
                {err.duracion_contrato_meses && (
                  <p className="mt-1 text-xs text-red-600">{err.duracion_contrato_meses}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`disponible-${index}`}
                  className="block text-sm font-medium text-slate-700"
                >
                  Disponible desde
                </label>
                <input
                  id={`disponible-${index}`}
                  type="date"
                  value={unidad.disponible_desde}
                  onChange={(e) => actualizarUnidad(index, { disponible_desde: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={unidad.bano_privado}
                    onChange={(e) => actualizarUnidad(index, { bano_privado: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-unimet-orange"
                  />
                  <span>Incluye baño privado</span>
                </label>
              </div>
            </div>

            <div>
              <label
                htmlFor={`descripcion-${index}`}
                className="block text-sm font-medium text-slate-700"
              >
                Descripción adicional (opcional)
              </label>
              <textarea
                id={`descripcion-${index}`}
                rows={2}
                placeholder="Detalles útiles para el estudiante: tamaño, iluminación, mobiliario, etc."
                value={unidad.descripcion}
                onChange={(e) => actualizarUnidad(index, { descripcion: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-unimet-blue focus:outline-none"
              />
            </div>

            {/* Comodidades específicas de la unidad */}
            <div>
              <span className="block text-sm font-semibold text-unimet-blue">
                Comodidades propias de esta unidad
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {catalogos.comodidades.map((c) => {
                  const activa = unidad.comodidad_ids.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleComodidad(index, c.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        activa
                          ? 'border-unimet-blue bg-unimet-blue text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-unimet-blue'
                      }`}
                    >
                      {activa ? '✓ ' : ''}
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
                  <label className="cursor-pointer rounded-lg bg-unimet-blue px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark">
                    + Subir fotos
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
              <p className="mt-0.5 text-xs text-slate-500">
                Se comprimen automáticamente antes de enviarse. Elige cuál foto será la portada.
              </p>

              {err.fotos && <p className="mt-1.5 text-xs text-red-600">{err.fotos}</p>}

              {unidad.fotos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {unidad.fotos.map((foto) => (
                    <div
                      key={foto.id}
                      className={`overflow-hidden rounded-xl border bg-white ${
                        foto.es_portada
                          ? 'border-unimet-orange ring-2 ring-unimet-orange/40'
                          : 'border-slate-200'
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
                          className={`font-semibold ${
                            foto.es_portada
                              ? 'text-unimet-orange-dark'
                              : 'text-slate-500 hover:text-unimet-blue'
                          }`}
                        >
                          {foto.es_portada ? '★ Portada' : 'Usar portada'}
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarFoto(index, foto.id)}
                          className="text-red-600 hover:underline"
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
