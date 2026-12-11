import { useState } from 'react';
import {
  CalendarClock,
  Check,
  CircleCheck,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import AyudaCampo from '../ui/AyudaCampo';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { CORREO_RESIDENCIAS } from '../../data/ddbe';
import { metaEstadoUnidad } from '../../data/estadosUnidad';
import { SEXOS_ACEPTADOS, TIPOS_INMUEBLE, TIPOS_UNIDAD } from '../../lib/postulacionValidation';
import { notificarEventoCorreo } from '../../lib/correos';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function labelDe(lista, valor) {
  return lista.find((item) => item.value === valor)?.label || valor;
}

function diasRestantesGracia(avisoIso) {
  if (!avisoIso) return null;
  const enviado = new Date(avisoIso);
  if (Number.isNaN(enviado.getTime())) return null;
  const vence = new Date(enviado.getTime() + 7 * 24 * 60 * 60 * 1000);
  const diffDias = Math.ceil((vence.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  return Math.max(0, diffDias);
}

export default function FormularioActualizarResidencia({ catalogos }) {
  const [cred, setCred] = useState({
    codigo: '',
    tipo_documento: 'V',
    documento: '',
    correo: '',
  });
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [residencia, setResidencia] = useState(null);

  const [editando, setEditando] = useState(false);
  const [formEdit, setFormEdit] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');

  async function buscarResidencia(event) {
    event.preventDefault();
    setErrorBusqueda('');
    setErrorAccion('');
    setMensajeExito('');

    const codigoLimpio = cred.codigo.trim().toUpperCase();
    const docLimpio = cred.documento.replace(/[.\-\s]/g, '');
    const correoLimpio = cred.correo.trim().toLowerCase();

    if (!/^RES-\d{3,}$/.test(codigoLimpio)) {
      setErrorBusqueda('Ingresa un código de residencia válido (ej. RES-007).');
      return;
    }
    if (!/^\d{6,10}$/.test(docLimpio)) {
      setErrorBusqueda('Ingresa tu número de cédula o RIF sin puntos ni guiones.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setErrorBusqueda('Ingresa el correo electrónico con el que registraste la residencia.');
      return;
    }
    if (!supabase) {
      setErrorBusqueda('Supabase no está configurado en este entorno.');
      return;
    }

    setBuscando(true);
    const { data, error } = await supabase.rpc('consultar_residencia_proveedor', {
      p_codigo: codigoLimpio,
      p_tipo_documento: cred.tipo_documento,
      p_documento: docLimpio,
      p_correo: correoLimpio,
    });
    setBuscando(false);

    if (error || !data) {
      setErrorBusqueda(
        error?.message ||
          'No encontramos una residencia que coincida con ese código, documento y correo.'
      );
      return;
    }

    setResidencia(data);
    setEditando(false);
  }

  function abrirEdicion() {
    if (!residencia) return;
    setErrorAccion('');
    setMensajeExito('');
    setFormEdit({
      titulo: residencia.titulo || '',
      descripcion: residencia.descripcion || '',
      precio_mensual: String(residencia.precio_mensual ?? ''),
      capacidad: String(residencia.capacidad ?? '1'),
      bano_privado: Boolean(residencia.bano_privado),
      sexo_aceptado: residencia.sexo_aceptado || 'indistinto',
      meses_deposito: String(residencia.meses_deposito ?? '0'),
      meses_adelantados: String(residencia.meses_adelantados ?? '0'),
      duracion_contrato_meses:
        residencia.duracion_contrato_meses != null
          ? String(residencia.duracion_contrato_meses)
          : '',
      disponible_desde: residencia.disponible_desde || '',
      politicas_convivencia: residencia.politicas_convivencia || '',
      problemas_servicios: residencia.problemas_servicios || '',
      otras_formas_pago: residencia.otras_formas_pago || '',
      servicio_ids: (residencia.servicio_ids || []).map(Number),
      forma_pago_ids: (residencia.forma_pago_ids || []).map(Number),
      comodidad_ids: (residencia.comodidad_ids || []).map(Number),
    });
    setEditando(true);
  }

  function toggleLista(campo, id) {
    setFormEdit((prev) => {
      const lista = prev[campo];
      const existe = lista.includes(id);
      return {
        ...prev,
        [campo]: existe ? lista.filter((x) => x !== id) : [...lista, id],
      };
    });
  }

  async function handleConfirmarVigencia() {
    if (!supabase || !residencia) return;
    setErrorAccion('');
    setMensajeExito('');
    setProcesando(true);

    const { data, error } = await supabase.rpc('confirmar_vigencia_proveedor', {
      p_codigo: residencia.codigo,
      p_tipo_documento: cred.tipo_documento,
      p_documento: cred.documento.replace(/[.\-\s]/g, ''),
      p_correo: cred.correo.trim().toLowerCase(),
    });

    setProcesando(false);
    if (error) {
      setErrorAccion(error.message || 'No pudimos confirmar la vigencia de tu residencia.');
      return;
    }

    notificarEventoCorreo('vigencia_confirmada', { codigo: residencia.codigo });

    setResidencia((prev) => ({
      ...prev,
      estado: data?.estado || prev.estado,
      fecha_ultima_confirmacion: data?.fecha_ultima_confirmacion || new Date().toISOString(),
      aviso_vigencia_enviado_en: null,
    }));
    setMensajeExito(
      residencia.estado === 'baja'
        ? `Residencia ${residencia.codigo} reactivada y confirmada por 30 días calendario.`
        : `Vigencia confirmada para ${residencia.codigo}. Tu publicación queda renovada por 30 días calendario.`
    );
  }

  async function handleGuardarActualizacion(event) {
    event.preventDefault();
    if (!supabase || !residencia || !formEdit) return;

    const precio = Number(formEdit.precio_mensual);
    if (!formEdit.titulo.trim() || formEdit.titulo.trim().length < 8) {
      setErrorAccion('El título debe tener al menos 8 caracteres.');
      return;
    }
    if (Number.isNaN(precio) || precio <= 0) {
      setErrorAccion('Ingresa un canon mensual válido mayor a 0 USD.');
      return;
    }
    if (formEdit.forma_pago_ids.length === 0) {
      setErrorAccion('Selecciona al menos una forma de pago aceptada.');
      return;
    }

    setErrorAccion('');
    setMensajeExito('');
    setProcesando(true);

    const { data: actData, error } = await supabase.rpc('solicitar_actualizacion_proveedor', {
      p_codigo: residencia.codigo,
      p_tipo_documento: cred.tipo_documento,
      p_documento: cred.documento.replace(/[.\-\s]/g, ''),
      p_correo: cred.correo.trim().toLowerCase(),
      p_cambios: {
        ...formEdit,
        precio_mensual: precio,
        capacidad: Number(formEdit.capacidad),
        meses_deposito: Number(formEdit.meses_deposito),
        meses_adelantados: Number(formEdit.meses_adelantados),
      },
    });

    setProcesando(false);
    if (error) {
      setErrorAccion(error.message || 'No se pudo enviar tu solicitud de actualización.');
      return;
    }

    if (actData?.actualizacion_id) {
      notificarEventoCorreo('actualizacion_recibida', {
        actualizacion_id: actData.actualizacion_id,
      });
    }

    setEditando(false);
    setResidencia((prev) => ({
      ...prev,
      estado:
        prev.estado === 'aprobada' || prev.estado === 'pendiente_confirmacion'
          ? 'actualizacion_en_revision'
          : prev.estado,
      tiene_actualizacion_pendiente: true,
      aviso_vigencia_enviado_en: null,
      fecha_ultima_confirmacion: new Date().toISOString(),
    }));
    setMensajeExito(
      `Actualización enviada para revisión de RESIMET (${CORREO_RESIDENCIAS}). Tu publicación actual permanece activa mientras validamos los cambios y tu ciclo mensual ha sido renovado.`
    );
  }

  const diasGracia = diasRestantesGracia(residencia?.aviso_vigencia_enviado_en);
  const formaOtros = catalogos.formasPago.find(
    (fp) => fp.nombre.trim().toLowerCase() === 'otros' || fp.nombre.trim().toLowerCase() === 'otro'
  );
  const seleccionoOtrosEdit =
    formEdit && formaOtros ? formEdit.forma_pago_ids.includes(formaOtros.id) : false;

  return (
    <Card as="section" className="entrada border border-line p-6 sm:p-8">
      <div>
        <h2 className="text-h3 text-unimet-blue">Actualizar residencia o confirmar vigencia</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Sin necesidad de crear cuenta ni contraseña. Verifica tu identidad con el{' '}
          <strong>código de tu residencia</strong>, tu <strong>cédula o RIF</strong> y el{' '}
          <strong>correo registrado</strong> para revisar tus datos publicados, confirmar vigencia
          en 1 clic o solicitar una actualización.
        </p>
      </div>

      {/* Paso 1: Verificación sin iniciar sesión */}
      <form onSubmit={buscarResidencia} className="mt-5 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="act-codigo" className="mb-1.5 block text-sm font-semibold text-ink">
              Código de residencia *
              <AyudaCampo
                titulo="Código de residencia"
                ejemplos={['RES-001', 'RES-014']}
                nota="Es el código que recibiste al postular tu residencia o en el correo mensual de RESIMET."
              />
            </label>
            <input
              id="act-codigo"
              type="text"
              placeholder="Ej. RES-007"
              value={cred.codigo}
              onChange={(e) => setCred((prev) => ({ ...prev, codigo: e.target.value }))}
              className={`${CAMPO} font-mono uppercase`}
            />
          </div>

          <div>
            <label htmlFor="act-tipo-doc" className="mb-1.5 block text-sm font-semibold text-ink">
              Tipo de documento *
            </label>
            <select
              id="act-tipo-doc"
              value={cred.tipo_documento}
              onChange={(e) => setCred((prev) => ({ ...prev, tipo_documento: e.target.value }))}
              className={`campo-select ${CAMPO}`}
            >
              <option value="V">V · Cédula venezolana</option>
              <option value="E">E · Cédula extranjera</option>
              <option value="J">J · RIF Jurídico</option>
              <option value="G">G · RIF Gubernamental</option>
            </select>
          </div>

          <div>
            <label htmlFor="act-doc" className="mb-1.5 block text-sm font-semibold text-ink">
              Cédula o RIF *
              <AyudaCampo
                titulo="Número sin puntos ni guiones"
                ejemplos={['15432890', '401234567']}
              />
            </label>
            <input
              id="act-doc"
              type="text"
              inputMode="numeric"
              placeholder="Sin puntos ni guiones"
              value={cred.documento}
              onChange={(e) => setCred((prev) => ({ ...prev, documento: e.target.value }))}
              className={CAMPO}
            />
          </div>

          <div>
            <label htmlFor="act-correo" className="mb-1.5 block text-sm font-semibold text-ink">
              Correo registrado *
              <AyudaCampo
                titulo="Correo electrónico registrado"
                ejemplos={['propietario@gmail.com']}
                nota="Debe coincidir con el correo que indicaste al postular tu residencia."
              />
            </label>
            <input
              id="act-correo"
              type="email"
              placeholder="correo@ejemplo.com"
              value={cred.correo}
              onChange={(e) => setCred((prev) => ({ ...prev, correo: e.target.value }))}
              className={CAMPO}
            />
          </div>
        </div>

        {errorBusqueda && (
          <div
            role="alert"
            className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            {errorBusqueda}
          </div>
        )}

        <Button
          type="submit"
          variant="secondary"
          icon={Search}
          disabled={buscando || !isSupabaseConfigured}
        >
          {buscando ? 'Verificando residencia…' : 'Buscar mi residencia'}
        </Button>
      </form>

      {/* Paso 2: Datos completos actuales + 2 botones (Confirmar vigencia / Actualizar datos) */}
      {residencia && (
        <div className="mt-7 space-y-5 border-t border-line pt-6">
          {diasGracia !== null && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-control border border-unimet-orange-100 bg-unimet-orange-50 p-4 text-sm text-ink"
            >
              <CalendarClock
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-unimet-orange-ink"
              />
              <div>
                <p className="font-semibold text-unimet-orange-ink">
                  Confirmación mensual pendiente ({diasGracia} día(s) restantes)
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Si no confirmas vigencia o actualizas tus datos en los 7 días calendario
                  posteriores al aviso mensual, la residencia se dará de baja automáticamente del
                  catálogo.
                </p>
              </div>
            </div>
          )}

          {mensajeExito && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-control border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {errorAccion && (
            <div
              role="alert"
              className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
            >
              {errorAccion}
            </div>
          )}

          {/* Resumen completo de los datos actuales */}
          <div className="rounded-control border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                    {residencia.codigo}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      metaEstadoUnidad(residencia.estado).badge
                    }`}
                  >
                    {metaEstadoUnidad(residencia.estado).label}
                  </span>
                  {residencia.tiene_actualizacion_pendiente &&
                    residencia.estado !== 'actualizacion_en_revision' && (
                      <span className="rounded-full bg-unimet-orange-100 px-2.5 py-0.5 text-xs font-semibold text-unimet-orange-ink">
                        Actualización en revisión
                      </span>
                    )}
                </div>
                <h3 className="mt-2 text-lg font-bold text-unimet-blue">{residencia.titulo}</h3>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Última confirmación de vigencia:{' '}
                  {residencia.fecha_ultima_confirmacion
                    ? new Date(residencia.fecha_ultima_confirmacion).toLocaleDateString('es-VE')
                    : 'Pendiente'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  icon={RefreshCw}
                  disabled={
                    procesando ||
                    ![
                      'aprobada',
                      'pendiente_confirmacion',
                      'baja',
                      'actualizacion_en_revision',
                    ].includes(residencia.estado)
                  }
                  onClick={handleConfirmarVigencia}
                >
                  {procesando
                    ? 'Procesando…'
                    : residencia.estado === 'baja'
                      ? 'Reactivar y confirmar vigencia'
                      : 'Confirmar vigencia'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Pencil}
                  disabled={
                    procesando ||
                    ![
                      'aprobada',
                      'pendiente_confirmacion',
                      'actualizacion_en_revision',
                      'sin_cupos',
                      'pendiente',
                    ].includes(residencia.estado)
                  }
                  onClick={abrirEdicion}
                >
                  Actualizar datos
                </Button>
              </div>
            </div>

            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-subtle">
                  Zona e inmueble (solo editable vía RESIMET)
                </dt>
                <dd className="font-semibold text-ink">
                  {residencia.zona_nombre} ({residencia.zona_municipio}) ·{' '}
                  {labelDe(TIPOS_INMUEBLE, residencia.tipo_inmueble)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle">Modalidad y capacidad</dt>
                <dd className="font-semibold text-ink">
                  {labelDe(TIPOS_UNIDAD, residencia.tipo_unidad)} · {residencia.capacidad} pers. ·{' '}
                  {residencia.bano_privado ? 'Baño privado' : 'Baño compartido'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle">Canon y condiciones</dt>
                <dd className="font-semibold tabular-nums text-unimet-blue">
                  ${Number(residencia.precio_mensual).toFixed(2)}/mes · Depósito:{' '}
                  {residencia.meses_deposito}m · Adelanto: {residencia.meses_adelantados}m
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle">Sexo aceptado</dt>
                <dd className="font-medium text-ink">
                  {labelDe(SEXOS_ACEPTADOS, residencia.sexo_aceptado)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle">Contrato y disponibilidad</dt>
                <dd className="font-medium text-ink">
                  {residencia.duracion_contrato_meses
                    ? `${residencia.duracion_contrato_meses} meses`
                    : 'A convenir'}{' '}
                  · {residencia.disponible_desde || 'Inmediata'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-subtle">Punto de referencia</dt>
                <dd className="font-medium text-ink">{residencia.punto_referencia}</dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs text-ink-subtle">Servicios del inmueble</dt>
                <dd className="text-ink">
                  {(residencia.servicios_nombres || []).join(', ') || 'Sin especificar'}
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs text-ink-subtle">Comodidades de la unidad</dt>
                <dd className="text-ink">
                  {(residencia.comodidades_nombres || []).join(', ') || 'Sin especificar'}
                </dd>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs text-ink-subtle">Formas de pago</dt>
                <dd className="text-ink">
                  {(residencia.formas_pago_nombres || []).join(', ') || 'Sin especificar'}
                  {residencia.otras_formas_pago ? ` (${residencia.otras_formas_pago})` : ''}
                </dd>
              </div>
              {residencia.descripcion && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-ink-subtle">Descripción</dt>
                  <dd className="text-ink-muted">{residencia.descripcion}</dd>
                </div>
              )}
              {residencia.politicas_convivencia && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-ink-subtle">Políticas de convivencia</dt>
                  <dd className="text-ink-muted">{residencia.politicas_convivencia}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Panel de edición controlada (campos editables vs bloqueados) */}
          {editando && formEdit && (
            <form
              onSubmit={handleGuardarActualizacion}
              className="entrada space-y-5 rounded-card border border-unimet-blue-200 bg-white p-5 sm:p-6"
              noValidate
            >
              <div className="rounded-control border border-line bg-surface p-3.5 text-xs text-ink-muted">
                <p className="flex items-center gap-1.5 font-semibold text-unimet-blue">
                  <Lock aria-hidden="true" className="size-3.5" />
                  ¿Qué datos puedes actualizar aquí y cuáles requieren revisión de RESIMET?
                </p>
                <p className="mt-1">
                  Puedes modificar{' '}
                  <strong>
                    tarifa, condiciones, disponibilidad, descripción, servicios, comodidades, formas
                    de pago y normas
                  </strong>{' '}
                  (los cambios pasan por aprobación rápida en RESIMET antes de publicarse). Los
                  datos estructurales y legales (
                  <strong>cédula/RIF, zona, tipo de inmueble y dirección exacta</strong>) están
                  bloqueados; si necesitas cambiarlos, escribe a{' '}
                  <strong>{CORREO_RESIDENCIAS}</strong>.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ed-titulo" className="mb-1 block text-sm font-semibold text-ink">
                    Título de la publicación *
                  </label>
                  <input
                    id="ed-titulo"
                    type="text"
                    value={formEdit.titulo}
                    onChange={(e) => setFormEdit({ ...formEdit, titulo: e.target.value })}
                    className={CAMPO}
                  />
                </div>

                <div>
                  <label htmlFor="ed-precio" className="mb-1 block text-sm font-semibold text-ink">
                    Canon mensual (USD) *
                  </label>
                  <input
                    id="ed-precio"
                    type="number"
                    min="1"
                    step="0.01"
                    value={formEdit.precio_mensual}
                    onChange={(e) => setFormEdit({ ...formEdit, precio_mensual: e.target.value })}
                    className={CAMPO}
                  />
                </div>

                <div>
                  <label htmlFor="ed-sexo" className="mb-1 block text-sm font-semibold text-ink">
                    Sexo aceptado
                  </label>
                  <select
                    id="ed-sexo"
                    value={formEdit.sexo_aceptado}
                    onChange={(e) => setFormEdit({ ...formEdit, sexo_aceptado: e.target.value })}
                    className={`campo-select ${CAMPO}`}
                  >
                    {SEXOS_ACEPTADOS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="ed-cap" className="mb-1 block text-xs font-semibold text-ink">
                    Capacidad
                  </label>
                  <input
                    id="ed-cap"
                    type="number"
                    min="1"
                    max="10"
                    value={formEdit.capacidad}
                    onChange={(e) => setFormEdit({ ...formEdit, capacidad: e.target.value })}
                    className={CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="ed-dep" className="mb-1 block text-xs font-semibold text-ink">
                    Meses depósito
                  </label>
                  <input
                    id="ed-dep"
                    type="number"
                    min="0"
                    max="12"
                    value={formEdit.meses_deposito}
                    onChange={(e) => setFormEdit({ ...formEdit, meses_deposito: e.target.value })}
                    className={CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="ed-adel" className="mb-1 block text-xs font-semibold text-ink">
                    Meses adelantados
                  </label>
                  <input
                    id="ed-adel"
                    type="number"
                    min="0"
                    max="12"
                    value={formEdit.meses_adelantados}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, meses_adelantados: e.target.value })
                    }
                    className={CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="ed-dur" className="mb-1 block text-xs font-semibold text-ink">
                    Contrato (meses)
                  </label>
                  <input
                    id="ed-dur"
                    type="number"
                    min="1"
                    max="36"
                    value={formEdit.duracion_contrato_meses}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, duracion_contrato_meses: e.target.value })
                    }
                    className={CAMPO}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ed-disp" className="mb-1 block text-sm font-semibold text-ink">
                    Disponible desde
                  </label>
                  <input
                    id="ed-disp"
                    type="date"
                    value={formEdit.disponible_desde}
                    onChange={(e) => setFormEdit({ ...formEdit, disponible_desde: e.target.value })}
                    className={CAMPO}
                  />
                </div>

                <div className="flex items-end pb-2.5">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={formEdit.bano_privado}
                      onChange={(e) => setFormEdit({ ...formEdit, bano_privado: e.target.checked })}
                      className="size-4 rounded border-line accent-unimet-orange"
                    />
                    <span>Incluye baño privado</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="ed-desc" className="mb-1 block text-sm font-semibold text-ink">
                  Descripción
                </label>
                <textarea
                  id="ed-desc"
                  rows={2}
                  value={formEdit.descripcion}
                  onChange={(e) => setFormEdit({ ...formEdit, descripcion: e.target.value })}
                  className={`${CAMPO} resize-y`}
                />
              </div>

              {/* Servicios, Comodidades y Formas de pago */}
              <div>
                <span className="block text-xs font-semibold text-unimet-blue">
                  Servicios del inmueble
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {catalogos.servicios.map((s) => {
                    const activo = formEdit.servicio_ids.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleLista('servicio_ids', s.id)}
                        className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                          activo
                            ? 'border-unimet-blue bg-unimet-blue text-white'
                            : 'border-line bg-white text-ink hover:border-unimet-blue'
                        }`}
                      >
                        {activo && <Check aria-hidden="true" className="size-3" />}
                        {s.nombre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-unimet-blue">
                  Comodidades de la unidad
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {catalogos.comodidades.map((c) => {
                    const activo = formEdit.comodidad_ids.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleLista('comodidad_ids', c.id)}
                        className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                          activo
                            ? 'border-unimet-blue bg-unimet-blue text-white'
                            : 'border-line bg-white text-ink hover:border-unimet-blue'
                        }`}
                      >
                        {activo && <Check aria-hidden="true" className="size-3" />}
                        {c.nombre}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-unimet-blue">
                  Formas de pago aceptadas *
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {catalogos.formasPago.map((fp) => {
                    const activo = formEdit.forma_pago_ids.includes(fp.id);
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => toggleLista('forma_pago_ids', fp.id)}
                        className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                          activo
                            ? 'border-unimet-orange bg-unimet-orange text-ink'
                            : 'border-line bg-white text-ink hover:border-unimet-orange'
                        }`}
                      >
                        {activo && <Check aria-hidden="true" className="size-3" />}
                        {fp.nombre}
                      </button>
                    );
                  })}
                </div>
                {seleccionoOtrosEdit && (
                  <input
                    type="text"
                    maxLength={150}
                    placeholder="Especifica otras formas de pago (opcional)"
                    value={formEdit.otras_formas_pago}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, otras_formas_pago: e.target.value })
                    }
                    className={`${CAMPO} mt-2.5 max-w-md`}
                  />
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ed-pol" className="mb-1 block text-xs font-semibold text-ink">
                    Políticas de convivencia
                  </label>
                  <textarea
                    id="ed-pol"
                    rows={2}
                    value={formEdit.politicas_convivencia}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, politicas_convivencia: e.target.value })
                    }
                    className={`${CAMPO} resize-y`}
                  />
                </div>
                <div>
                  <label htmlFor="ed-prob" className="mb-1 block text-xs font-semibold text-ink">
                    Notas sobre servicios básicos
                  </label>
                  <textarea
                    id="ed-prob"
                    rows={2}
                    value={formEdit.problemas_servicios}
                    onChange={(e) =>
                      setFormEdit({ ...formEdit, problemas_servicios: e.target.value })
                    }
                    className={`${CAMPO} resize-y`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-line pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditando(false)}
                  disabled={procesando}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" icon={Send} disabled={procesando}>
                  {procesando ? 'Enviando cambios…' : 'Enviar actualización a RESIMET'}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </Card>
  );
}
