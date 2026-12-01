import { useState } from 'react';
import { supabase } from '../../lib/supabase';

function firstOf(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function TabPostulaciones({ unidades, adminId, onRefrescar }) {
  const pendientes = unidades.filter((u) => u.estado === 'pendiente');

  const [rechazoActivoId, setRechazoActivoId] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [procesandoId, setProcesandoId] = useState(null);
  const [fotosFirmadas, setFotosFirmadas] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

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

  async function handleVerFotoProveedor(unidadId, fotoPath) {
    if (!supabase || !fotoPath) return;
    const { data, error } = await supabase.storage
      .from('fotos-proveedores')
      .createSignedUrl(fotoPath, 300);

    if (error || !data?.signedUrl) {
      setErrorMsg('No se pudo cargar la foto privada del proveedor.');
      return;
    }
    setFotosFirmadas((prev) => ({ ...prev, [unidadId]: data.signedUrl }));
  }

  if (pendientes.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No hay postulaciones pendientes por revisar en este momento.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {errorMsg}
        </div>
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

        return (
          <article
            key={u.id}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-unimet-blue">
                    {u.codigo}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Pendiente
                  </span>
                  <span className="text-xs text-slate-500">
                    Postulada: {new Date(u.creado_en).toLocaleDateString('es-VE')}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-unimet-blue">{u.titulo}</h3>
                <p className="text-sm text-slate-600">
                  {zona?.nombre || 'Sin zona'} · ${Number(u.precio_mensual).toFixed(2)}/mes ·{' '}
                  {u.tipo_unidad.replaceAll('_', ' ')} · Capacidad {u.capacidad} ·{' '}
                  {u.bano_privado ? 'Baño privado' : 'Baño compartido'} · Sexo: {u.sexo_aceptado}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={ocupada}
                  onClick={() => handleAprobar(u.id)}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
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
                  className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  Rechazar
                </button>
              </div>
            </div>

            {/* Panel de motivo obligatorio al rechazar */}
            {rechazoActivoId === u.id && (
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4">
                <label
                  htmlFor={`motivo-${u.id}`}
                  className="block text-xs font-semibold text-red-800"
                >
                  Motivo del rechazo (obligatorio — queda en el historial de revisión)
                </label>
                <textarea
                  id={`motivo-${u.id}`}
                  rows={2}
                  value={motivoRechazo}
                  onChange={(e) => setMotivoRechazo(e.target.value)}
                  placeholder="Ej. Faltan fotos del baño o dirección incompleta"
                  className="mt-1.5 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm focus:outline-none"
                />
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    disabled={ocupada}
                    onClick={() => handleConfirmarRechazo(u.id)}
                    className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Confirmar rechazo
                  </button>
                  <button
                    type="button"
                    onClick={() => setRechazoActivoId(null)}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Detalles completos: Proveedor + Inmueble + Unidad */}
            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="font-semibold text-unimet-blue">Proveedor (datos privados)</p>
                <p className="mt-1 text-slate-700">
                  <strong>
                    {prov?.tipo_proveedor === 'N'
                      ? `${pn?.nombres || ''} ${pn?.apellidos || ''}`
                      : org?.razon_social || 'Organización'}
                  </strong>{' '}
                  ({prov?.tipo_documento}-{prov?.documento})
                </p>
                {prov?.tipo_proveedor === 'O' && org?.persona_contacto && (
                  <p className="text-slate-600">Contacto: {org.persona_contacto}</p>
                )}
                <p className="mt-0.5 text-slate-600">
                  {prov?.correo} · Móvil: {prov?.telefono_movil}
                  {prov?.telefono_local ? ` · Local: ${prov.telefono_local}` : ''}
                </p>
                {pn?.foto_path && (
                  <div className="mt-2">
                    {fotosFirmadas[u.id] ? (
                      <img
                        src={fotosFirmadas[u.id]}
                        alt="Foto del proveedor"
                        className="h-14 w-14 rounded-full border border-slate-300 object-cover"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleVerFotoProveedor(u.id, pn.foto_path)}
                        className="font-semibold text-unimet-orange-dark underline"
                      >
                        Ver foto del proveedor (con consentimiento)
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="font-semibold text-unimet-blue">Inmueble y condiciones</p>
                <p className="mt-1 text-slate-700">
                  <strong>Dirección:</strong> {inm?.direccion}
                </p>
                <p className="text-slate-600">
                  <strong>Referencia:</strong> {inm?.punto_referencia}
                </p>
                <p className="mt-1 text-slate-600">
                  Depósito: {u.meses_deposito} mes(es) · Adelanto: {u.meses_adelantados} mes(es)
                  {u.duracion_contrato_meses ? ` · Contrato: ${u.duracion_contrato_meses} m` : ''}
                </p>
                {servicios.length > 0 && (
                  <p className="mt-1 text-slate-600">
                    <strong>Servicios:</strong> {servicios.join(', ')}
                  </p>
                )}
                {comodidades.length > 0 && (
                  <p className="text-slate-600">
                    <strong>Comodidades:</strong> {comodidades.join(', ')}
                  </p>
                )}
                {pagos.length > 0 && (
                  <p className="text-slate-600">
                    <strong>Pagos:</strong> {pagos.join(', ')}
                  </p>
                )}
              </div>
            </div>

            {u.descripcion && <p className="text-sm text-slate-700">{u.descripcion}</p>}

            {fotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {fotos.map((img) => (
                  <a
                    key={`${u.id}-${img.orden}`}
                    href={img.ruta}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-lg border border-slate-200"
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
          </article>
        );
      })}
    </div>
  );
}
