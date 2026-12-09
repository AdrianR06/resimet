import { Building2, Camera, Trash2, User } from 'lucide-react';
import { NACIONALIDADES } from '../../lib/postulacionValidation';

const CAMPO =
  'mt-1.5 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function PasoProveedor({ proveedor, errores, onChange }) {
  const esNatural = proveedor.tipo_proveedor === 'N';

  function handleTipoChange(nuevoTipo) {
    if (nuevoTipo === proveedor.tipo_proveedor) return;
    if (nuevoTipo === 'O' && proveedor.foto_preview) {
      URL.revokeObjectURL(proveedor.foto_preview);
    }
    onChange({
      ...proveedor,
      tipo_proveedor: nuevoTipo,
      tipo_documento: nuevoTipo === 'N' ? 'V' : 'J',
      documento: '',
      ...(nuevoTipo === 'O'
        ? { foto_archivo: null, foto_preview: '', foto_consentimiento: false }
        : {}),
    });
  }

  function handleFotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (proveedor.foto_preview) {
      URL.revokeObjectURL(proveedor.foto_preview);
    }
    onChange({
      ...proveedor,
      foto_archivo: file,
      foto_preview: URL.createObjectURL(file),
    });
  }

  function handleQuitarFoto() {
    if (proveedor.foto_preview) {
      URL.revokeObjectURL(proveedor.foto_preview);
    }
    onChange({
      ...proveedor,
      foto_archivo: null,
      foto_preview: '',
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-h3 text-unimet-blue">1. Datos del proveedor</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Esta información es privada y la usa únicamente la DDBE para verificar tu identidad y
          coordinar el proceso. Nunca se publica en el catálogo.
        </p>
      </div>

      {/* Selector Persona Natural vs Organización */}
      <div>
        <span className="block text-sm font-semibold text-ink">Tipo de proveedor</span>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleTipoChange('N')}
            aria-pressed={esNatural}
            className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors ${
              esNatural
                ? 'border-unimet-blue bg-unimet-blue-50/70 ring-1 ring-unimet-blue'
                : 'border-line bg-white hover:border-ink-subtle/60'
            }`}
          >
            <User
              aria-hidden="true"
              strokeWidth={1.75}
              className={`mt-0.5 size-5 shrink-0 ${esNatural ? 'text-unimet-blue' : 'text-ink-subtle'}`}
            />
            <div>
              <p className="font-semibold text-unimet-blue">Persona natural</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Propietario o particular con cédula (V / E).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleTipoChange('O')}
            aria-pressed={!esNatural}
            className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors ${
              !esNatural
                ? 'border-unimet-blue bg-unimet-blue-50/70 ring-1 ring-unimet-blue'
                : 'border-line bg-white hover:border-ink-subtle/60'
            }`}
          >
            <Building2
              aria-hidden="true"
              strokeWidth={1.75}
              className={`mt-0.5 size-5 shrink-0 ${!esNatural ? 'text-unimet-blue' : 'text-ink-subtle'}`}
            />
            <div>
              <p className="font-semibold text-unimet-blue">Organización o residencia</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Empresa, posada o residencia estudiantil con RIF (J / G).
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Documento de identidad */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="tipo-doc" className="block text-sm font-semibold text-ink">
            {esNatural ? 'Prefijo cédula' : 'Prefijo RIF'}
          </label>
          <select
            id="tipo-doc"
            value={proveedor.tipo_documento}
            onChange={(e) => onChange({ ...proveedor, tipo_documento: e.target.value })}
            className={`${CAMPO} campo-select`}
          >
            {esNatural ? (
              <>
                <option value="V">V · Venezolano</option>
                <option value="E">E · Extranjero</option>
              </>
            ) : (
              <>
                <option value="J">J · Jurídico</option>
                <option value="G">G · Gubernamental</option>
              </>
            )}
          </select>
          {errores.tipo_documento && (
            <p className="mt-1 text-xs text-red-600">{errores.tipo_documento}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="documento" className="block text-sm font-semibold text-ink">
            {esNatural ? 'Número de cédula (sin puntos)' : 'Número de RIF (sin guiones)'} *
          </label>
          <input
            id="documento"
            type="text"
            inputMode="numeric"
            placeholder={esNatural ? 'Ej. 15432890' : 'Ej. 401234567'}
            value={proveedor.documento}
            onChange={(e) => onChange({ ...proveedor, documento: e.target.value })}
            className={CAMPO}
          />
          {errores.documento && <p className="mt-1 text-xs text-red-600">{errores.documento}</p>}
        </div>
      </div>

      {/* Campos específicos del subtipo */}
      {esNatural ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="nombres" className="block text-sm font-semibold text-ink">
              Nombres *
            </label>
            <input
              id="nombres"
              type="text"
              value={proveedor.nombres}
              onChange={(e) => onChange({ ...proveedor, nombres: e.target.value })}
              className={CAMPO}
            />
            {errores.nombres && <p className="mt-1 text-xs text-red-600">{errores.nombres}</p>}
          </div>

          <div>
            <label htmlFor="apellidos" className="block text-sm font-semibold text-ink">
              Apellidos *
            </label>
            <input
              id="apellidos"
              type="text"
              value={proveedor.apellidos}
              onChange={(e) => onChange({ ...proveedor, apellidos: e.target.value })}
              className={CAMPO}
            />
            {errores.apellidos && <p className="mt-1 text-xs text-red-600">{errores.apellidos}</p>}
          </div>

          <div>
            <label htmlFor="nacionalidad" className="block text-sm font-semibold text-ink">
              Nacionalidad *
            </label>
            <select
              id="nacionalidad"
              value={proveedor.nacionalidad}
              onChange={(e) => onChange({ ...proveedor, nacionalidad: e.target.value })}
              className={`${CAMPO} campo-select`}
            >
              {NACIONALIDADES.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="razon-social" className="block text-sm font-semibold text-ink">
              Razón social *
            </label>
            <input
              id="razon-social"
              type="text"
              placeholder="Ej. Residencias Ávila C.A."
              value={proveedor.razon_social}
              onChange={(e) => onChange({ ...proveedor, razon_social: e.target.value })}
              className={CAMPO}
            />
            {errores.razon_social && (
              <p className="mt-1 text-xs text-red-600">{errores.razon_social}</p>
            )}
          </div>

          <div>
            <label htmlFor="persona-contacto" className="block text-sm font-semibold text-ink">
              Persona de contacto *
            </label>
            <input
              id="persona-contacto"
              type="text"
              placeholder="Nombre completo del representante"
              value={proveedor.persona_contacto}
              onChange={(e) => onChange({ ...proveedor, persona_contacto: e.target.value })}
              className={CAMPO}
            />
            {errores.persona_contacto && (
              <p className="mt-1 text-xs text-red-600">{errores.persona_contacto}</p>
            )}
          </div>
        </div>
      )}

      {/* Contacto */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="correo" className="block text-sm font-semibold text-ink">
            Correo electrónico *
          </label>
          <input
            id="correo"
            type="email"
            placeholder="correo@ejemplo.com"
            value={proveedor.correo}
            onChange={(e) => onChange({ ...proveedor, correo: e.target.value })}
            className={CAMPO}
          />
          {errores.correo && <p className="mt-1 text-xs text-red-600">{errores.correo}</p>}
        </div>

        <div>
          <label htmlFor="tel-movil" className="block text-sm font-semibold text-ink">
            Teléfono móvil *
          </label>
          <input
            id="tel-movil"
            type="tel"
            placeholder="0414-1234567"
            value={proveedor.telefono_movil}
            onChange={(e) => onChange({ ...proveedor, telefono_movil: e.target.value })}
            className={CAMPO}
          />
          {errores.telefono_movil && (
            <p className="mt-1 text-xs text-red-600">{errores.telefono_movil}</p>
          )}
        </div>

        <div>
          <label htmlFor="tel-local" className="block text-sm font-semibold text-ink">
            Teléfono local (opcional)
          </label>
          <input
            id="tel-local"
            type="tel"
            placeholder="0212-1234567"
            value={proveedor.telefono_local}
            onChange={(e) => onChange({ ...proveedor, telefono_local: e.target.value })}
            className={CAMPO}
          />
          {errores.telefono_local && (
            <p className="mt-1 text-xs text-red-600">{errores.telefono_local}</p>
          )}
        </div>
      </div>

      {/* Foto opcional del proveedor con consentimiento explícito */}
      {esNatural && (
        <div className="rounded-control border border-line bg-surface p-4">
          <div className="flex items-center gap-2 text-unimet-blue">
            <Camera aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            <p className="text-sm font-semibold">Fotografía del propietario (opcional)</p>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Ayuda a generar confianza con los estudiantes. Solo será visible para estudiantes de la
            UNIMET que hayan iniciado sesión.
          </p>

          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={proveedor.foto_consentimiento}
              onChange={(e) => {
                const checked = e.target.checked;
                if (!checked && proveedor.foto_preview) {
                  URL.revokeObjectURL(proveedor.foto_preview);
                }
                onChange({
                  ...proveedor,
                  foto_consentimiento: checked,
                  ...(checked ? {} : { foto_archivo: null, foto_preview: '' }),
                });
              }}
              className="mt-0.5 size-4 rounded border-line accent-unimet-orange"
            />
            <span>
              Doy mi consentimiento para mostrar mi fotografía únicamente a estudiantes verificados
              con sesión iniciada.
            </span>
          </label>
          {errores.foto_consentimiento && (
            <p className="mt-1 text-xs text-red-600">{errores.foto_consentimiento}</p>
          )}

          {proveedor.foto_consentimiento && (
            <div className="mt-3.5 flex flex-wrap items-center gap-4">
              {proveedor.foto_preview ? (
                <div className="flex items-center gap-3">
                  <img
                    src={proveedor.foto_preview}
                    alt="Vista previa del proveedor"
                    className="size-16 rounded-full border border-line object-cover shadow-soft"
                  />
                  <button
                    type="button"
                    onClick={handleQuitarFoto}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Quitar foto
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFotoChange}
                  className="text-xs text-ink-muted file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-control file:border-0 file:bg-unimet-blue file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-unimet-blue-dark"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
