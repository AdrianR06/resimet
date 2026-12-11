import { Flag, Mail, MessageSquare, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { CORREO_RESIDENCIAS } from '../../data/ddbe';
import { CANALES_EMERGENCIA } from '../../data/contenidoDDBE';

/*
 * Canales para reportar un problema y teléfonos de emergencia.
 * Teléfonos PENDIENTE DDBE (src/data/contenidoDDBE.js): con telefono null se muestra
 * "Número por confirmar". Nunca inventar números.
 */

export default function CanalesReporte() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-card border border-line bg-white p-6 sm:p-7">
        <h3 className="flex items-center gap-3 text-h3 text-ink">
          <Flag aria-hidden="true" strokeWidth={1.75} className="size-5.5 text-unimet-blue" />
          Reporta un problema
        </h3>
        <p className="mt-2 text-ink-muted">
          Si algo no coincide con lo publicado o tienes un problema con una residencia, cuéntaselo a
          RESIMET. Los reportes son confidenciales.
        </p>
        <div className="mt-5 flex flex-col items-start gap-3">
          <Button to="/cuenta?tab=reportes" variant="secondary" icon={Flag}>
            Reportar desde Mi cuenta
          </Button>
          {CORREO_RESIDENCIAS && (
            <a
              href={`mailto:${CORREO_RESIDENCIAS}`}
              className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold break-all text-unimet-blue hover:underline"
            >
              <Mail aria-hidden="true" strokeWidth={1.75} className="size-4.5 shrink-0" />
              {CORREO_RESIDENCIAS}
            </a>
          )}
          <Link
            to="/contacto"
            className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold text-unimet-blue hover:underline"
          >
            <MessageSquare aria-hidden="true" strokeWidth={1.75} className="size-4.5 shrink-0" />
            Formulario de contacto
          </Link>
        </div>
      </div>

      <div className="rounded-card bg-surface p-6 sm:p-7">
        <h3 className="flex items-center gap-3 text-h3 text-ink">
          <Phone aria-hidden="true" strokeWidth={1.75} className="size-5.5 text-unimet-blue" />
          Apoyo y emergencias UNIMET
        </h3>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {CANALES_EMERGENCIA.canales.map(({ nombre, telefono, detalle }) => (
            <li key={nombre} className="py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="font-semibold text-ink">{nombre}</span>
                {telefono && (
                  <a
                    href={`tel:${telefono.replace(/[^\d+]/g, '')}`}
                    className="font-semibold text-unimet-blue tabular-nums hover:underline"
                  >
                    {telefono}
                  </a>
                )}
              </div>
              {!telefono && detalle && <p className="mt-1 text-sm text-ink-muted">{detalle}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
