import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Scale,
  ScrollText,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SectionTitle from '../components/ui/SectionTitle';

/*
 * Documentos descargables oficiales de la DDBE para RESIMET.
 * Los PDF viven en public/documentos/ para servirse directamente con descarga
 * y vista previa embebida sin depender de permisos de Google Drive.
 */
const DOCUMENTOS = [
  {
    id: 'contrato',
    titulo: 'Modelo de contrato de arrendamiento referencial',
    descripcion:
      'Descarga nuestro modelo de contrato referencial y adáptalo fácilmente a tu acuerdo con el proveedor. Ahorra tiempo y asegúrate de cubrir los puntos importantes antes de firmar.',
    archivo: 'modelo-contrato-arrendamiento.pdf',
    nombreDescarga: 'Modelo-Contrato-Arrendamiento-RESIMET.pdf',
    meta: 'PDF · 6 páginas · 129 KB',
    icono: Scale,
  },
  {
    id: 'normas',
    titulo: 'Modelo de normas de convivencia referencial',
    descripcion:
      'Parte de nuestro modelo de normas de convivencia para definir reglas claras sobre áreas comunes, horarios de silencio, visitas y seguridad dentro de la residencia.',
    archivo: 'modelo-normas-convivencia.pdf',
    nombreDescarga: 'Modelo-Normas-Convivencia-RESIMET.pdf',
    meta: 'PDF · 2 páginas · 74 KB',
    icono: ScrollText,
  },
];

// En celulares los navegadores no muestran PDFs incrustados (salen cajas negras):
// por debajo de 768 px solo se ofrece la descarga.
const CONSULTA_ESCRITORIO = '(min-width: 768px)';

function useEsEscritorio() {
  const [esEscritorio, setEsEscritorio] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(CONSULTA_ESCRITORIO).matches
  );
  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
    const alCambiar = (e) => setEsEscritorio(e.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return esEscritorio;
}

function TarjetaDocumento({ documento }) {
  const { titulo, descripcion, archivo, nombreDescarga, meta } = documento;
  const Icono = documento.icono;
  const [mostrarPreview, setMostrarPreview] = useState(true);
  const esEscritorio = useEsEscritorio();
  const urlArchivo = `/documentos/${archivo}`;

  return (
    <Card as="li" className="overflow-hidden border border-line">
      <div className="flex flex-col gap-5 p-6 sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-start gap-2.5 text-h3 text-unimet-blue">
              <Icono
                aria-hidden="true"
                strokeWidth={1.65}
                className="mt-0.5 size-6 shrink-0 text-unimet-blue"
              />
              <span>{titulo}</span>
            </h2>
            <p className="mt-2 max-w-prose text-sm text-ink-muted">{descripcion}</p>
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-subtle">
              <FileText aria-hidden="true" className="size-3.5" />
              {meta}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Button
              href={urlArchivo}
              download={nombreDescarga}
              variant="primary"
              icon={Download}
              size="sm"
            >
              Descargar PDF
              <span className="sr-only"> {titulo}</span>
            </Button>

            <a
              href={urlArchivo}
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex min-h-10 items-center gap-1.5 rounded-control border border-line bg-white px-3.5 py-2 text-xs font-semibold text-unimet-blue transition-colors hover:border-unimet-blue hover:bg-unimet-blue-50"
            >
              <ExternalLink aria-hidden="true" className="size-3.5" />
              Abrir en pestaña
            </a>

            <button
              type="button"
              onClick={() => setMostrarPreview((prev) => !prev)}
              aria-expanded={mostrarPreview}
              className="hidden md:inline-flex min-h-10 items-center gap-1.5 rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-unimet-blue hover:text-unimet-blue"
            >
              {mostrarPreview ? (
                <>
                  <EyeOff aria-hidden="true" className="size-3.5" />
                  Ocultar vista previa
                </>
              ) : (
                <>
                  <Eye aria-hidden="true" className="size-3.5" />
                  Ver vista previa
                </>
              )}
            </button>
          </div>
        </div>

        {esEscritorio && mostrarPreview && (
          <div className="overflow-hidden rounded-control border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-surface-strong/70 px-3.5 py-2 text-xs text-ink-muted">
              <span className="font-medium text-ink">Vista previa del documento</span>
              <span className="hidden sm:inline">
                Usa los controles internos para zoom o imprimir
              </span>
            </div>
            <iframe
              src={`${urlArchivo}#view=FitH`}
              title={`Vista previa de ${titulo}`}
              loading="lazy"
              className="h-[520px] w-full bg-white sm:h-[620px]"
            />
          </div>
        )}
      </div>
    </Card>
  );
}

export default function Documentos() {
  return (
    <div className="space-y-8">
      <header className="entrada max-w-prose">
        <SectionTitle
          as="h1"
          title="Descarga y personaliza tus documentos"
          description="Utiliza nuestras plantillas referenciales como base para formalizar tus acuerdos de alojamiento. Descárgalas en PDF; en computadora también puedes revisarlas aquí mismo."
        />
      </header>

      <ul className="entrada grid max-w-5xl gap-6">
        {DOCUMENTOS.map((doc) => (
          <TarjetaDocumento key={doc.id} documento={doc} />
        ))}
      </ul>

      <Card className="entrada flex flex-wrap items-center justify-between gap-4 border border-line bg-surface p-6 max-w-5xl">
        <div className="max-w-prose">
          <p className="text-sm font-semibold text-unimet-blue">
            ¿Necesitas orientación sobre algún acuerdo o cláusula?
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Recuerda que el contrato se suscribe directamente entre el arrendador y el responsable
            económico del estudiante. Si tienes dudas generales, puedes escribirnos.
          </p>
        </div>
        <Link
          to="/contacto"
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-unimet-blue hover:underline"
        >
          Contactar a la DDBE
          <ArrowRight aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </Link>
      </Card>
    </div>
  );
}
