import { useState } from 'react';
import { CalendarClock, CircleCheck, GraduationCap, Save, UserCheck } from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { supabase } from '../../lib/supabase';

const ESTADOS_VENEZUELA = [
  'Amazonas',
  'Anzoátegui',
  'Apure',
  'Aragua',
  'Barinas',
  'Bolívar',
  'Carabobo',
  'Cojedes',
  'Delta Amacuro',
  'Distrito Capital',
  'Falcón',
  'Guárico',
  'La Guaira',
  'Lara',
  'Mérida',
  'Miranda',
  'Monagas',
  'Nueva Esparta',
  'Portuguesa',
  'Sucre',
  'Táchira',
  'Trujillo',
  'Yaracuy',
  'Zulia',
  'Exterior',
];

const GENEROS = [
  { value: '', label: 'Prefiero no indicarlo' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'otro', label: 'Otro' },
  { value: 'prefiero_no_decir', label: 'Prefiero no decir' },
];

const VIAS_INGRESO = [
  { value: 'PDU', label: 'PDU (Prueba Diagnóstica de Ubicación)' },
  { value: 'CPES', label: 'CPES (Curso de Preparación para Estudios Superiores)' },
  { value: 'BI', label: 'BI (Bachillerato Internacional)' },
  { value: 'Extension', label: 'Extensión / Convenio' },
];

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function esFechaMuyLejana(iso) {
  if (!iso) return false;
  const objetivo = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(objetivo.getTime())) return false;
  const limite = new Date();
  limite.setMonth(limite.getMonth() + 6);
  return objetivo > limite;
}

export default function FormularioPerfilEstudiante({
  user,
  perfilInicial,
  programasIniciales = [],
  programasCatalogo = [],
  onGuardado,
  onCancelar,
}) {
  const esEdicion = Boolean(perfilInicial);
  const esCorreoUnimet = (user?.email || '').toLowerCase().endsWith('@correo.unimet.edu.ve');

  const [datos, setDatos] = useState({
    rol: perfilInicial?.rol || (esCorreoUnimet ? 'actual' : 'aspirante'),
    carnet: perfilInicial?.carnet || '',
    cedula: perfilInicial?.cedula || '',
    via_ingreso: perfilInicial?.via_ingreso || '',
    fecha_probable_ingreso: perfilInicial?.fecha_probable_ingreso || '',
    nombres: perfilInicial?.nombres || user?.user_metadata?.given_name || '',
    apellidos: perfilInicial?.apellidos || user?.user_metadata?.family_name || '',
    telefono: perfilInicial?.telefono || '',
    genero: perfilInicial?.genero || '',
    fecha_nacimiento: perfilInicial?.fecha_nacimiento || '',
    estado_procedencia: perfilInicial?.estado_procedencia || '',
  });
  const [programaIds, setProgramaIds] = useState(programasIniciales);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState('');

  const esActual = datos.rol === 'actual';
  const fechaLejana = !esActual && esFechaMuyLejana(datos.fecha_probable_ingreso);

  const cambiar = (campo) => (e) => setDatos((prev) => ({ ...prev, [campo]: e.target.value }));

  function togglePrograma(id) {
    setProgramaIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function validar() {
    const errs = {};

    if (!datos.nombres.trim()) errs.nombres = 'Ingresa tus nombres.';
    if (!datos.apellidos.trim()) errs.apellidos = 'Ingresa tus apellidos.';

    if (esActual) {
      if (!datos.carnet.trim() || datos.carnet.trim().length < 6) {
        errs.carnet = 'Ingresa tu número de carnet UNIMET (mínimo 6 caracteres).';
      }
    } else {
      const cedLimpia = datos.cedula.replace(/[.\-\s]/g, '');
      if (!/^\d{6,10}$/.test(cedLimpia)) {
        errs.cedula = 'Ingresa tu número de cédula sin puntos (6 a 10 dígitos).';
      }
      if (!datos.via_ingreso) {
        errs.via_ingreso = 'Selecciona tu vía de ingreso a la UNIMET (PDU, CPES, BI o Extensión).';
      }
      if (!datos.fecha_probable_ingreso) {
        errs.fecha_probable_ingreso = 'Indica tu fecha probable de inicio de estudios.';
      }
    }

    if (datos.telefono.trim() && !/^[+\d][\d\s()-]{6,18}$/.test(datos.telefono.trim())) {
      errs.telefono = 'Ingresa un número de teléfono válido (ej. 0414-1234567).';
    }

    if (programaIds.length === 0) {
      errs.programas = 'Selecciona al menos una carrera o programa.';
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

    setGuardando(true);

    const payloadBase = {
      rol: datos.rol,
      carnet: esActual ? datos.carnet.trim() : null,
      cedula: !esActual && datos.cedula.trim() ? datos.cedula.replace(/[.\-\s]/g, '') : null,
      via_ingreso: !esActual && datos.via_ingreso ? datos.via_ingreso : null,
      fecha_probable_ingreso:
        !esActual && datos.fecha_probable_ingreso ? datos.fecha_probable_ingreso : null,
      comprobante_admision: null,
      nombres: datos.nombres.trim(),
      apellidos: datos.apellidos.trim(),
      telefono: datos.telefono.trim() || null,
      genero: datos.genero || null,
      fecha_nacimiento: datos.fecha_nacimiento || null,
      estado_procedencia: datos.estado_procedencia || null,
    };

    const { error: perfilErr } = esEdicion
      ? await supabase.from('estudiante').update(payloadBase).eq('id', user.id)
      : await supabase.from('estudiante').insert({
          id: user.id,
          ...payloadBase,
          // Regla RLS: @correo.unimet.edu.ve se verifica de forma automática; el resto queda pendiente.
          verificado: esCorreoUnimet,
        });

    if (perfilErr) {
      setGuardando(false);
      setErrorServidor(
        perfilErr.code === '23505'
          ? 'Ese número de carnet ya está registrado en otra cuenta.'
          : `No pudimos guardar tu perfil: ${perfilErr.message}`
      );
      return;
    }

    // Sincronizar programas académicos en tabla puente estudiante_programa
    const { error: delErr } = await supabase
      .from('estudiante_programa')
      .delete()
      .eq('estudiante_id', user.id);

    if (!delErr && programaIds.length > 0) {
      const { error: insErr } = await supabase.from('estudiante_programa').insert(
        programaIds.map((programa_id) => ({
          estudiante_id: user.id,
          programa_id,
        }))
      );
      if (insErr) {
        setGuardando(false);
        setErrorServidor(`Perfil guardado, pero falló guardar tu carrera: ${insErr.message}`);
        return;
      }
    }

    setGuardando(false);
    onGuardado();
  }

  return (
    <Card className="entrada border border-line p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div className="max-w-prose">
          <p className="text-label font-semibold text-unimet-orange-ink uppercase">
            {esEdicion ? 'Actualizar datos' : 'Paso único de registro'}
          </p>
          <h2 className="mt-1.5 text-h2 text-unimet-blue">
            {esEdicion ? 'Tu perfil estudiantil' : 'Completa tu perfil en RESIMET'}
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Solo llenas estos datos una vez. Con tu perfil activo podrás solicitar residencias,
            guardar favoritos, enviar consultas a RESIMET, registrar solicitudes de búsqueda y
            reportar incidencias.
          </p>
        </div>

        <div className="rounded-control border border-unimet-blue-100 bg-unimet-blue-50 px-3.5 py-2 text-xs text-unimet-blue">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CircleCheck aria-hidden="true" className="size-4" />
            {esCorreoUnimet
              ? 'Verificación automática UNIMET'
              : 'Correo externo (verificación RESIMET)'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
        {/* Pregunta principal: Estudiante actual vs Aspirante */}
        <div>
          <span className="block text-sm font-semibold text-ink">
            ¿Eres estudiante actual o aspirante de nuevo ingreso? *
          </span>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDatos((prev) => ({ ...prev, rol: 'actual' }))}
              className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors ${
                esActual
                  ? 'border-unimet-blue bg-unimet-blue-50 ring-1 ring-unimet-blue'
                  : 'border-line bg-white hover:border-unimet-blue/40'
              }`}
            >
              <GraduationCap
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-unimet-blue"
              />
              <div>
                <p className="font-semibold text-ink">Estudiante actual</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Ya cursas estudios en la UNIMET y cuentas con tu número de carnet.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDatos((prev) => ({ ...prev, rol: 'aspirante' }))}
              className={`flex items-start gap-3 rounded-control border p-4 text-left transition-colors ${
                !esActual
                  ? 'border-unimet-blue bg-unimet-blue-50 ring-1 ring-unimet-blue'
                  : 'border-line bg-white hover:border-unimet-blue/40'
              }`}
            >
              <UserCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-unimet-blue" />
              <div>
                <p className="font-semibold text-ink">Aspirante de nuevo ingreso</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Estás por iniciar estudios en la UNIMET (PDU, CPES, BI o Extensión).
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Documento y vía de ingreso según el rol */}
        {esActual ? (
          <div className="max-w-sm">
            <label htmlFor="est-carnet" className="mb-1.5 block text-sm font-semibold text-ink">
              Número de carnet UNIMET *
              <AyudaCampo
                titulo="Carnet UNIMET"
                ejemplos={['20231110456', '20241120123']}
                nota="Es el código numérico de 11 dígitos que aparece en tu carnet estudiantil o portal académico."
              />
            </label>
            <input
              id="est-carnet"
              type="text"
              maxLength={12}
              placeholder="Ej. 20231110456"
              value={datos.carnet}
              onChange={cambiar('carnet')}
              className={CAMPO}
            />
            {errores.carnet && <p className="mt-1 text-xs text-red-600">{errores.carnet}</p>}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="est-cedula" className="mb-1.5 block text-sm font-semibold text-ink">
                  Cédula de identidad *
                  <AyudaCampo
                    titulo="Cédula sin puntos"
                    ejemplos={['30123456', '31456789']}
                    nota="Escribe solo los números, sin prefijo ni puntos."
                  />
                </label>
                <input
                  id="est-cedula"
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="Ej. 30123456"
                  value={datos.cedula}
                  onChange={cambiar('cedula')}
                  className={CAMPO}
                />
                {errores.cedula && <p className="mt-1 text-xs text-red-600">{errores.cedula}</p>}
              </div>

              <div>
                <label htmlFor="est-via" className="mb-1.5 block text-sm font-semibold text-ink">
                  Vía de ingreso *
                  <AyudaCampo
                    titulo="Vías de ingreso UNIMET"
                    ejemplos={[
                      'PDU: Prueba Diagnóstica de Ubicación',
                      'CPES: Curso de Preparación para Estudios Superiores',
                      'BI: Bachillerato Internacional',
                      'Extensión: Programas de extensión o convenios',
                    ]}
                  />
                </label>
                <select
                  id="est-via"
                  value={datos.via_ingreso}
                  onChange={cambiar('via_ingreso')}
                  className={`campo-select ${CAMPO}`}
                >
                  <option value="">Selecciona una vía…</option>
                  {VIAS_INGRESO.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>
                {errores.via_ingreso && (
                  <p className="mt-1 text-xs text-red-600">{errores.via_ingreso}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="est-fecha-ing"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  Fecha probable de ingreso *
                  <AyudaCampo
                    titulo="Fecha probable de ingreso"
                    ejemplos={[
                      'Inicio del trimestre de enero (ej. 12/01/2027)',
                      'Inicio del trimestre de abril o septiembre',
                    ]}
                    nota="Ayuda a RESIMET a orientarte según lapsos viables de disponibilidad."
                  />
                </label>
                <input
                  id="est-fecha-ing"
                  type="date"
                  value={datos.fecha_probable_ingreso}
                  onChange={cambiar('fecha_probable_ingreso')}
                  className={CAMPO}
                />
                {errores.fecha_probable_ingreso && (
                  <p className="mt-1 text-xs text-red-600">{errores.fecha_probable_ingreso}</p>
                )}
              </div>
            </div>

            {fechaLejana && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-control border border-unimet-orange-100 bg-unimet-orange-50/70 p-3.5 text-xs text-ink"
              >
                <CalendarClock
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-unimet-orange-ink"
                />
                <span>
                  Tu fecha estimada de ingreso es a más de 6 meses. Puedes explorar el catálogo como
                  referencia, pero ten en cuenta que la disponibilidad real y los precios suelen
                  confirmarse entre 1 y 2 meses antes del inicio del trimestre.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Datos personales */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="est-nombres" className="mb-1.5 block text-sm font-semibold text-ink">
              Nombres *
            </label>
            <input
              id="est-nombres"
              type="text"
              maxLength={80}
              value={datos.nombres}
              onChange={cambiar('nombres')}
              className={CAMPO}
            />
            {errores.nombres && <p className="mt-1 text-xs text-red-600">{errores.nombres}</p>}
          </div>

          <div>
            <label htmlFor="est-apellidos" className="mb-1.5 block text-sm font-semibold text-ink">
              Apellidos *
            </label>
            <input
              id="est-apellidos"
              type="text"
              maxLength={80}
              value={datos.apellidos}
              onChange={cambiar('apellidos')}
              className={CAMPO}
            />
            {errores.apellidos && <p className="mt-1 text-xs text-red-600">{errores.apellidos}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="est-tel" className="mb-1.5 block text-sm font-semibold text-ink">
              Teléfono móvil
              <AyudaCampo
                titulo="Teléfono de contacto"
                ejemplos={['0414-1234567', '+58 412 5551234']}
              />
            </label>
            <input
              id="est-tel"
              type="tel"
              maxLength={20}
              placeholder="0414-1234567"
              value={datos.telefono}
              onChange={cambiar('telefono')}
              className={CAMPO}
            />
            {errores.telefono && <p className="mt-1 text-xs text-red-600">{errores.telefono}</p>}
          </div>

          <div>
            <label htmlFor="est-estado" className="mb-1.5 block text-sm font-semibold text-ink">
              Estado de procedencia
            </label>
            <select
              id="est-estado"
              value={datos.estado_procedencia}
              onChange={cambiar('estado_procedencia')}
              className={`campo-select ${CAMPO}`}
            >
              <option value="">Selecciona tu estado…</option>
              {ESTADOS_VENEZUELA.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="est-genero" className="mb-1.5 block text-sm font-semibold text-ink">
              Género (opcional)
            </label>
            <select
              id="est-genero"
              value={datos.genero}
              onChange={cambiar('genero')}
              className={`campo-select ${CAMPO}`}
            >
              {GENEROS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-w-xs">
          <label htmlFor="est-fnac" className="mb-1.5 block text-sm font-semibold text-ink">
            Fecha de nacimiento (opcional)
          </label>
          <input
            id="est-fnac"
            type="date"
            value={datos.fecha_nacimiento}
            onChange={cambiar('fecha_nacimiento')}
            className={CAMPO}
          />
        </div>

        {/* Carreras / Programas UNIMET */}
        <div>
          <span className="block text-sm font-semibold text-ink">
            Carrera o programa académico *
          </span>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Puedes elegir más de uno si cursas doble titulación.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {programasCatalogo.map((p) => {
              const activo = programaIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePrograma(p.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    activo
                      ? 'border-unimet-blue bg-unimet-blue text-white'
                      : 'border-line bg-white text-ink hover:border-unimet-blue'
                  }`}
                >
                  {activo ? '✓ ' : ''}
                  {p.nombre}
                </button>
              );
            })}
          </div>
          {errores.programas && <p className="mt-1.5 text-xs text-red-600">{errores.programas}</p>}
        </div>

        {errorServidor && (
          <div
            role="alert"
            className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            {errorServidor}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
          {onCancelar && (
            <Button variant="outline" onClick={onCancelar} disabled={guardando}>
              Cancelar
            </Button>
          )}
          <Button type="submit" variant="primary" icon={Save} disabled={guardando}>
            {guardando
              ? 'Guardando perfil…'
              : esEdicion
                ? 'Guardar cambios'
                : 'Guardar y activar mi cuenta'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
