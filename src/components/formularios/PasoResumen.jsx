import { SEXOS_ACEPTADOS, TIPOS_INMUEBLE, TIPOS_UNIDAD } from '../../lib/postulacionValidation';

function findLabel(list, value) {
  return list.find((item) => item.value === value)?.label || value;
}

export default function PasoResumen({ proveedor, inmueble, unidades, catalogos }) {
  const zonaNombre =
    catalogos.zonas.find((z) => String(z.id) === String(inmueble.zona_id))?.nombre || 'Sin zona';

  const serviciosSeleccionados = catalogos.servicios
    .filter((s) => inmueble.servicio_ids.includes(s.id))
    .map((s) => s.nombre);

  const pagosSeleccionados = catalogos.formasPago
    .filter((fp) => inmueble.forma_pago_ids.includes(fp.id))
    .map((fp) => fp.nombre);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-h3 text-unimet-blue">4. Revisión antes de enviar</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Verifica que los datos estén correctos. Al enviar, tus unidades quedarán en estado{' '}
          <strong>pendiente</strong> hasta que el equipo de RESIMET las verifique y apruebe.
        </p>
      </div>

      {/* Resumen Proveedor */}
      <div className="rounded-control border border-line bg-surface p-4 text-sm">
        <h3 className="font-semibold text-unimet-blue">Proveedor (privado · solo DDBE)</h3>
        <dl className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-subtle">Identificación</dt>
            <dd className="font-medium text-ink">
              {proveedor.tipo_documento}-{proveedor.documento.replace(/[.\-\s]/g, '')}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-subtle">
              {proveedor.tipo_proveedor === 'N' ? 'Nombre completo' : 'Razón social / Contacto'}
            </dt>
            <dd className="font-medium text-ink">
              {proveedor.tipo_proveedor === 'N'
                ? `${proveedor.nombres} ${proveedor.apellidos}`
                : `${proveedor.razon_social} (${proveedor.persona_contacto})`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-subtle">Correo</dt>
            <dd className="font-medium text-ink">{proveedor.correo}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-subtle">Teléfono móvil</dt>
            <dd className="font-medium text-ink">{proveedor.telefono_movil}</dd>
          </div>
        </dl>
      </div>

      {/* Resumen Inmueble */}
      <div className="rounded-control border border-line bg-surface p-4 text-sm">
        <h3 className="font-semibold text-unimet-blue">Inmueble</h3>
        <dl className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-subtle">Zona y tipo</dt>
            <dd className="font-medium text-ink">
              {zonaNombre} · {findLabel(TIPOS_INMUEBLE, inmueble.tipo_inmueble)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-subtle">Punto de referencia</dt>
            <dd className="font-medium text-ink">{inmueble.punto_referencia}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-ink-subtle">Servicios del inmueble</dt>
            <dd className="font-medium text-ink">
              {serviciosSeleccionados.length > 0 ? serviciosSeleccionados.join(', ') : 'Ninguno'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-ink-subtle">Formas de pago</dt>
            <dd className="font-medium text-ink">
              {pagosSeleccionados.join(', ')}
              {inmueble.otras_formas_pago ? ` (${inmueble.otras_formas_pago})` : ''}
            </dd>
          </div>
        </dl>
      </div>

      {/* Resumen Unidades */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-unimet-blue">
          Unidades a postular ({unidades.length})
        </h3>
        {unidades.map((u, idx) => {
          const portada = u.fotos.find((f) => f.es_portada) || u.fotos[0];
          const comodidadesNombres = catalogos.comodidades
            .filter((c) => u.comodidad_ids.includes(c.id))
            .map((c) => c.nombre);

          return (
            <div
              key={u.localId}
              className="flex flex-col gap-4 rounded-control border border-line bg-white p-4 shadow-soft sm:flex-row"
            >
              {portada && (
                <img
                  src={portada.preview}
                  alt={u.titulo}
                  className="h-24 w-full rounded-control object-cover sm:w-32"
                />
              )}
              <div className="flex-1 text-sm">
                <p className="font-bold text-unimet-blue">
                  #{idx + 1} · {u.titulo}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {findLabel(TIPOS_UNIDAD, u.tipo_unidad)} ·{' '}
                  <strong className="tabular-nums text-ink">
                    ${Number(u.precio_mensual).toFixed(2)}/mes
                  </strong>{' '}
                  · Capacidad: {u.capacidad} · {u.bano_privado ? 'Baño privado' : 'Baño compartido'}{' '}
                  · {findLabel(SEXOS_ACEPTADOS, u.sexo_aceptado)}
                </p>
                <p className="mt-1 text-xs text-ink-subtle">
                  Depósito: {u.meses_deposito} mes(es) · Adelanto: {u.meses_adelantados} mes(es) ·{' '}
                  {u.fotos.length} foto(s)
                </p>
                {comodidadesNombres.length > 0 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Comodidades: {comodidadesNombres.join(', ')}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
