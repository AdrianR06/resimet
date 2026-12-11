import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CircleCheck,
  ExternalLink,
  History,
  Mail,
  MessageCircle,
  Send,
  UserRound,
  X,
} from 'lucide-react';
import { CORREO_RESIDENCIAS } from '../../data/ddbe';
import { construirEnlaceWhatsApp, enviarCorreoAdmin, metaEstadoGestion } from '../../lib/correos';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';

const CAMPO =
  'mt-1 block w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

const PLANTILLAS = [
  { id: 'datos_proveedor', label: '1. Datos del proveedor' },
  { id: 'entrevista', label: '2. Cita / orientación DDBE' },
  { id: 'sin_cupos', label: '3. Sin cupos / alternativas' },
  { id: 'libre', label: '4. Redacción libre' },
];

function construirPlantilla(tipo, ctx) {
  const est = ctx?.estudiante;
  const uni = ctx?.unidad;
  const prov = ctx?.proveedor;
  const ticket = ctx?.ticket_codigo || `SOL-${ctx?.consulta_id ?? ''}`;
  const nombreEst = est ? `${est.nombres} ${est.apellidos}`.trim() : 'estudiante';
  const refUnidad = uni ? `${uni.codigo} (${uni.titulo})` : 'la residencia consultada';

  if (tipo === 'datos_proveedor') {
    const lineasProveedor = prov
      ? [
          `- Responsable / Proveedor: ${prov.nombre || 'Propietario registrado'}${prov.persona_contacto ? ` (Contacto: ${prov.persona_contacto})` : ''}`,
          `- Teléfono móvil / WhatsApp: ${prov.telefono_movil || 'No indicado'}`,
          prov.telefono_local ? `- Teléfono local: ${prov.telefono_local}` : null,
          `- Correo electrónico: ${prov.correo || 'No indicado'}`,
          uni?.direccion ? `- Dirección exacta: ${uni.direccion}` : null,
          uni?.punto_referencia ? `- Punto de referencia: ${uni.punto_referencia}` : null,
        ]
          .filter(Boolean)
          .join('\n')
      : '- (Esta consulta no tiene una residencia vinculada; completa los datos manualmente.)';

    return {
      asunto: `RESIMET [${ticket}] · Datos de contacto para ${uni?.codigo || 'tu solicitud'}`,
      cuerpo:
        `Hola ${nombreEst},\n\n` +
        `En atención a tu solicitud ${ticket} sobre la residencia ${refUnidad}, te compartimos los datos confidenciales de contacto del proveedor verificado por RESIMET para que puedas coordinar una visita:\n\n` +
        `${lineasProveedor}\n\n` +
        'Recomendaciones importantes de seguridad (DDBE · UNIMET):\n' +
        '1. Coordina siempre una visita presencial antes de realizar cualquier pago o reserva.\n' +
        '2. Revisa en detalle las condiciones, servicios y normas de convivencia junto con el proveedor.\n' +
        '3. Utiliza los modelos referenciales de Contrato y Normas disponibles en la sección Documentos de RESIMET.\n' +
        '4. Avísanos respondiendo a este correo si concretas el arrendamiento para actualizar la disponibilidad.\n\n' +
        'Saludos cordiales,\n' +
        `Equipo RESIMET · Dirección de Desarrollo y Bienestar Estudiantil (DDBE)\n${CORREO_RESIDENCIAS}`,
    };
  }

  if (tipo === 'entrevista') {
    return {
      asunto: `RESIMET [${ticket}] · Orientación y seguimiento de tu solicitud`,
      cuerpo:
        `Hola ${nombreEst},\n\n` +
        `Recibimos tu solicitud ${ticket} referente a ${refUnidad}. Para orientarte mejor en la búsqueda de alojamiento estudiantil, nos gustaría coordinar una breve conversación contigo (presencial en la DDBE o virtual).\n\n` +
        'Por favor, indícanos respondiendo a este correo:\n' +
        '- Tu disponibilidad de horario esta semana.\n' +
        '- Fecha estimada de mudanza y presupuesto mensual aproximado.\n\n' +
        'Quedamos atentos,\n' +
        `Equipo RESIMET · DDBE UNIMET\n${CORREO_RESIDENCIAS}`,
    };
  }

  if (tipo === 'sin_cupos') {
    return {
      asunto: `RESIMET [${ticket}] · Disponibilidad de ${uni?.codigo || 'residencia'} y alternativas`,
      cuerpo:
        `Hola ${nombreEst},\n\n` +
        `Gracias por escribirnos a través de RESIMET (${ticket}). Te informamos que actualmente ${refUnidad} no cuenta con cupos disponibles.\n\n` +
        'Te invitamos a explorar otras residencias activas en nuestro catálogo público o registrar una Solicitud de búsqueda en tu área personal ("Mi cuenta") indicando tus zonas preferidas y presupuesto para avisarte apenas se liberen cupos.\n\n' +
        'Si deseas orientación personalizada, responde a este correo y con gusto te apoyamos.\n\n' +
        'Saludos cordiales,\n' +
        `Equipo RESIMET · DDBE UNIMET\n${CORREO_RESIDENCIAS}`,
    };
  }

  return {
    asunto: `RESIMET [${ticket}] · Seguimiento sobre ${uni?.codigo || 'tu consulta'}`,
    cuerpo:
      `Hola ${nombreEst},\n\n` +
      `En respuesta a tu mensaje (${ticket}):\n\n\n` +
      'Saludos cordiales,\n' +
      `Equipo RESIMET · DDBE UNIMET\n${CORREO_RESIDENCIAS}`,
  };
}

function badgeEstadoEnvio(estado) {
  if (estado === 'enviado') return 'bg-emerald-100 text-emerald-800';
  if (estado === 'omitido_sin_resend') return 'bg-amber-100 text-amber-900';
  return 'bg-red-100 text-red-800';
}

function textoEstadoEnvio(estado) {
  if (estado === 'enviado') return 'Enviado';
  if (estado === 'omitido_sin_resend') return 'Registrado (sin Resend)';
  return 'Error de envío';
}

export default function ModalCorreoResidente({ consultaId, onClose, onEnviado }) {
  const [contexto, setContexto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const [plantilla, setPlantilla] = useState('datos_proveedor');
  const [para, setPara] = useState('');
  const [cc, setCc] = useState('');
  const [asunto, setAsunto] = useState('');
  const [cuerpo, setCuerpo] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [resultadoEnvio, setResultadoEnvio] = useState(null); // { tipo: 'ok' | 'aviso' | 'error', mensaje }

  const cargarContexto = useCallback(
    async (aplicarPlantillaInicial = false) => {
      if (!supabase || !consultaId) return;
      setCargando(true);
      setErrorCarga('');

      const { data, error } = await supabase.rpc('obtener_contexto_envio_consulta', {
        p_consulta_id: consultaId,
      });

      setCargando(false);
      if (error || !data) {
        setErrorCarga(
          error?.message ||
            'No se pudo cargar el expediente de enlace. Verifica haber ejecutado la migración 007 en Supabase.'
        );
        return;
      }

      setContexto(data);
      if (aplicarPlantillaInicial) {
        const tipoInicial = data.proveedor ? 'datos_proveedor' : 'libre';
        const borrador = construirPlantilla(tipoInicial, data);
        setPlantilla(tipoInicial);
        setPara(data.estudiante?.correo || '');
        setAsunto(borrador.asunto);
        setCuerpo(borrador.cuerpo);
      }
    },
    [consultaId]
  );

  useEffect(() => {
    cargarContexto(true);
  }, [cargarContexto]);

  useEffect(() => {
    function alPresionarEscape(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', alPresionarEscape);
    return () => window.removeEventListener('keydown', alPresionarEscape);
  }, [onClose]);

  function seleccionarPlantilla(nuevoTipo) {
    setPlantilla(nuevoTipo);
    setResultadoEnvio(null);
    if (!contexto) return;
    const borrador = construirPlantilla(nuevoTipo, contexto);
    setAsunto(borrador.asunto);
    setCuerpo(borrador.cuerpo);
  }

  async function handleEnviarDirecto(event) {
    event.preventDefault();
    setResultadoEnvio(null);
    setEnviando(true);

    const res = await enviarCorreoAdmin({
      para: para.trim(),
      cc: cc.trim(),
      asunto: asunto.trim(),
      cuerpo: cuerpo.trim(),
      plantilla,
      consulta_id: consultaId,
      destinatario_tipo: 'estudiante',
    });

    setEnviando(false);

    if (res.ok) {
      setResultadoEnvio({
        tipo: 'ok',
        mensaje:
          'Correo enviado oficialmente desde RESIMET, guardado en la bitácora y marcado como "En contacto".',
      });
      await cargarContexto(false);
      onEnviado?.();
      return;
    }

    if (res.estado_envio === 'omitido_sin_resend' || res.estado_envio === 'funcion_no_desplegada') {
      setResultadoEnvio({
        tipo: 'aviso',
        mensaje:
          res.estado_envio === 'omitido_sin_resend'
            ? 'El correo quedó guardado en la bitácora, pero aún falta configurar Resend (Plan A) o el puente gratuito de Google Apps Script (Plan B) en Supabase Secrets. Usa "Abrir en mi correo" o WhatsApp para enviarlo hoy mismo.'
            : res.error,
      });
      if (res.estado_envio === 'omitido_sin_resend') {
        await cargarContexto(false);
      }
      return;
    }

    setResultadoEnvio({
      tipo: 'error',
      mensaje: res.error || 'No se pudo enviar el correo. Intenta de nuevo o usa mailto:.',
    });
  }

  const mailtoParams = new URLSearchParams();
  if (cc.trim()) mailtoParams.set('cc', cc.trim());
  if (asunto.trim()) mailtoParams.set('subject', asunto.trim());
  if (cuerpo.trim()) mailtoParams.set('body', cuerpo.trim());
  const enlaceMailto = para.trim()
    ? `mailto:${encodeURIComponent(para.trim())}?${mailtoParams.toString()}`
    : '#';

  const est = contexto?.estudiante;
  const uni = contexto?.unidad;
  const prov = contexto?.proveedor;
  const historial = contexto?.historial_correos || [];
  const estadoMeta = metaEstadoGestion(contexto?.estado_gestion);

  const enlaceWhatsAppEst = construirEnlaceWhatsApp(est?.telefono, cuerpo);
  const enlaceWhatsAppProv = construirEnlaceWhatsApp(
    prov?.telefono_movil,
    `Hola ${prov?.nombre || ''}, le escribimos del equipo RESIMET (DDBE · UNIMET) en relación con su residencia ${uni?.codigo || ''} por una solicitud estudiantil (${contexto?.ticket_codigo || ''}).`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-correo-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-card border border-line bg-white shadow-xl">
        {/* Cabecera fija */}
        <div className="flex items-start justify-between gap-3 border-b border-line bg-unimet-blue px-5 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs font-bold">
                {contexto?.ticket_codigo || `SOL-${consultaId}`}
              </span>
              {contexto && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${estadoMeta.badge}`}
                >
                  {estadoMeta.label}
                </span>
              )}
            </div>
            <h2 id="modal-correo-titulo" className="mt-1.5 text-lg font-bold">
              Gestión y envío de correo al estudiante
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-control p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {cargando && !contexto ? (
            <p className="py-8 text-center text-sm text-ink-muted">
              Cargando expediente de enlace y bitácora de correos…
            </p>
          ) : errorCarga ? (
            <div
              role="alert"
              className="rounded-control border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {errorCarga}
            </div>
          ) : (
            <>
              {/* Tarjetas de contexto rápido: Estudiante vs Residencia/Proveedor */}
              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <div className="rounded-control border border-line bg-surface p-4">
                  <p className="flex items-center gap-1.5 font-semibold text-unimet-blue">
                    <UserRound aria-hidden="true" className="size-4" />
                    Estudiante solicitante
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-ink">
                    {est?.nombres} {est?.apellidos}
                  </p>
                  <p className="text-ink-muted">
                    {est?.rol === 'actual'
                      ? `Estudiante · Carnet ${est?.carnet || '—'}`
                      : `Aspirante${est?.via_ingreso ? ` · ${est.via_ingreso}` : ''}`}
                    {est?.cedula ? ` · CI ${est.cedula}` : ''}
                  </p>
                  <p className="mt-1 text-ink-muted">
                    Correo: <strong className="text-ink">{est?.correo}</strong>
                    {est?.telefono ? ` · Tel: ${est.telefono}` : ''}
                  </p>
                  {est?.estado_procedencia && (
                    <p className="text-ink-muted">Procedencia: {est.estado_procedencia}</p>
                  )}
                  <p className="mt-2 border-t border-line pt-2 text-ink-muted">
                    <strong>Mensaje:</strong> {contexto?.mensaje}
                  </p>
                </div>

                <div className="rounded-control border border-line bg-surface p-4">
                  <p className="flex items-center gap-1.5 font-semibold text-unimet-blue">
                    <Building2 aria-hidden="true" className="size-4" />
                    Residencia y proveedor (confidencial · solo DDBE)
                  </p>
                  {uni ? (
                    <>
                      <p className="mt-1.5 text-sm font-bold text-ink">
                        <span className="font-mono text-unimet-blue">{uni.codigo}</span> ·{' '}
                        {uni.titulo}
                      </p>
                      <p className="text-ink-muted">
                        {uni.zona_nombre} ({uni.zona_municipio}) · $
                        {Number(uni.precio_mensual).toFixed(2)}/mes · Cupos:{' '}
                        <strong className="text-ink">{uni.cupos_disponibles}</strong>/
                        {uni.capacidad}
                      </p>
                      {prov && (
                        <div className="mt-2 border-t border-line pt-2 text-ink-muted">
                          <p className="font-semibold text-ink">
                            {prov.nombre} ({prov.tipo_documento}-{prov.documento})
                          </p>
                          <p>
                            Móvil: <strong className="text-ink">{prov.telefono_movil}</strong>
                            {prov.telefono_local ? ` · Local: ${prov.telefono_local}` : ''}
                            {enlaceWhatsAppProv && (
                              <>
                                {' · '}
                                <a
                                  href={enlaceWhatsAppProv}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline hover:text-emerald-800"
                                >
                                  <MessageCircle aria-hidden="true" className="size-3.5" />
                                  WhatsApp
                                </a>
                              </>
                            )}
                          </p>
                          <p>
                            Correo: <strong className="text-ink">{prov.correo}</strong>
                          </p>
                          {uni.direccion && <p>Dirección: {uni.direccion}</p>}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 text-ink-muted">
                      Esta consulta no está asociada a una unidad específica del catálogo.
                    </p>
                  )}
                </div>
              </div>

              {/* Plantillas rápidas */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  Plantillas rápidas (1 clic)
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PLANTILLAS.map((pl) => {
                    const activa = plantilla === pl.id;
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => seleccionarPlantilla(pl.id)}
                        className={`min-h-9 rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          activa
                            ? 'border-unimet-blue bg-unimet-blue text-white'
                            : 'border-line bg-white text-ink hover:border-unimet-blue hover:text-unimet-blue'
                        }`}
                      >
                        {pl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Formulario de redacción y envío */}
              <form onSubmit={handleEnviarDirecto} className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="modal-para" className="block text-xs font-semibold text-ink">
                      Para (estudiante) *
                    </label>
                    <input
                      id="modal-para"
                      type="email"
                      required
                      value={para}
                      onChange={(e) => setPara(e.target.value)}
                      className={CAMPO}
                    />
                  </div>
                  <div>
                    <label htmlFor="modal-cc" className="block text-xs font-semibold text-ink">
                      CC (opcional, separados por coma)
                    </label>
                    <input
                      id="modal-cc"
                      type="text"
                      placeholder="Ej. analista@unimet.edu.ve"
                      value={cc}
                      onChange={(e) => setCc(e.target.value)}
                      className={CAMPO}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="modal-asunto" className="block text-xs font-semibold text-ink">
                    Asunto *
                  </label>
                  <input
                    id="modal-asunto"
                    type="text"
                    required
                    maxLength={240}
                    value={asunto}
                    onChange={(e) => setAsunto(e.target.value)}
                    className={CAMPO}
                  />
                </div>

                <div>
                  <label htmlFor="modal-cuerpo" className="block text-xs font-semibold text-ink">
                    Mensaje *
                  </label>
                  <textarea
                    id="modal-cuerpo"
                    rows={9}
                    required
                    value={cuerpo}
                    onChange={(e) => setCuerpo(e.target.value)}
                    className={`${CAMPO} resize-y font-sans leading-relaxed`}
                  />
                </div>

                {resultadoEnvio && (
                  <div
                    role={resultadoEnvio.tipo === 'error' ? 'alert' : 'status'}
                    className={`flex items-start gap-2 rounded-control border p-3.5 text-sm ${
                      resultadoEnvio.tipo === 'ok'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : resultadoEnvio.tipo === 'aviso'
                          ? 'border-amber-200 bg-amber-50 text-amber-950'
                          : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {resultadoEnvio.tipo === 'ok' ? (
                      <CircleCheck className="mt-0.5 size-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    )}
                    <span>{resultadoEnvio.mensaje}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div className="flex flex-wrap gap-2.5">
                    <Button type="submit" variant="primary" icon={Send} disabled={enviando}>
                      {enviando ? 'Enviando correo…' : 'Enviar correo desde RESIMET'}
                    </Button>
                    <a
                      href={enlaceMailto}
                      className="inline-flex min-h-11 items-center gap-2 rounded-control border border-unimet-blue bg-white px-4 py-2 text-sm font-semibold text-unimet-blue transition-colors hover:bg-unimet-blue-50"
                    >
                      <Mail aria-hidden="true" className="size-4" />
                      Abrir en mi correo (mailto:)
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                    </a>
                    {enlaceWhatsAppEst && (
                      <a
                        href={enlaceWhatsAppEst}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 rounded-control border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                      >
                        <MessageCircle aria-hidden="true" className="size-4" />
                        WhatsApp al estudiante
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    )}
                  </div>

                  <Button type="button" variant="outline" onClick={onClose}>
                    Cerrar
                  </Button>
                </div>
              </form>

              {/* Bitácora de correos asociados a esta solicitud */}
              <div className="border-t border-line pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-unimet-blue">
                  <History aria-hidden="true" className="size-4" />
                  Bitácora de correos de esta solicitud ({historial.length})
                </p>
                {historial.length === 0 ? (
                  <p className="mt-2 text-xs text-ink-subtle">
                    Todavía no se registran envíos automáticos o manuales para esta solicitud.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {historial.map((h) => (
                      <li
                        key={h.id}
                        className="rounded-control border border-line bg-surface p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${badgeEstadoEnvio(
                                h.estado_envio
                              )}`}
                            >
                              {textoEstadoEnvio(h.estado_envio)}
                            </span>
                            <span className="font-mono text-ink-subtle">{h.plantilla}</span>
                            <span className="text-ink-muted">→ {h.destinatario_correo}</span>
                          </div>
                          <span className="text-ink-subtle">
                            {new Date(h.creado_en).toLocaleString('es-VE')}
                          </span>
                        </div>
                        <p className="mt-1 font-semibold text-ink">{h.asunto}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
