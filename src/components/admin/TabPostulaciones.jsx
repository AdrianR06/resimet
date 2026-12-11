import { useState } from 'react';
import {
  Check,
  ClipboardCheck,
  ExternalLink,
  FileText,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

const CAMPOS_DIF = [
  { key: 'titulo', label: 'Título', actual: (u) => u?.titulo },
  {
    key: 'precio_mensual',
    label: 'Canon mensual (USD)',
    actual: (u) => (u?.precio_mensual != null ? `$${Number(u.precio_mensual).toFixed(2)}` : '—'),
    propuesto: (d) => (d?.precio_mensual != null ? `$${Number(d.precio_mensual).toFixed(2)}` : '—'),
  },
  { key: 'capacidad', label: 'Capacidad', actual: (u) => u?.capacidad },
  {
    key: 'bano_privado',
    label: 'Baño privado',
    actual: (u) => (u?.bano_privado ? 'Sí' : 'No'),
    propuesto: (d) => (d?.bano_privado ? 'Sí' : 'No'),
  },
  { key: 'sexo_aceptado', label: 'Sexo aceptado', actual: (u) => u?.sexo_aceptado },
  { key: 'meses_deposito', label: 'Meses de depósito', actual: (u) => u?.meses_deposito },
  { key: 'meses_adelantados', label: 'Meses adelantados', actual: (u) => u?.meses_adelantados },
  {
    key: 'duracion_contrato_meses',
    label: 'Duración contrato (meses)',
    actual: (u) => u?.duracion_contrato_meses ?? '—',
    propuesto: (d) => d?.duracion_contrato_meses ?? '—',
  },
  {
    key: 'disponible_desde',
    label: 'Disponible desde',
    actual: (u) => u?.disponible_desde || '—',
    propuesto: (d) => d?.disponible_desde || '—',
  },
  {
    key: 'descripcion',
    label: 'Descripción',
    actual: (u) => u?.descripcion || '—',
    propuesto: (d) => d?.descripcion || '—',
  },
  {
    key: 'politicas_convivencia',
    label: 'Políticas de convivencia',
    actual: (u) => firstOf(u?.inmueble)?.politicas_convivencia || '—',
    propuesto: (d) => d?.politicas_convivencia || '—',
  },
  {
    key: 'problemas_servicios',
    label: 'Observaciones de servicios',
    actual: (u) => firstOf(u?.inmueble)?.problemas_servicios || '—',
    propuesto: (d) => d?.problemas_servicios || '—',
  },
  {
    key: 'otras_formas_pago',
    label: 'Otras formas de pago',
    actual: (u) => firstOf(u?.inmueble)?.otras_formas_pago || '—',
    propuesto: (d) => d?.otras_formas_pago || '—',
  },
];

export default function TabPostulaciones({
  unidades,
  actualizacionesPendientes = [],
  serviciosCatalogo = [],
  comodidadesCatalogo = [],
  formasPagoCatalogo = [],
  adminId,
  onRefrescar,
}) {
  const pendientes = unidades.filter((u) => u.estado === 'pendiente');

  const [rechazoActivoId, setRechazoActivoId] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [procesandoId, setProcesandoId] = useState(null);
  const [documentosFirmados, setDocumentosFirmados] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

  // Estados para aprobar/rechazar solicitudes de actualización de proveedores
  const [rechazoActId, setRechazoActId] = useState(null);
  const [motivoRechazoAct, setMotivoRechazoAct] = useState('');
  const [procesandoActId, setProcesandoActId] = useState(null);

  async function handleAprobar(unidadId) {
    if (!supabase) return;
    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase.from('revision').insert({
      unidad_id: unidadId,
      administrador_id: adminId,
      decision: 'aprobada',
      motivo: null,
    });

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudo aprobar la unidad: ${error.message}`);
      return;
    }
    onRefrescar();
  }

  async function handleConfirmarRechazo(unidadId) {
    if (!supabase) return;
    if (!motivoRechazo.trim()) {
      setErrorMsg('Debes indicar un motivo obligatorio para rechazar una postulación.');
      return;
    }

    setErrorMsg('');
    setProcesandoId(unidadId);

    const { error } = await supabase.from('revision').insert({
      unidad_id: unidadId,
      administrador_id: adminId,
      decision: 'rechazada',
      motivo: motivoRechazo.trim(),
    });

    setProcesandoId(null);
    if (error) {
      setErrorMsg(`No se pudo rechazar la unidad: ${error.message}`);
      return;
    }

    setRechazoActivoId(null);
    setMotivoRechazo('');
    onRefrescar();
  }

  async function handleResolverActualizacion(actId, decision) {
    if (!supabase) return;
    if (decision === 'rechazada' && !motivoRechazoAct.trim()) {
      setErrorMsg('Debes indicar un motivo obligatorio para rechazar la actualización.');
      return;
    }

    setErrorMsg('');
    setProcesandoActId(actId);

    const { error } = await supabase.rpc('resolver_actualizacion_unidad', {
      p_actualizacion_id: actId,
      p_decision: decision,
      p_motivo: decision === 'rechazada' ? motivoRechazoAct.trim() : null,
    });

    setProcesandoActId(null);
    if (error) {
      setErrorMsg(`No se pudo procesar la actualización: ${error.message}`);
      return;
    }

    setRechazoActId(null);
    setMotivoRechazoAct('');
    onRefrescar();
  }

  async function handleVerDocumentoProveedor(unidadId, path, bucket) {
    if (!supabase || !path) return;
    setErrorMsg('');
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);

    if (error || !data?.signedUrl) {
      setErrorMsg('No se pudo generar el enlace temporal para el documento del proveedor.');
      return;
    }

    const esPdf = path.toLowerCase().endsWith('.pdf');
    setDocumentosFirmados((prev) => ({
      ...prev,
      [unidadId]: { url: data.signedUrl, esPdf },
    }));
  }

  if (pendientes.length === 0 && actualizacionesPendientes.length === 0) {
    return (
      <Card className="border border-line p-8 text-center">
        <ClipboardCheck
          aria-hidden="true"
          strokeWidth={1.5}
          className="mx-auto size-9 text-emerald-600"
        />
        <p className="mt-3 text-base font-semibold text-ink">Todo al día</p>
        <p className="mt-1 text-sm text-ink-muted">
          No hay postulaciones ni solicitudes de actualización pendientes en este momento.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Solicitudes de actualización enviadas por proveedores */}
      {actualizacionesPendientes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-unimet-blue">
            <RefreshCw aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
            <h2 className="text-h3 text-unimet-blue">
              Solicitudes de actualización de residencias ({actualizacionesPendientes.length})
            </h2>
          </div>

          {actualizacionesPendientes.map((act) => {
            const u = firstOf(act.unidad);
            const prop = act.datos_propuestos || {};
            const ocupada = procesandoActId === act.id;

            const cambios = CAMPOS_DIF.map((c) => {
              const valActual = String(c.actual(u) ?? '—');
              const valProp = String(c.propuesto ? c.propuesto(prop) : (prop[c.key] ?? '—'));
              return { label: c.label, actual: valActual, propuesto: valProp };
            }).filter((item) => item.actual !== item.propuesto);

            const unidadCompleta = unidades.find((item) => item.id === act.unidad_id);
            const inmActual = firstOf(unidadCompleta?.inmueble);
            const mapNombres = (ids, catalogo) => {
              if (!Array.isArray(ids)) return [];
              const mapa = new Map(catalogo.map((x) => [Number(x.id), x.nombre]));
              return ids
                .map((id) => mapa.get(Number(id)))
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b, 'es'));
            };

            const listasDiff = [
              {
                label: 'Servicios del inmueble',
                actual: (inmActual?.inmueble_servicio || [])
                  .map((x) => firstOf(x.servicio)?.nombre)
                  .filter(Boolean)
                  .sort((a, b) => a.localeCompare(b, 'es'))
                  .join(', '),
                propuesto: mapNombres(prop.servicio_ids, serviciosCatalogo).join(', '),
              },
              {
                label: 'Comodidades de la unidad',
                actual: (unidadCompleta?.unidad_comodidad || [])
                  .map((x) => firstOf(x.comodidad)?.nombre)
                  .filter(Boolean)
                  .sort((a, b) => a.localeCompare(b, 'es'))
                  .join(', '),
                propuesto: mapNombres(prop.comodidad_ids, comodidadesCatalogo).join(', '),
              },
              {
                label: 'Formas de pago',
                actual: (inmActual?.inmueble_forma_pago || [])
                  .map((x) => firstOf(x.forma_pago)?.nombre)
                  .filter(Boolean)
                  .sort((a, b) => a.localeCompare(b, 'es'))
                  .join(', '),
                propuesto: mapNombres(prop.forma_pago_ids, formasPagoCatalogo).join(', '),
              },
            ]
              .map((l) => ({
                label: l.label,
                actual: l.actual || '—',
                propuesto: l.propuesto || '—',
              }))
              .filter((l) => l.actual !== l.propuesto);

            const todosLosCambios = [...cambios, ...listasDiff];

            return (
              <Card
                key={act.id}
                as="article"
                className="space-y-4 border border-unimet-blue/30 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {u?.codigo && (
                        <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                          {u.codigo}
                        </span>
                      )}
                      <span className="rounded-full bg-unimet-blue-50 px-2.5 py-0.5 text-xs font-semibold text-unimet-blue">
                        Actualización solicitada
                      </span>
                      <span className="text-xs text-ink-subtle">
                        Enviada: {new Date(act.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-unimet-blue">
                      {u?.titulo || 'Residencia'}
                    </h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => handleResolverActualizacion(act.id, 'aprobada')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Check aria-hidden="true" className="size-4" />
                      {ocupada ? 'Procesando…' : 'Aprobar cambios'}
                    </button>
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => {
                        setRechazoActId(rechazoActId === act.id ? null : act.id);
                        setMotivoRechazoAct('');
                        setErrorMsg('');
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <X aria-hidden="true" className="size-4" />
                      Rechazar
                    </button>
                  </div>
                </div>

                {rechazoActId === act.id && (
                  <div className="rounded-control border border-red-200 bg-red-50/70 p-4">
                    <label
                      htmlFor={`motivo-act-${act.id}`}
                      className="block text-xs font-semibold text-red-800"
                    >
                      Motivo del rechazo de la actualización (obligatorio)
                    </label>
                    <textarea
                      id={`motivo-act-${act.id}`}
                      rows={2}
                      value={motivoRechazoAct}
                      onChange={(e) => setMotivoRechazoAct(e.target.value)}
                      placeholder="Ej. El cambio propuesto no coincide con las condiciones acordadas"
                      className="mt-1.5 w-full rounded-control border border-red-300 bg-white px-3 py-2 text-sm text-ink focus:border-red-500 focus:outline-none"
                    />
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => handleResolverActualizacion(act.id, 'rechazada')}
                        className="min-h-9 rounded-control bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50"
                      >
                        Confirmar rechazo
                      </button>
                      <button
                        type="button"
                        onClick={() => setRechazoActId(null)}
                        className="min-h-9 rounded-control border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {todosLosCambios.length > 0 ? (
                  <div className="overflow-x-auto rounded-control border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface text-ink-subtle">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Campo</th>
                          <th className="px-3 py-2 font-semibold">Valor actual</th>
                          <th className="px-3 py-2 font-semibold text-unimet-blue">
                            Valor propuesto
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {todosLosCambios.map((item) => (
                          <tr key={item.label}>
                            <td className="px-3 py-2 font-medium text-ink">{item.label}</td>
                            <td className="px-3 py-2 text-ink-muted line-through">{item.actual}</td>
                            <td className="px-3 py-2 font-semibold text-emerald-800">
                              {item.propuesto}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">
                    No se detectaron diferencias respecto a la ficha publicada actualmente.
                  </p>
                )}
              </Card>
            );
          })}
        </section>
      )}

      {/* Nuevas postulaciones pendientes */}
      {pendientes.length > 0 && (
        <section className="space-y-4">
          {actualizacionesPendientes.length > 0 && (
            <h2 className="text-h3 text-unimet-blue">
              Nuevas postulaciones pendientes ({pendientes.length})
            </h2>
          )}

          {pendientes.map((u) => {
            const inm = firstOf(u.inmueble);
            const zona = firstOf(inm?.zona);
            const prov = firstOf(inm?.proveedor);
            const pn = firstOf(prov?.persona_natural);
            const org = firstOf(prov?.organizacion);
            const servicios = (inm?.inmueble_servicio || [])
              .map((x) => firstOf(x.servicio)?.nombre)
              .filter(Boolean);
            const pagos = (inm?.inmueble_forma_pago || [])
              .map((x) => firstOf(x.forma_pago)?.nombre)
              .filter(Boolean);
            const comodidades = (u.unidad_comodidad || [])
              .map((x) => firstOf(x.comodidad)?.nombre)
              .filter(Boolean);
            const fotos = [...(u.imagen || [])].sort((a, b) => a.orden - b.orden);
            const ocupada = procesandoId === u.id;

            const docPath = prov?.documento_identidad_path || pn?.foto_path || null;
            const docBucket = prov?.documento_identidad_path
              ? 'documentos-proveedores'
              : 'fotos-proveedores';
            const docFirmado = documentosFirmados[u.id];

            return (
              <Card key={u.id} as="article" className="space-y-4 border border-line p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-surface-strong px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                        {u.codigo}
                      </span>
                      <span className="rounded-full bg-unimet-orange-100 px-2.5 py-0.5 text-xs font-semibold text-unimet-orange-ink">
                        Pendiente
                      </span>
                      {prov?.tyc_aceptado_en && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <ShieldCheck aria-hidden="true" className="size-3.5" />
                          T&amp;C aceptados
                        </span>
                      )}
                      <span className="text-xs text-ink-subtle">
                        Postulada: {new Date(u.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-lg font-bold text-unimet-blue">{u.titulo}</h3>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {zona?.nombre || 'Sin zona'} ·{' '}
                      <strong className="tabular-nums text-ink">
                        ${Number(u.precio_mensual).toFixed(2)}/mes
                      </strong>{' '}
                      · {u.tipo_unidad.replaceAll('_', ' ')} · Capacidad {u.capacidad} ·{' '}
                      {u.bano_privado ? 'Baño privado' : 'Baño compartido'} · Sexo:{' '}
                      {u.sexo_aceptado}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => handleAprobar(u.id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Check aria-hidden="true" className="size-4" />
                      {ocupada ? 'Procesando…' : 'Aprobar y publicar'}
                    </button>
                    <button
                      type="button"
                      disabled={ocupada}
                      onClick={() => {
                        setRechazoActivoId(rechazoActivoId === u.id ? null : u.id);
                        setMotivoRechazo('');
                        setErrorMsg('');
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <X aria-hidden="true" className="size-4" />
                      Rechazar
                    </button>
                  </div>
                </div>

                {/* Panel de motivo obligatorio al rechazar */}
                {rechazoActivoId === u.id && (
                  <div className="rounded-control border border-red-200 bg-red-50/70 p-4">
                    <label
                      htmlFor={`motivo-${u.id}`}
                      className="block text-xs font-semibold text-red-800"
                    >
                      Motivo del rechazo (obligatorio, queda en el historial de revisión)
                    </label>
                    <textarea
                      id={`motivo-${u.id}`}
                      rows={2}
                      value={motivoRechazo}
                      onChange={(e) => setMotivoRechazo(e.target.value)}
                      placeholder="Ej. Faltan fotos del baño o documento de identidad ilegible"
                      className="mt-1.5 w-full rounded-control border border-red-300 bg-white px-3 py-2 text-sm text-ink focus:border-red-500 focus:outline-none"
                    />
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={ocupada}
                        onClick={() => handleConfirmarRechazo(u.id)}
                        className="min-h-9 rounded-control bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50"
                      >
                        Confirmar rechazo
                      </button>
                      <button
                        type="button"
                        onClick={() => setRechazoActivoId(null)}
                        className="min-h-9 rounded-control border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Detalles completos: Proveedor + Inmueble + Unidad */}
                <div className="grid gap-4 text-xs sm:grid-cols-2">
                  <div className="rounded-control border border-line bg-surface p-3.5">
                    <p className="font-semibold text-unimet-blue">
                      Proveedor (datos privados · solo RESIMET/DDBE)
                    </p>
                    <p className="mt-1 text-ink">
                      <strong>
                        {prov?.tipo_proveedor === 'N'
                          ? `${pn?.nombres || ''} ${pn?.apellidos || ''}`
                          : org?.razon_social || 'Organización'}
                      </strong>{' '}
                      ({prov?.tipo_documento}-{prov?.documento})
                    </p>
                    {prov?.tipo_proveedor === 'O' && org?.persona_contacto && (
                      <p className="text-ink-muted">Contacto: {org.persona_contacto}</p>
                    )}
                    <p className="mt-0.5 text-ink-muted">
                      <a
                        href={`mailto:${prov?.correo}`}
                        className="font-semibold text-unimet-blue underline"
                      >
                        {prov?.correo}
                      </a>{' '}
                      · Móvil: {prov?.telefono_movil}
                      {prov?.telefono_local ? ` · Local: ${prov.telefono_local}` : ''}
                    </p>

                    {docPath ? (
                      <div className="mt-3">
                        {docFirmado ? (
                          docFirmado.esPdf ? (
                            <a
                              href={docFirmado.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-control border border-unimet-blue bg-white px-3 py-1.5 font-semibold text-unimet-blue hover:bg-unimet-blue-50"
                            >
                              <FileText aria-hidden="true" className="size-3.5" />
                              Abrir documento de identidad (PDF)
                              <ExternalLink aria-hidden="true" className="size-3" />
                            </a>
                          ) : (
                            <div className="space-y-1.5">
                              <a
                                href={docFirmado.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block overflow-hidden rounded-control border border-line bg-white shadow-soft"
                              >
                                <img
                                  src={docFirmado.url}
                                  alt="Documento de identidad del proveedor"
                                  className="max-h-36 w-auto object-contain"
                                />
                              </a>
                              <p className="text-[11px] text-ink-subtle">
                                Documento privado de verificación (enlace válido por 5 min).
                              </p>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleVerDocumentoProveedor(u.id, docPath, docBucket)}
                            className="inline-flex items-center gap-1.5 font-semibold text-unimet-orange-ink hover:underline"
                          >
                            <FileText aria-hidden="true" className="size-3.5" />
                            {prov?.documento_identidad_path
                              ? 'Ver documento de identidad (cédula / RIF · solo DDBE)'
                              : 'Ver soporte heredado del proveedor (solo DDBE)'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] font-semibold text-amber-800">
                        Sin documento de identidad adjunto.
                      </p>
                    )}
                  </div>

                  <div className="rounded-control border border-line bg-surface p-3.5">
                    <p className="font-semibold text-unimet-blue">Inmueble y condiciones</p>
                    <p className="mt-1 text-ink">
                      <strong>Dirección:</strong> {inm?.direccion}
                    </p>
                    <p className="text-ink-muted">
                      <strong>Referencia:</strong> {inm?.punto_referencia}
                    </p>
                    <p className="mt-1 text-ink-muted">
                      Depósito: {u.meses_deposito} mes(es) · Adelanto: {u.meses_adelantados} mes(es)
                      {u.duracion_contrato_meses
                        ? ` · Contrato: ${u.duracion_contrato_meses} m`
                        : ''}
                    </p>
                    {servicios.length > 0 && (
                      <p className="mt-1 text-ink-muted">
                        <strong>Servicios:</strong> {servicios.join(', ')}
                      </p>
                    )}
                    {comodidades.length > 0 && (
                      <p className="text-ink-muted">
                        <strong>Comodidades:</strong> {comodidades.join(', ')}
                      </p>
                    )}
                    {(pagos.length > 0 || inm?.otras_formas_pago) && (
                      <p className="text-ink-muted">
                        <strong>Pagos:</strong> {pagos.join(', ')}
                        {inm?.otras_formas_pago ? ` (${inm.otras_formas_pago})` : ''}
                      </p>
                    )}
                  </div>
                </div>

                {u.descripcion && <p className="text-sm text-ink-muted">{u.descripcion}</p>}

                {fotos.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {fotos.map((img) => (
                      <a
                        key={`${u.id}-${img.orden}`}
                        href={img.ruta}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-control border border-line transition-opacity hover:opacity-90"
                      >
                        <img
                          src={img.ruta}
                          alt={`${u.titulo} foto ${img.orden}`}
                          className="h-20 w-28 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </section>
      )}
    </div>
  );
}
