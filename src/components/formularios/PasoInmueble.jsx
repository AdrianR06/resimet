import { Check } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import { ROLES_RESPONSABLE, TIPOS_INMUEBLE } from '../../lib/postulacionValidation';

const CAMPO =
  'mt-1.5 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function PasoInmueble({ inmueble, catalogos, errores, onChange }) {
  function toggleId(field, id) {
    const actuales = inmueble[field];
    const existe = actuales.includes(id);
    onChange({
      ...inmueble,
      [field]: existe ? actuales.filter((x) => x !== id) : [...actuales, id],
    });
  }

  const formaOtros = catalogos.formasPago.find(
    (fp) => fp.nombre.trim().toLowerCase() === 'otros' || fp.nombre.trim().toLowerCase() === 'otro'
  );
  const seleccionoOtros = formaOtros ? inmueble.forma_pago_ids.includes(formaOtros.id) : false;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-h3 text-unimet-blue">2. Datos del inmueble</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Describe el lugar físico (casa, apartamento o residencia) y los{' '}
          <strong>servicios compartidos</strong> por todos los residentes. En el siguiente paso
          añadirás cada habitación o unidad disponible.
        </p>
      </div>

      {/* Ubicación y tipo */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="zona-id" className="block text-sm font-semibold text-ink">
            Zona *
          </label>
          <select
            id="zona-id"
            value={inmueble.zona_id}
            onChange={(e) => onChange({ ...inmueble, zona_id: e.target.value })}
            className={`campo-select ${CAMPO}`}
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
          <label htmlFor="tipo-inmueble" className="block text-sm font-semibold text-ink">
            Tipo de inmueble *
          </label>
          <select
            id="tipo-inmueble"
            value={inmueble.tipo_inmueble}
            onChange={(e) => onChange({ ...inmueble, tipo_inmueble: e.target.value })}
            className={`campo-select ${CAMPO}`}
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
          <label htmlFor="direccion" className="block text-sm font-semibold text-ink">
            Dirección detallada *
            <AyudaCampo
              titulo="Ejemplos de dirección detallada"
              ejemplos={[
                'Urb. Terrazas del Ávila, Calle 4, Res. El Parque, Piso 5, Apto 5B.',
                'Urb. La Urbina, Av. Principal, Quinta Los Girasoles, N.° 12.',
              ]}
              nota="La dirección exacta es privada y solo la revisa el equipo de RESIMET."
            />
          </label>
          <textarea
            id="direccion"
            rows={3}
            placeholder="Urbanización, calle, edificio/quinta (solo la revisa RESIMET)"
            value={inmueble.direccion}
            onChange={(e) => onChange({ ...inmueble, direccion: e.target.value })}
            className={`${CAMPO} resize-y`}
          />
          {errores.direccion && <p className="mt-1 text-xs text-red-600">{errores.direccion}</p>}
        </div>

        <div>
          <label htmlFor="punto-ref" className="block text-sm font-semibold text-ink">
            Punto de referencia cercano *
            <AyudaCampo
              titulo="Ejemplos de punto de referencia"
              ejemplos={[
                'A 5 minutos caminando de la entrada principal de la UNIMET.',
                'A dos cuadras del Metro Los Dos Caminos, frente al supermercado.',
              ]}
              nota="Este dato sí se muestra al estudiante para orientarse sin revelar tu dirección exacta."
            />
          </label>
          <textarea
            id="punto-ref"
            rows={3}
            placeholder="Ej. A 5 minutos de la entrada de la UNIMET o a dos cuadras del Metro Los Dos Caminos"
            value={inmueble.punto_referencia}
            onChange={(e) => onChange({ ...inmueble, punto_referencia: e.target.value })}
            className={`${CAMPO} resize-y`}
          />
          {errores.punto_referencia && (
            <p className="mt-1 text-xs text-red-600">{errores.punto_referencia}</p>
          )}
        </div>
      </div>

      {/* Responsable */}
      <div className="grid gap-4 rounded-control border border-line bg-surface p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rol-resp" className="block text-sm font-semibold text-ink">
            Rol del responsable *
          </label>
          <select
            id="rol-resp"
            value={inmueble.rol_responsable}
            onChange={(e) => onChange({ ...inmueble, rol_responsable: e.target.value })}
            className={`campo-select ${CAMPO}`}
          >
            {ROLES_RESPONSABLE.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={inmueble.responsable_reside}
              onChange={(e) => onChange({ ...inmueble, responsable_reside: e.target.checked })}
              className="size-4 rounded border-line accent-unimet-orange"
            />
            <span>El responsable reside en el mismo inmueble</span>
          </label>
        </div>
      </div>

      {/* Servicios del inmueble */}
      <div>
        <span className="block text-sm font-semibold text-unimet-blue">
          Servicios generales del inmueble
          <AyudaCampo
            titulo="Servicios compartidos"
            ejemplos={[
              'Marca todo lo que está disponible en el inmueble para los residentes (Wi-Fi, cocina, agua con tanque, vigilancia, etc.).',
            ]}
          />
        </span>
        <p className="mt-0.5 text-xs text-ink-subtle">
          Selecciona los servicios compartidos que ofrece el inmueble.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {catalogos.servicios.map((s) => {
            const activo = inmueble.servicio_ids.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={activo}
                onClick={() => toggleId('servicio_ids', s.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activo
                    ? 'border-unimet-blue bg-unimet-blue text-white'
                    : 'border-line bg-white text-ink hover:border-unimet-blue hover:text-unimet-blue'
                }`}
              >
                {activo && <Check aria-hidden="true" className="size-3.5" />}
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
          <AyudaCampo
            titulo="Formas de pago"
            ejemplos={[
              'Selecciona todas las vías que aceptas para el canon mensual.',
              'Si aceptas PayPal, Zinli, Euros u otra modalidad, selecciona "Otros" y descríbela abajo.',
            ]}
          />
        </span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {catalogos.formasPago.map((fp) => {
            const activo = inmueble.forma_pago_ids.includes(fp.id);
            return (
              <button
                key={fp.id}
                type="button"
                aria-pressed={activo}
                onClick={() => toggleId('forma_pago_ids', fp.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activo
                    ? 'border-unimet-orange bg-unimet-orange text-ink'
                    : 'border-line bg-white text-ink hover:border-unimet-orange'
                }`}
              >
                {activo && <Check aria-hidden="true" className="size-3.5" />}
                {fp.nombre}
              </button>
            );
          })}
        </div>
        {errores.forma_pago_ids && (
          <p className="mt-1.5 text-xs text-red-600">{errores.forma_pago_ids}</p>
        )}

        {seleccionoOtros && (
          <div className="mt-3 max-w-md">
            <label htmlFor="otras-formas-pago" className="block text-xs font-semibold text-ink">
              Especifica qué otras formas de pago aceptas (opcional)
            </label>
            <input
              id="otras-formas-pago"
              type="text"
              maxLength={150}
              placeholder="Ej. Euros en efectivo, Zinli, PayPal o transferencia Banesco Panamá"
              value={inmueble.otras_formas_pago || ''}
              onChange={(e) => onChange({ ...inmueble, otras_formas_pago: e.target.value })}
              className={CAMPO}
            />
          </div>
        )}
      </div>

      {/* Políticas y observaciones */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="politicas" className="block text-sm font-semibold text-ink">
            Políticas de convivencia (opcional)
            <AyudaCampo
              titulo="Ejemplos de normas de convivencia"
              ejemplos={[
                'Horario de silencio de 10:00 pm a 7:00 am.',
                'Visitas permitidas solo en áreas comunes hasta las 8:00 pm; no se permiten mascotas ni fumar.',
              ]}
            />
          </label>
          <textarea
            id="politicas"
            rows={3}
            placeholder="Ej. Horarios de silencio, visitas, mascotas, uso de cocina"
            value={inmueble.politicas_convivencia}
            onChange={(e) => onChange({ ...inmueble, politicas_convivencia: e.target.value })}
            className={`${CAMPO} resize-y`}
          />
        </div>

        <div>
          <label htmlFor="problemas" className="block text-sm font-semibold text-ink">
            Notas sobre servicios básicos (opcional)
            <AyudaCampo
              titulo="Ejemplos sobre agua, luz e internet"
              ejemplos={[
                'Agua llega lunes, miércoles y viernes; el edificio cuenta con tanque de reserva.',
                'Internet fibra óptica de 200 Mbps con respaldo UPS.',
              ]}
            />
          </label>
          <textarea
            id="problemas"
            rows={3}
            placeholder="Ej. Cronograma de agua o respaldo con tanque/planta"
            value={inmueble.problemas_servicios}
            onChange={(e) => onChange({ ...inmueble, problemas_servicios: e.target.value })}
            className={`${CAMPO} resize-y`}
          />
        </div>
      </div>
    </div>
  );
}
