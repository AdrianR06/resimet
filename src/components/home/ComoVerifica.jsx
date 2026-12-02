import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

/*
 * "Cómo verifica la DDBE": el proceso real que hace confiable a RESIMET.
 * Franja azul UNIMET = habla la institución. Reemplaza los sellos del hero y la
 * insignia que se repetía en cada tarjeta.
 *
 * Los pasos describen el flujo que ya existe en el sistema: postulación del proveedor
 * (/formularios), revisión de la DDBE (tabla `revision`: aprueba o rechaza con motivo)
 * y catálogo público solo con unidades aprobadas. Sin cifras ni testimonios inventados.
 */

const PASOS = [
  {
    titulo: 'El proveedor postula su alojamiento',
    texto: 'Envía los datos del inmueble, de cada unidad que alquila y sus fotos.',
  },
  {
    titulo: 'La DDBE lo revisa',
    texto:
      'La Gerencia de Atención Socioeconómica Estudiantil revisa cada unidad y la aprueba o la rechaza con un motivo.',
  },
  {
    titulo: 'Solo se publica lo aprobado',
    texto:
      'En el catálogo ves únicamente unidades aprobadas, sin los datos personales del proveedor.',
  },
];

export default function ComoVerifica() {
  return (
    <section aria-labelledby="verifica-titulo" className="bg-unimet-blue text-white">
      <div className="mx-auto max-w-6xl px-4 py-section">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 id="verifica-titulo" className="max-w-xl text-h2 text-white">
            Cómo <span className="visto-bueno">verifica</span> la DDBE cada residencia
          </h2>
          <Link
            to="/formularios"
            className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-white hover:underline"
          >
            ¿Tienes un alojamiento? Postúlalo
            <ArrowRight
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 transition-transform duration-200 ease-out-soft group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <ol className="mt-content grid gap-8 md:grid-cols-3 md:gap-10">
          {PASOS.map((paso, i) => (
            <li key={paso.titulo} className="border-t border-white/25 pt-5">
              <span
                aria-hidden="true"
                className="text-[2.5rem] leading-none font-bold tracking-tight text-white/60 tabular-nums"
              >
                {i + 1}
              </span>
              <h3 className="mt-3 text-h3 text-white">{paso.titulo}</h3>
              <p className="mt-2 text-white/80">{paso.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
