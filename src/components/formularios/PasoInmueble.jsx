import { ROLES_RESPONSABLE, TIPOS_INMUEBLE } from '../../lib/postulacionValidation';

export default function PasoInmueble({ inmueble, catalogos, errores, onChange }) {
  function toggleId(field, id) {
    const actuales = inmueble[field];
    const existe = actuales.includes(id);
    onChange({
      ...inmueble,
      [field]: existe ? actuales.filter((x) => x !== id) : [...actuales, id],
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-unimet-blue">2. Datos del inmueble</h2>
        <p className="mt-1 text-sm text-slate-600">
          Describe el lugar físico (casa, apartamento o residencia) y los{' '}
          <strong>servicios compartidos</strong> por todos los residentes. En el siguiente paso
          añadirás cada habitación o unidad disponible.
        </p>
      </div>

      {/* Ubicación y tipo */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="zona-id" className="block text-sm font-medium text-slate-700">
            Zona *
          </label>
          <select
            id="zona-id"
            value={inmueble.zona_id}
            onChange={(e) => onChange({ ...inmueble, zona_id: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          >
            <option value="">Selecciona una zona…</option>
            {catalogos.zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre} ({z.municipio})
              </option>
            ))}
          </select>
          {errores.zona_id && <p className="mt-1 text-xs text-red-600">{errores.zona_id}</p>}
        </div>

        <div>
          <label htmlFor="tipo-inmueble" className="block text-sm font-medium text-slate-700">
            Tipo de inmueble *
          </label>
          <select
            id="tipo-inmueble"
            value={inmueble.tipo_inmueble}
            onChange={(e) => onChange({ ...inmueble, tipo_inmueble: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          >
            {TIPOS_INMUEBLE.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="direccion" className="block text-sm font-medium text-slate-700">
            Dirección detallada *
          </label>
          <textarea
            id="direccion"
            rows={3}
            placeholder="Urbanización, calle, edificio/quinta (la dirección exacta solo la revisa la DDBE)"
            value={inmueble.direccion}
            onChange={(e) => onChange({ ...inmueble, direccion: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.direccion && <p className="mt-1 text-xs text-red-600">{errores.direccion}</p>}
        </div>

        <div>
          <label htmlFor="punto-ref" className="block text-sm font-medium text-slate-700">
            Punto de referencia cercano *
          </label>
          <textarea
            id="punto-ref"
            rows={3}
            placeholder="Ej. A 5 minutos de la entrada de la UNIMET o a dos cuadras del Metro Los Dos Caminos"
            value={inmueble.punto_referencia}
            onChange={(e) => onChange({ ...inmueble, punto_referencia: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.punto_referencia && (
            <p className="mt-1 text-xs text-red-600">{errores.punto_referencia}</p>
          )}
        </div>
      </div>

      {/* Responsable */}
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rol-resp" className="block text-sm font-medium text-slate-700">
            Rol del responsable *
          </label>
          <select
            id="rol-resp"
            value={inmueble.rol_responsable}
            onChange={(e) => onChange({ ...inmueble, rol_responsable: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          >
            {ROLES_RESPONSABLE.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={inmueble.responsable_reside}
              onChange={(e) => onChange({ ...inmueble, responsable_reside: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 accent-unimet-orange"
            />
            <span>El responsable reside en el mismo inmueble</span>
          </label>
        </div>
      </div>

      {/* Servicios del inmueble */}
      <div>
        <span className="block text-sm font-semibold text-unimet-blue">
          Servicios generales del inmueble
        </span>
        <p className="mt-0.5 text-xs text-slate-500">
          Selecciona los servicios compartidos que ofrece el inmueble.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {catalogos.servicios.map((s) => {
            const activo = inmueble.servicio_ids.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleId('servicio_ids', s.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activo
                    ? 'border-unimet-blue bg-unimet-blue text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-unimet-blue'
                }`}
              >
                {activo ? '✓ ' : ''}
                {s.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Formas de pago */}
      <div>
        <span className="block text-sm font-semibold text-unimet-blue">
          Formas de pago aceptadas *
        </span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {catalogos.formasPago.map((fp) => {
            const activo = inmueble.forma_pago_ids.includes(fp.id);
            return (
              <button
                key={fp.id}
                type="button"
                onClick={() => toggleId('forma_pago_ids', fp.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activo
                    ? 'border-unimet-orange bg-unimet-orange text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-unimet-orange'
                }`}
              >
                {activo ? '✓ ' : ''}
                {fp.nombre}
              </button>
            );
          })}
        </div>
        {errores.forma_pago_ids && (
          <p className="mt-1.5 text-xs text-red-600">{errores.forma_pago_ids}</p>
        )}
      </div>

      {/* Políticas y observaciones */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="politicas" className="block text-sm font-medium text-slate-700">
            Políticas de convivencia (opcional)
          </label>
          <textarea
            id="politicas"
            rows={3}
            placeholder="Ej. Horarios de silencio, visitas, mascotas, uso de cocina"
            value={inmueble.politicas_convivencia}
            onChange={(e) => onChange({ ...inmueble, politicas_convivencia: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="problemas" className="block text-sm font-medium text-slate-700">
            Notas sobre servicios básicos (opcional)
          </label>
          <textarea
            id="problemas"
            rows={3}
            placeholder="Ej. Cronograma de agua o respaldo con tanque/planta"
            value={inmueble.problemas_servicios}
            onChange={(e) => onChange({ ...inmueble, problemas_servicios: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
