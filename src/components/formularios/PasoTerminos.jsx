import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileCheck2, ScrollText } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { CLAUSULAS_TERMINOS_PROVEEDOR } from '../../data/terminosProveedor';

export default function PasoTerminos({ onAceptar }) {
  const [leidoCompleto, setLeidoCompleto] = useState(false);
  const [acepta, setAcepta] = useState(false);

  function handleScroll(event) {
    if (leidoCompleto) return;
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 24) {
      setLeidoCompleto(true);
    }
  }

  return (
    <Card as="section" className="entrada border border-line p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div className="max-w-prose">
          <p className="inline-flex items-center gap-1.5 text-label uppercase text-unimet-orange-ink">
            <ScrollText aria-hidden="true" className="size-4" />
            Lectura obligatoria antes de postular
          </p>
          <h2 className="mt-1.5 text-h2 text-unimet-blue">
            Términos y Condiciones para Proveedores
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Lee todas las cláusulas del programa RESIMET hasta el final para habilitar el formulario
            de postulación.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            leidoCompleto
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-unimet-orange-100 text-unimet-orange-ink'
          }`}
        >
          <CheckCircle2 aria-hidden="true" className="size-3.5" />
          {leidoCompleto ? 'Lectura completada' : 'Desplaza hasta el final'}
        </span>
      </div>

      {/* Contenedor scrollable con las 11 cláusulas oficiales */}
      <div
        onScroll={handleScroll}
        tabIndex={0}
        aria-label="Texto completo de Términos y Condiciones para Proveedores"
        className="mt-5 max-h-96 space-y-4 overflow-y-auto rounded-control border border-line bg-surface p-5 text-sm leading-relaxed text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-unimet-blue"
      >
        {CLAUSULAS_TERMINOS_PROVEEDOR.map((c) => (
          <article key={c.numero} className="space-y-1">
            <h3 className="font-bold text-unimet-blue">
              {c.numero}. {c.titulo}
            </h3>
            <p>{c.texto}</p>
          </article>
        ))}

        <div className="border-t border-line pt-3 text-xs font-medium text-unimet-blue">
          Fin de los Términos y Condiciones de Registro y Publicación para Proveedores · Programa
          RESIMET (DDBE – UNIMET).
        </div>
      </div>

      {/* Confirmación de lectura y declaración bajo fe de juramento */}
      <div className="mt-5 space-y-4">
        <label
          className={`flex items-start gap-3 rounded-control border p-4 text-sm transition-colors ${
            leidoCompleto
              ? 'cursor-pointer border-unimet-blue-200 bg-unimet-blue-50/50 text-ink'
              : 'cursor-not-allowed border-line bg-surface text-ink-subtle'
          }`}
        >
          <input
            type="checkbox"
            disabled={!leidoCompleto}
            checked={acepta}
            onChange={(e) => setAcepta(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 rounded border-line accent-unimet-orange disabled:opacity-50"
          />
          <span>
            Declaro bajo fe de juramento que soy el propietario o administrador autorizado del
            inmueble, he leído todas las cláusulas y acepto íntegramente los{' '}
            <strong className="text-unimet-blue">
              Términos y Condiciones de Registro y Publicación para Proveedores del Programa RESIMET
            </strong>
            .
          </span>
        </label>

        {!leidoCompleto && (
          <p className="text-xs text-ink-subtle">
            Desplaza la barra de lectura hasta la cláusula 11 para habilitar la casilla de
            aceptación.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
            <FileCheck2 aria-hidden="true" className="size-4 text-unimet-blue" />
            Tu aceptación quedará registrada con fecha y hora al enviar la postulación.
          </span>

          <Button
            type="button"
            variant="primary"
            icon={ArrowRight}
            iconPosition="right"
            disabled={!leidoCompleto || !acepta}
            onClick={onAceptar}
          >
            Acepto y continuar al formulario
          </Button>
        </div>
      </div>
    </Card>
  );
}
