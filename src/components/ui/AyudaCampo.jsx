import { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

/**
 * Botón accesible con ícono de signo de interrogación (?) que despliega
 * ejemplos prácticos para ayudar al usuario a rellenar un campo.
 */
export default function AyudaCampo({ titulo, ejemplos = [], nota }) {
  const [abierto, setAbierto] = useState(false);
  const idPopover = useId();
  const contenedorRef = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;

    function alClicFuera(event) {
      if (contenedorRef.current && !contenedorRef.current.contains(event.target)) {
        setAbierto(false);
      }
    }
    function alPresionar(event) {
      if (event.key === 'Escape') setAbierto(false);
    }

    document.addEventListener('mousedown', alClicFuera);
    document.addEventListener('keydown', alPresionar);
    return () => {
      document.removeEventListener('mousedown', alClicFuera);
      document.removeEventListener('keydown', alPresionar);
    };
  }, [abierto]);

  return (
    <span ref={contenedorRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={idPopover}
        aria-label={`Ver ejemplos para ${titulo}`}
        title={`Ejemplos: ${titulo}`}
        className="ml-1.5 inline-flex size-5 items-center justify-center rounded-full text-unimet-blue/80 transition-colors hover:bg-unimet-blue-50 hover:text-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue"
      >
        <HelpCircle aria-hidden="true" strokeWidth={2} className="size-4" />
      </button>

      {abierto && (
        <div
          id={idPopover}
          role="dialog"
          aria-label={`Ejemplos para ${titulo}`}
          className="absolute bottom-full left-0 z-30 mb-2 w-72 max-w-[85vw] rounded-control border border-unimet-blue-200 bg-white p-3.5 text-left text-xs text-ink shadow-lift sm:w-80"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-unimet-blue">{titulo}</p>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar ayuda"
              className="rounded p-0.5 text-ink-subtle hover:bg-surface hover:text-ink"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>

          {ejemplos.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-ink-muted">
              {ejemplos.map((ej) => (
                <li key={ej} className="flex items-start gap-1.5">
                  <span aria-hidden="true" className="font-bold text-unimet-orange-ink">
                    ·
                  </span>
                  <span>{ej}</span>
                </li>
              ))}
            </ul>
          )}

          {nota && <p className="mt-2 border-t border-line pt-2 text-ink-subtle">{nota}</p>}
        </div>
      )}
    </span>
  );
}
