import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Trash2 } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import Button from '../ui/Button';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const MOTIVOS_BAJA = [
  { value: 'alquilada', label: 'Ya fue alquilada' },
  { value: 'retirada', label: 'Retiro temporal o definitivo del catálogo' },
  { value: 'otro', label: 'Otro motivo' },
];

const INICIAL = {
  codigo: '',
  tipo_documento: 'V',
  documento: '',
  correo: '',
  motivo: 'alquilada',
  alquilada_a_unimet: '',
  comentario: '',
};

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function FormularioBaja() {
  const [datos, setDatos] = useState(INICIAL);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState('');
  const [confirmacion, setConfirmacion] = useState(null);

  const actualizar = (campo) => (e) => {
    const valor = e.target.value;
    setDatos((prev) => ({
      ...prev,
      [campo]: valor,
      ...(campo === 'motivo' && valor !== 'alquilada' ? { alquilada_a_unimet: '' } : {}),
    }));
  };

  function validar() {
    const errs = {};
    const codigoLimpio = datos.codigo.trim().toUpperCase();
    const docLimpio = datos.documento.replace(/[.\-\s]/g, '');

    if (!/^RES-\d{3,}$/.test(codigoLimpio)) {
      errs.codigo = 'Ingresa un código válido con el formato RES-001.';
    }

    if (['V', 'E'].includes(datos.tipo_documento)) {
      if (!/^\d{6,9}$/.test(docLimpio)) {
        errs.documento = 'Ingresa una cédula válida (6 a 9 dígitos sin puntos).';
      }
    } else if (!/^\d{8,10}$/.test(docLimpio)) {
      errs.documento = 'Ingresa un RIF válido (8 a 10 dígitos sin guiones).';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) {
      errs.correo = 'Ingresa el correo electrónico con el que registraste la residencia.';
    }

    if (datos.motivo === 'alquilada' && !datos.alquilada_a_unimet) {
      errs.alquilada_a_unimet = 'Indica si fue alquilada a un estudiante de la UNIMET.';
    }

    return errs;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorServidor('');

    const errs = validar();
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;

    if (!supabase) {
      setErrorServidor('Supabase aún no está configurado en este entorno.');
      return;
    }

    setEnviando(true);

    const { data, error } = await supabase.rpc('registrar_baja_proveedor', {
      p_codigo: datos.codigo.trim().toUpperCase(),
      p_tipo_documento: datos.tipo_documento,
      p_documento: datos.documento.replace(/[.\-\s]/g, ''),
      p_correo: datos.correo.trim().toLowerCase(),
      p_motivo: datos.motivo,
      p_alquilada_a_unimet: datos.motivo === 'alquilada' ? datos.alquilada_a_unimet === 'si' : null,
      p_comentario: datos.comentario.trim() || null,
    });

    setEnviando(false);

    if (error) {
      setErrorServidor(
        error.message ||
          'No pudimos validar los datos de la unidad. Verifica el código, documento y correo.'
      );
      return;
    }

    setConfirmacion(data || { codigo: datos.codigo.trim().toUpperCase() });
    setDatos(INICIAL);
    setErrores({});
  }

  if (confirmacion) {
    return (
      <section
        role="status"
        className="rounded-card border border-emerald-200 bg-white p-6 shadow-soft sm:p-8"
      >
        <CircleCheck aria-hidden="true" strokeWidth={1.5} className="size-9 text-emerald-600" />
        <h2 className="mt-4 text-h3 text-ink">Unidad dada de baja</h2>
        <p className="mt-2 text-sm text-ink-muted">
          La unidad{' '}
          <span className="rounded bg-surface-strong px-2 py-0.5 font-mono font-bold text-unimet-blue">
            {confirmacion.codigo}
          </span>{' '}
          fue retirada automáticamente del catálogo público. Su historial se conserva para las
          estadísticas de la DDBE y podrás solicitar su republicación cuando vuelva a estar
          disponible.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setConfirmacion(null)}>
            Dar de baja otra unidad
          </Button>
          <Button variant="secondary" to="/catalogo">
            Ver catálogo público
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-unimet-blue">Dar de baja una unidad publicada</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Si ya alquilaste tu residencia o deseas retirarla del catálogo, ingresa el código de la
          unidad junto con el documento y correo que registraste al postularla. Saldrá del catálogo
          de inmediato.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        {/* Identificación de la unidad y del proveedor */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="baja-codigo" className="mb-1.5 block text-sm font-semibold text-ink">
              Código de la unidad *
              <AyudaCampo
                titulo="Código de unidad"
                ejemplos={['RES-001', 'RES-007']}
                nota="Es el código que te entregó RESIMET al postular tu residencia."
              />
            </label>
            <input
              id="baja-codigo"
              type="text"
              placeholder="Ej. RES-007"
              value={datos.codigo}
              onChange={actualizar('codigo')}
              className={`${CAMPO} font-mono uppercase`}
            />
            {errores.codigo && <p className="mt-1 text-xs text-red-600">{errores.codigo}</p>}
          </div>

          <div>
            <label htmlFor="baja-tipo-doc" className="mb-1.5 block text-sm font-semibold text-ink">
              Tipo de documento *
            </label>
            <select
              id="baja-tipo-doc"
              value={datos.tipo_documento}
              onChange={actualizar('tipo_documento')}
              className={`${CAMPO} campo-select`}
            >
              <option value="V">V · Cédula venezolana</option>
              <option value="E">E · Cédula extranjera</option>
              <option value="J">J · RIF Jurídico</option>
              <option value="G">G · RIF Gubernamental</option>
            </select>
          </div>

          <div>
            <label htmlFor="baja-doc" className="mb-1.5 block text-sm font-semibold text-ink">
              Número de documento *
            </label>
            <input
              id="baja-doc"
              type="text"
              inputMode="numeric"
              placeholder="Sin puntos ni guiones"
              value={datos.documento}
              onChange={actualizar('documento')}
              className={CAMPO}
            />
            {errores.documento && <p className="mt-1 text-xs text-red-600">{errores.documento}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="baja-correo" className="mb-1.5 block text-sm font-semibold text-ink">
              Correo registrado del proveedor *
            </label>
            <input
              id="baja-correo"
              type="email"
              placeholder="correo@ejemplo.com"
              value={datos.correo}
              onChange={actualizar('correo')}
              className={CAMPO}
            />
            {errores.correo && <p className="mt-1 text-xs text-red-600">{errores.correo}</p>}
          </div>

          <div>
            <label htmlFor="baja-motivo" className="mb-1.5 block text-sm font-semibold text-ink">
              Motivo de la baja *
            </label>
            <select
              id="baja-motivo"
              value={datos.motivo}
              onChange={actualizar('motivo')}
              className={`${CAMPO} campo-select`}
            >
              {MOTIVOS_BAJA.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pregunta clave para estadísticas DDBE cuando fue alquilada */}
        {datos.motivo === 'alquilada' && (
          <fieldset className="rounded-xl border border-line bg-unimet-blue-50/60 p-4">
            <legend className="px-1 text-sm font-semibold text-unimet-blue">
              ¿La unidad fue alquilada a un estudiante de la UNIMET? *
            </legend>
            <p className="mt-0.5 text-xs text-ink-muted">
              Este dato nos ayuda a medir el impacto real del programa RESIMET.
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="radio"
                  name="alquilada_a_unimet"
                  value="si"
                  checked={datos.alquilada_a_unimet === 'si'}
                  onChange={actualizar('alquilada_a_unimet')}
                  className="h-4 w-4 accent-unimet-orange"
                />
                <span>Sí, a un estudiante UNIMET</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="radio"
                  name="alquilada_a_unimet"
                  value="no"
                  checked={datos.alquilada_a_unimet === 'no'}
                  onChange={actualizar('alquilada_a_unimet')}
                  className="h-4 w-4 accent-unimet-orange"
                />
                <span>No, fuera de la UNIMET</span>
              </label>
            </div>
            {errores.alquilada_a_unimet && (
              <p className="mt-1.5 text-xs text-red-600">{errores.alquilada_a_unimet}</p>
            )}
          </fieldset>
        )}

        <div>
          <label htmlFor="baja-comentario" className="mb-1.5 block text-sm font-semibold text-ink">
            Comentario adicional (opcional)
          </label>
          <textarea
            id="baja-comentario"
            rows={3}
            maxLength={1000}
            placeholder="Ej. Volverá a estar disponible el próximo trimestre"
            value={datos.comentario}
            onChange={actualizar('comentario')}
            className={`${CAMPO} resize-y`}
          />
        </div>

        {errorServidor && (
          <div
            role="alert"
            className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            {errorServidor}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <p className="text-xs text-ink-subtle">
            ¿Olvidaste tu código?{' '}
            <Link to="/contacto" className="font-semibold text-unimet-blue hover:underline">
              Escríbenos por Contacto
            </Link>
            .
          </p>

          <Button
            type="submit"
            variant="primary"
            icon={Trash2}
            disabled={enviando || !isSupabaseConfigured}
          >
            {enviando ? 'Registrando baja…' : 'Confirmar baja de unidad'}
          </Button>
        </div>
      </form>
    </section>
  );
}
