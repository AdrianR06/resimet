import BuscadorResidencias from '../BuscadorResidencias';
import { unsplash } from '../../data/demoResidencias';

/*
 * Hero del inicio ("Visto bueno").
 *
 * Izquierda: título con el trazo de visto bueno bajo "Unimet" y la descripción.
 * Derecha: collage de 3 fotos de habitaciones, sin velo ni filtros: las fotos convencen.
 * Debajo, a todo lo ancho: el buscador.
 *
 * Única animación de entrada del sitio: el collage aparece escalonado (clase .entrada)
 * y el trazo se dibuja una vez. Ambos se anulan con prefers-reduced-motion.
 * Fotos de Unsplash sin personas; para cambiarlas, cambia los id de COLLAGE.
 */

const COLLAGE = [
  {
    id: '1522771739844-6a9f6d5f14af',
    alt: 'Habitación con cama de cojines azules y lámpara de mesa encendida',
    clase: 'col-span-2 row-span-2',
    ancho: 640,
    ratio: 1,
    retraso: '0ms',
  },
  {
    id: '1502672260266-1c1ef2d93688',
    alt: 'Sala luminosa con sofá gris, plantas y escritorio',
    clase: '',
    ancho: 360,
    ratio: 4 / 3,
    retraso: '70ms',
  },
  {
    id: '1595526114035-0d45ed16cfbf',
    alt: 'Habitación blanca con ventana amplia',
    clase: '',
    ancho: 360,
    ratio: 4 / 3,
    retraso: '130ms',
  },
];

function Collage() {
  return (
    <div className="grid h-48 grid-cols-3 grid-rows-2 gap-2.5 sm:h-64 lg:h-[16rem] lg:gap-3">
      {COLLAGE.map((f, i) => {
        const { src, srcSet } = unsplash(f.id, { width: f.ancho, ratio: f.ratio });
        return (
          <div
            key={f.id}
            style={{ '--retraso': f.retraso }}
            className={`entrada overflow-hidden rounded-card bg-surface-strong ${f.clase}`}
          >
            <img
              src={src}
              srcSet={srcSet}
              sizes={
                i === 0 ? '(min-width: 1024px) 24rem, 66vw' : '(min-width: 1024px) 12rem, 33vw'
              }
              alt={f.alt}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              className="size-full object-cover"
            />
          </div>
        );
      })}
    </div>
  );
}

export default function Hero() {
  return (
    <section aria-labelledby="hero-titulo" className="bg-white">
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-6 lg:pt-8 lg:pb-8">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <h1 id="hero-titulo" className="text-display text-unimet-blue">
              Tu hogar cerca de la <span className="visto-bueno">Unimet</span>
            </h1>
            <p className="mt-5 max-w-[34rem] text-lead text-ink-muted">
              Residencias revisadas y aprobadas por la DDBE para estudiantes que vienen de fuera de
              Caracas.
            </p>
          </div>
          <Collage />
        </div>

        <div className="mt-6">
          <BuscadorResidencias />
        </div>
      </div>
    </section>
  );
}
