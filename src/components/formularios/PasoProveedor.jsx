import { Building2, FileText, ShieldCheck, Trash2, Upload, User } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import { NACIONALIDADES } from '../../lib/postulacionValidation';

const CAMPO =
  'mt-1.5 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function PasoProveedor({ proveedor, errores, onChange }) {
  const esNatural = proveedor.tipo_proveedor === 'N';

  function handleTipoChange(nuevoTipo) {
    if (nuevoTipo === proveedor.tipo_proveedor) return;
    onChange({
      ...proveedor,
      tipo_proveedor: nuevoTipo,
      tipo_documento: nuevoTipo === 'N' ? 'V' : 'J',
      documento: '',
    });
  }

  function handleDocumentoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (proveedor.documento_identidad_preview) {
      URL.revokeObjectURL(proveedor.documento_identidad_preview);
    }
    const esImagen = file.type.startsWith('image/');
    onChange({
      ...proveedor,
      documento_identidad_archivo: file,
      documento_identidad_preview: esImagen ? URL.createObjectURL(file) : '',
      documento_identidad_nombre: file.name,
    });
  }

  function handleQuitarDocumento() {
    if (proveedor.documento_identidad_preview) {
      URL.revokeObjectURL(proveedor.documento_identidad_preview);
    }
    onChange({
      ...proveedor,
      documento_identidad_archivo: null,
      documento_identidad_preview: '',
      documento_identidad_nombre: '',
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-h3 text-unimet-blue">1. Datos del proveedor</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Esta información es estrictamente privada y la usa únicamente el equipo administrador de
          RESIMET (DDBE) para verificar tu identidad. Nunca se muestra a los estudiantes ni al
          público.
        </p>
      </div>

      {/* Selector Persona Natural vs Organización */}
      <div>
        <span className="block text-sm font-semibold text-ink">
          Tipo de proveedor
          <AyudaCampo
            titulo="¿Cuál opción elegir?"
            ejemplos={[
              'Persona natural: si eres dueño particular de una casa, apartamento o habitación (cédula V o E).',
              'Organización o residencia: si administras una posada, empresa o residencia estudiantil con RIF (J o G).',
            ]}
          />
        </span>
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
            className={`campo-select ${CAMPO}`}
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
            <AyudaCampo
              titulo={esNatural ? 'Formato de cédula' : 'Formato de RIF'}
              ejemplos={esNatural ? ['15432890', '9876543'] : ['401234567', '309876541']}
              nota="Guarda este dato: lo necesitarás junto con el código RES-XXX para actualizar o confirmar vigencia."
            />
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
              placeholder="Ej. María Elena"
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
              placeholder="Ej. Pérez Rodríguez"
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
              className={`campo-select ${CAMPO}`}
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
            <AyudaCampo
              titulo="Correo de contacto"
              ejemplos={['propietario@gmail.com', 'administracion@residencia.com']}
              nota="Aquí recibirás tu confirmación de postulación y el aviso mensual para renovar vigencia."
            />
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
            Teléfono móvil / WhatsApp *
            <AyudaCampo
              titulo="Formato recomendado"
              ejemplos={['0414-1234567', '+58 412 5550199']}
            />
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

      {/* Documento de identidad obligatorio (privado solo-admin DDBE/RESIMET) */}
      <div className="rounded-control border border-unimet-blue-200 bg-surface p-4">
        <div className="flex items-center gap-2 text-unimet-blue">
          <ShieldCheck aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
          <p className="text-sm font-semibold">
            {esNatural
              ? 'Foto o PDF de tu cédula de identidad *'
              : 'Foto o PDF del RIF y cédula del representante *'}
            <AyudaCampo
              titulo="Documento de verificación"
              ejemplos={[
                'Fotografía nítida y legible de tu cédula de identidad (JPG, PNG o WEBP).',
                'O copia escaneada en formato PDF (máximo 5 MB).',
              ]}
              nota="Este archivo se guarda en un espacio privado al que únicamente tienen acceso los administradores de RESIMET. Los estudiantes nunca lo verán."
            />
          </p>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Requisito obligatorio de verificación. Solo lo consultan los administradores de la DDBE /
          RESIMET; los estudiantes nunca ven tu documento ni tu fotografía.
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-4">
          {proveedor.documento_identidad_archivo ? (
            <div className="flex flex-wrap items-center gap-3">
              {proveedor.documento_identidad_preview ? (
                <img
                  src={proveedor.documento_identidad_preview}
                  alt="Vista previa del documento de identidad"
                  className="h-16 w-24 rounded-control border border-line object-cover shadow-soft"
                />
              ) : (
                <div className="flex items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-medium text-unimet-blue">
                  <FileText aria-hidden="true" className="size-4 shrink-0" />
                  <span className="max-w-52 truncate">{proveedor.documento_identidad_nombre}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleQuitarDocumento}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                Cambiar archivo
              </button>
            </div>
          ) : (
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-control bg-unimet-blue px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-unimet-blue-dark">
              <Upload aria-hidden="true" className="size-4" />
              Adjuntar documento (JPG, PNG o PDF)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleDocumentoChange}
                className="hidden"
              />
            </label>
          )}
        </div>

        {errores.documento_identidad_archivo && (
          <p className="mt-2 text-xs text-red-600">{errores.documento_identidad_archivo}</p>
        )}
      </div>
    </div>
  );
}
