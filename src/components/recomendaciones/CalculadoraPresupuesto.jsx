import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Button from '../ui/Button';

/*
 * Calculadora de presupuesto mensual. Funciona solo en el navegador y no guarda nada.
 * step="any": acepta cualquier monto (con o sin decimales); el navegador no rechaza valores.
 * En celular el total queda fijo abajo mientras se recorre la calculadora (sticky).
 */

const RUBROS = [
  { clave: 'alquiler', label: 'Alquiler', ayuda: 'Canon mensual de la residencia' },
  { clave: 'comida', label: 'Comida', ayuda: 'Mercado, comedor y comidas fuera' },
  { clave: 'transporte', label: 'Transporte', ayuda: 'Pasajes, metro o gasolina' },
  { clave: 'servicios', label: 'Servicios', ayuda: 'Lo que no incluye el alquiler' },
  { clave: 'otros', label: 'Otros gastos', ayuda: 'Materiales, salud, imprevistos' },
];

const VACIO = Object.fromEntries(RUBROS.map((r) => [r.clave, '']));

// Mismo formato que el resto del sitio ("$280"); decimales solo si los hay.
const numero = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 });
const formatoPrecio = (monto) => '$' + numero.format(monto);

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white py-2.5 pr-3.5 pl-8 text-[0.9375rem] text-ink tabular-nums ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function CalculadoraPresupuesto() {
  const base = useId();
  const [montos, setMontos] = useState(VACIO);

  const total = RUBROS.reduce((suma, r) => {
    const n = Number.parseFloat(montos[r.clave]);
    return suma + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);
  const hayDatos = RUBROS.some((r) => montos[r.clave] !== '');

  return (
    <div className="grid gap-6 rounded-card border border-line bg-white p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
      <form onSubmit={(e) => e.preventDefault()} className="grid gap-4 sm:grid-cols-2">
        {RUBROS.map((r) => {
          const id = `${base}-${r.clave}`;
          return (
            <div key={r.clave}>
              <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {r.label}
              </label>
              <p id={`${id}-ayuda`} className="text-xs text-ink-subtle">
                {r.ayuda}
              </p>
              <div className="relative mt-1.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
                >
                  $
                </span>
                <input
                  id={id}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  aria-describedby={`${id}-ayuda`}
                  value={montos[r.clave]}
                  onChange={(e) => setMontos((m) => ({ ...m, [r.clave]: e.target.value }))}
                  className={CAMPO}
                />
              </div>
            </div>
          );
        })}
      </form>

      <div className="sticky bottom-3 z-10 flex flex-col justify-between gap-4 rounded-card bg-unimet-blue-50 p-5 shadow-lift lg:static lg:self-start lg:shadow-none">
        <div>
          <p className="text-sm font-semibold text-ink">Total mensual estimado</p>
          <p
            aria-live="polite"
            className="mt-1 text-[2rem] leading-tight font-bold tracking-tight text-unimet-blue tabular-nums"
          >
            {formatoPrecio(total)}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            Compáralo con lo que puedes pagar cada mes antes de comprometerte.
          </p>
        </div>
        {hayDatos && (
          <Button variant="outline" size="sm" icon={RotateCcw} onClick={() => setMontos(VACIO)}>
            Borrar montos
          </Button>
        )}
      </div>
    </div>
  );
}
