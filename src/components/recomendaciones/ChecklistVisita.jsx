import { useId, useState } from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import Button from '../ui/Button';
import { CHECKLIST_VISITA } from '../../data/contenidoDDBE';

/*
 * Checklist para la visita física. Solo visual: marca en pantalla y no guarda nada.
 * "Imprimir" imprime solo este bloque (clase en <body> + reglas @media print en index.css).
 * Contenido: borrador PENDIENTE DDBE en src/data/contenidoDDBE.js.
 */

export default function ChecklistVisita() {
  const base = useId();
  const [marcados, setMarcados] = useState(() => new Set());
  const total = CHECKLIST_VISITA.grupos.reduce((n, g) => n + g.items.length, 0);

  function alternar(clave) {
    setMarcados((prev) => {
      const sig = new Set(prev);
      if (sig.has(clave)) sig.delete(clave);
      else sig.add(clave);
      return sig;
    });
  }

  function imprimir() {
    document.body.classList.add('imprimir-checklist');
    const limpiar = () => {
      document.body.classList.remove('imprimir-checklist');
      window.removeEventListener('afterprint', limpiar);
    };
    window.addEventListener('afterprint', limpiar);
    window.print();
  }

  return (
    <div id="checklist-visita" className="rounded-card border border-line bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-prose">
          <h3 className="text-h3 text-ink">Checklist para la visita</h3>
          <p className="mt-1.5 text-sm text-ink-muted">
            Llévala cuando visites una residencia y marca cada punto.
            {CHECKLIST_VISITA.pendiente && ' Lista preliminar.'}
          </p>
        </div>
        <div className="no-imprimir flex flex-wrap gap-2">
          {marcados.size > 0 && (
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={() => setMarcados(new Set())}
            >
              Desmarcar todo
            </Button>
          )}
          <Button variant="secondary" size="sm" icon={Printer} onClick={imprimir}>
            Imprimir
          </Button>
        </div>
      </div>

      <p aria-live="polite" className="no-imprimir mt-4 text-sm font-semibold text-unimet-blue">
        {marcados.size} de {total} revisados
      </p>

      <div className="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-2">
        {CHECKLIST_VISITA.grupos.map((grupo, gi) => (
          <fieldset key={grupo.titulo} className="min-w-0">
            <legend className="text-sm font-semibold text-ink">{grupo.titulo}</legend>
            <ul className="mt-2 grid gap-0.5">
              {grupo.items.map((item, ii) => {
                const clave = `${gi}-${ii}`;
                const id = `${base}-${clave}`;
                const hecho = marcados.has(clave);
                return (
                  <li key={clave}>
                    <label
                      htmlFor={id}
                      className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control px-2 py-2 transition-colors hover:bg-surface"
                    >
                      <input
                        id={id}
                        type="checkbox"
                        checked={hecho}
                        onChange={() => alternar(clave)}
                        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-unimet-blue"
                      />
                      <span className={hecho ? 'text-ink-subtle line-through' : 'text-ink'}>
                        {item}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
