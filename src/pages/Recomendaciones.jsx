import {
  BusFront,
  ClipboardCheck,
  ConciergeBell,
  MapPin,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Button from '../components/ui/Button';

/*
 * "¿Cómo elegir mi residencia?": los 6 consejos de la DDBE en texto (antes eran imágenes).
 * Seguridad va resaltada porque el propio consejo la llama "lo primordial",
 * y sus preguntas van en lista para usarlas como checklist en la visita.
 */

const CONSEJOS = [
  {
    icono: MapPin,
    titulo: 'Zona y ubicación',
    texto:
      'Impacta directo en la seguridad y la movilidad. Busca un punto estratégico, cerca de paradas de transporte público.',
  },
  {
    icono: BusFront,
    titulo: 'Acceso y transporte',
    texto:
      'Que quede cerca del centro de estudio o de una parada de transporte o estación de metro, para moverte con seguridad.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Seguridad',
    destacado: true,
    texto: 'Es lo primordial. Pregunta por:',
    lista: [
      'La iluminación exterior.',
      'La organización vecinal.',
      'Si la zona es transitada o solitaria, y desde qué hora.',
      'Si hay cámaras dentro.',
      'La experiencia previa y la confiabilidad de los huéspedes.',
    ],
  },
  {
    icono: Wallet,
    titulo: 'Costo',
    texto:
      'Evalúa el costo-beneficio y prioriza la seguridad y la comodidad sobre el ahorro inicial. Hay opciones accesibles; conoce bien los términos y condiciones por la inflación.',
  },
  {
    icono: ConciergeBell,
    titulo: 'Servicios',
    texto:
      'Un ambiente familiar y servicios clave como cocina o derecho a cocinar, lavandería, TV por cable, estacionamiento, salón de estudio, gimnasio, electrodomésticos, áreas de esparcimiento y servicio de emergencia.',
  },
  {
    icono: ClipboardCheck,
    titulo: 'Condiciones',
    texto:
      'Al visitar, revisa que la infraestructura, las instalaciones, el mobiliario y los equipos estén en buen estado, y que haya áreas de esparcimiento (de encuentro, estudio o deporte).',
  },
];

function Consejo({ icono, titulo, texto, lista, destacado }) {
  const Icono = icono;
  return (
    <li
      className={`rounded-card p-6 sm:p-7 ${
        destacado ? 'bg-unimet-blue-50' : 'border border-line bg-white'
      }`}
    >
      <h2 className="flex items-center gap-3 text-h3 text-ink">
        <Icono aria-hidden="true" strokeWidth={1.75} className="size-6 shrink-0 text-unimet-blue" />
        {titulo}
      </h2>
      <p className="mt-3 text-ink-muted">{texto}</p>
      {lista && (
        <ul className="mt-3 grid gap-1.5 text-ink">
          {lista.map((item) => (
            <li key={item} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[0.6875rem] size-1.5 shrink-0 rounded-full bg-unimet-blue"
              />
              {item}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Recomendaciones() {
  return (
    <div>
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">¿Cómo elegir mi residencia?</h1>
        <p className="mt-heading text-lead text-ink-muted">
          El éxito de la elección estará directamente vinculado a las expectativas que se tengan con
          respecto al lugar de hospedaje. Sin embargo, es importante tener en cuenta:
        </p>
      </header>

      <ol className="mt-content grid max-w-5xl gap-4 md:grid-cols-2 lg:gap-5">
        {CONSEJOS.map((c) => (
          <Consejo key={c.titulo} {...c} />
        ))}
      </ol>

      <section
        aria-labelledby="buscar-titulo"
        className="mt-section flex flex-col gap-6 border-t border-line pt-10 md:flex-row md:items-center md:justify-between"
      >
        <div className="max-w-prose">
          <h2 id="buscar-titulo" className="text-h2 text-ink">
            ¿Listo para buscar?
          </h2>
          <p className="mt-heading text-ink-muted">
            Todas las residencias del catálogo fueron revisadas y aprobadas por la DDBE.
          </p>
        </div>
        <Button to="/catalogo" size="lg" icon={Search} className="shrink-0">
          Ver el catálogo
        </Button>
      </section>
    </div>
  );
}
