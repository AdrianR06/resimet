import { NACIONALIDADES } from '../../lib/postulacionValidation';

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
        <h2 className="text-xl font-bold text-unimet-blue">1. Datos del proveedor</h2>
        <p className="mt-1 text-sm text-slate-600">
          Esta información es privada y la usa únicamente la DDBE para verificar tu identidad y
          coordinar el proceso. Nunca se publica en el catálogo.
        </p>
      </div>

      {/* Selector Persona Natural vs Organización */}
      <div>
        <span className="block text-sm font-medium text-slate-700">Tipo de proveedor</span>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleTipoChange('N')}
            className={`rounded-xl border p-4 text-left transition-colors ${
              esNatural
                ? 'border-unimet-orange bg-unimet-orange/5 ring-1 ring-unimet-orange'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <p className="font-semibold text-unimet-blue">Persona natural</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Propietario o particular con cédula (V / E).
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleTipoChange('O')}
            className={`rounded-xl border p-4 text-left transition-colors ${
              !esNatural
                ? 'border-unimet-orange bg-unimet-orange/5 ring-1 ring-unimet-orange'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <p className="font-semibold text-unimet-blue">Organización o residencia</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Empresa, posada o residencia estudiantil con RIF (J / G).
            </p>
          </button>
        </div>
      </div>

      {/* Documento de identidad */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="tipo-doc" className="block text-sm font-medium text-slate-700">
            {esNatural ? 'Prefijo cédula' : 'Prefijo RIF'}
          </label>
          <select
            id="tipo-doc"
            value={proveedor.tipo_documento}
            onChange={(e) => onChange({ ...proveedor, tipo_documento: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          >
            {esNatural ? (
              <>
                <option value="V">V — Venezolano</option>
                <option value="E">E — Extranjero</option>
              </>
            ) : (
              <>
                <option value="J">J — Jurídico</option>
                <option value="G">G — Gubernamental</option>
              </>
            )}
          </select>
          {errores.tipo_documento && (
            <p className="mt-1 text-xs text-red-600">{errores.tipo_documento}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="documento" className="block text-sm font-medium text-slate-700">
            {esNatural ? 'Número de cédula (sin puntos)' : 'Número de RIF (sin guiones)'} *
          </label>
          <input
            id="documento"
            type="text"
            inputMode="numeric"
            placeholder={esNatural ? 'Ej. 15432890' : 'Ej. 401234567'}
            value={proveedor.documento}
            onChange={(e) => onChange({ ...proveedor, documento: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.documento && <p className="mt-1 text-xs text-red-600">{errores.documento}</p>}
        </div>
      </div>

      {/* Campos específicos del subtipo */}
      {esNatural ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="nombres" className="block text-sm font-medium text-slate-700">
              Nombres *
            </label>
            <input
              id="nombres"
              type="text"
              value={proveedor.nombres}
              onChange={(e) => onChange({ ...proveedor, nombres: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
            />
            {errores.nombres && <p className="mt-1 text-xs text-red-600">{errores.nombres}</p>}
          </div>

          <div>
            <label htmlFor="apellidos" className="block text-sm font-medium text-slate-700">
              Apellidos *
            </label>
            <input
              id="apellidos"
              type="text"
              value={proveedor.apellidos}
              onChange={(e) => onChange({ ...proveedor, apellidos: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
            />
            {errores.apellidos && <p className="mt-1 text-xs text-red-600">{errores.apellidos}</p>}
          </div>

          <div>
            <label htmlFor="nacionalidad" className="block text-sm font-medium text-slate-700">
              Nacionalidad *
            </label>
            <select
              id="nacionalidad"
              value={proveedor.nacionalidad}
              onChange={(e) => onChange({ ...proveedor, nacionalidad: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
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
            <label htmlFor="razon-social" className="block text-sm font-medium text-slate-700">
              Razón social *
            </label>
            <input
              id="razon-social"
              type="text"
              placeholder="Ej. Residencias Ávila C.A."
              value={proveedor.razon_social}
              onChange={(e) => onChange({ ...proveedor, razon_social: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
            />
            {errores.razon_social && (
              <p className="mt-1 text-xs text-red-600">{errores.razon_social}</p>
            )}
          </div>

          <div>
            <label htmlFor="persona-contacto" className="block text-sm font-medium text-slate-700">
              Persona de contacto *
            </label>
            <input
              id="persona-contacto"
              type="text"
              placeholder="Nombre completo del representante"
              value={proveedor.persona_contacto}
              onChange={(e) => onChange({ ...proveedor, persona_contacto: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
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
          <label htmlFor="correo" className="block text-sm font-medium text-slate-700">
            Correo electrónico *
          </label>
          <input
            id="correo"
            type="email"
            placeholder="correo@ejemplo.com"
            value={proveedor.correo}
            onChange={(e) => onChange({ ...proveedor, correo: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.correo && <p className="mt-1 text-xs text-red-600">{errores.correo}</p>}
        </div>

        <div>
          <label htmlFor="tel-movil" className="block text-sm font-medium text-slate-700">
            Teléfono móvil *
          </label>
          <input
            id="tel-movil"
            type="tel"
            placeholder="0414-1234567"
            value={proveedor.telefono_movil}
            onChange={(e) => onChange({ ...proveedor, telefono_movil: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.telefono_movil && (
            <p className="mt-1 text-xs text-red-600">{errores.telefono_movil}</p>
          )}
        </div>

        <div>
          <label htmlFor="tel-local" className="block text-sm font-medium text-slate-700">
            Teléfono local (opcional)
          </label>
          <input
            id="tel-local"
            type="tel"
            placeholder="0212-1234567"
            value={proveedor.telefono_local}
            onChange={(e) => onChange({ ...proveedor, telefono_local: e.target.value })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-unimet-blue focus:outline-none"
          />
          {errores.telefono_local && (
            <p className="mt-1 text-xs text-red-600">{errores.telefono_local}</p>
          )}
        </div>
      </div>

      {/* Foto opcional del proveedor con consentimiento explícito */}
      {esNatural && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-unimet-blue">
            Fotografía del propietario (opcional)
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Ayuda a generar confianza con los estudiantes. Solo será visible para estudiantes de la
            UNIMET que hayan iniciado sesión.
          </p>

          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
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
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-unimet-orange"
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
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {proveedor.foto_preview ? (
                <div className="flex items-center gap-3">
                  <img
                    src={proveedor.foto_preview}
                    alt="Vista previa del proveedor"
                    className="h-16 w-16 rounded-full border border-slate-300 object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleQuitarFoto}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Quitar foto
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFotoChange}
                  className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-unimet-blue file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-unimet-blue-dark"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
