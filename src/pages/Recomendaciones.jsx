import {
  Banknote,
  BusFront,
  ClipboardCheck,
  ClipboardList,
  ConciergeBell,
  MapPin,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import Button from '../components/ui/Button';
import CalculadoraPresupuesto from '../components/recomendaciones/CalculadoraPresupuesto';
import CanalesReporte from '../components/recomendaciones/CanalesReporte';
import ChecklistVisita from '../components/recomendaciones/ChecklistVisita';
import { SEGURIDAD_PAGOS } from '../data/contenidoDDBE';

/*
 * "¿Cómo elegir mi residencia?": los 6 consejos de la DDBE en texto (antes eran imágenes).
 * Seguridad va resaltada porque el propio consejo la llama "lo primordial",
 * y sus preguntas van en lista para usarlas como checklist en la visita.
 *
 * Debajo: checklist de visita, seguridad al pagar, calculadora de presupuesto y canales
 * de reporte. Los textos PENDIENTE DDBE viven en src/data/contenidoDDBE.js.
 */

const SECCIONES = [
  { id: 'consejos', label: 'Consejos' },
  { id: 'visita', label: 'Checklist de visita' },
  { id: 'pagos', label: 'Seguridad al pagar' },
  { id: 'presupuesto', label: 'Presupuesto mensual' },
  { id: 'reportar', label: 'Reportar y emergencias' },
];

const ICONOS_PAGOS = [Banknote, ClipboardList];

function Seccion({ id, titulo, descripcion, children }) {
  return (
    <section aria-labelledby={`${id}-titulo`} id={id} className="mt-section scroll-mt-24">
      <header className="max-w-prose">
        <h2 id={`${id}-titulo`} className="text-h2 text-ink">
          {titulo}
        </h2>
        {descripcion && <p className="mt-heading text-ink-muted">{descripcion}</p>}
      </header>
      <div className="mt-content">{children}</div>
    </section>
  );
}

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

      <nav aria-label="En esta página" className="no-imprimir mt-6">
        <ul className="flex flex-wrap gap-2">
          {SECCIONES.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="inline-flex min-h-10 items-center rounded-full border border-line bg-white px-4 text-sm font-medium text-ink-muted transition-colors hover:border-unimet-blue/40 hover:text-unimet-blue"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <ol
        id="consejos"
        className="mt-content grid max-w-5xl scroll-mt-24 gap-4 md:grid-cols-2 lg:gap-5"
      >
        {CONSEJOS.map((c) => (
          <Consejo key={c.titulo} {...c} />
        ))}
      </ol>

      <div className="max-w-5xl">
        <Seccion
          id="visita"
          titulo="Cuando vayas a visitarla"
          descripcion="Usa esta lista en la visita para no olvidar nada. Puedes marcarla en el teléfono o imprimirla."
        >
          <ChecklistVisita />
        </Seccion>

        <Seccion id="pagos" titulo="Antes de pagar">
          <ul className="grid gap-4 md:grid-cols-2">
            {SEGURIDAD_PAGOS.items.map((item, i) => {
              const Icono = ICONOS_PAGOS[i] ?? Banknote;
              return (
                <li
                  key={item.titulo}
                  className="flex items-start gap-4 rounded-card border border-unimet-orange-100 bg-unimet-orange-50 p-5 sm:p-6"
                >
                  <Icono
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="mt-0.5 size-6 shrink-0 text-unimet-orange-ink"
                  />
                  <div>
                    <h3 className="text-h3 text-ink">{item.titulo}</h3>
                    <p className="mt-1.5 text-ink-muted">{item.texto}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Seccion>

        <Seccion
          id="presupuesto"
          titulo="Calcula tu presupuesto mensual"
          descripcion="Escribe cuánto gastarías al mes en cada rubro para ver el total. No se guarda nada."
        >
          <CalculadoraPresupuesto />
        </Seccion>

        <Seccion
          id="reportar"
          titulo="Si algo sale mal"
          descripcion="Cómo avisar a RESIMET y a quién llamar en una emergencia."
        >
          <CanalesReporte />
        </Seccion>
      </div>

      <section
        aria-labelledby="buscar-titulo"
        className="mt-section flex flex-col gap-6 border-t border-line pt-10 md:flex-row md:items-center md:justify-between"
      >
        <div className="max-w-prose">
          <h2 id="buscar-titulo" className="text-h2 text-ink">
            ¿Listo para buscar?
          </h2>
          <p className="mt-heading text-ink-muted">
            La DDBE revisó y aprobó cada residencia del catálogo.
          </p>
        </div>
        <Button to="/catalogo" size="lg" icon={Search} className="shrink-0">
          Ver el catálogo
        </Button>
      </section>
    </div>
  );
}
