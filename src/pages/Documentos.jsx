import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  Clock,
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
import { NOTA_LEGAL_DOCUMENTOS } from '../data/contenidoDDBE';

/*
 * Documentos descargables de RESIMET. Los archivos viven en public/documentos/.
 *
 * Cada documento ofrece dos descargas: PDF y Word editable (.docx).
 * Para publicar uno basta con copiar el archivo en public/documentos/ con el nombre
 * indicado aquí: la página comprueba al cargar si existe. Si no existe muestra
 * "Disponible pronto" (Vite y Vercel devolverían la página de inicio en vez de un 404,
 * por eso se revisa el tipo de contenido y no solo el código de respuesta).
 */
const DOCUMENTOS = [
  {
    id: 'contrato',
    titulo: 'Modelo de contrato de arrendamiento referencial',
    descripcion:
      'Descarga nuestro modelo de contrato referencial y adáptalo fácilmente a tu acuerdo con el proveedor. Ahorra tiempo y asegúrate de cubrir los puntos importantes antes de firmar.',
    base: 'modelo-contrato-arrendamiento',
    nombreDescarga: 'Modelo-Contrato-Arrendamiento-RESIMET',
    meta: '6 páginas · 129 KB',
    icono: Scale,
  },
  {
    id: 'normas',
    titulo: 'Modelo de normas de convivencia referencial',
    descripcion:
      'Parte de nuestro modelo de normas de convivencia para definir reglas claras sobre áreas comunes, horarios de silencio, visitas y seguridad dentro de la residencia.',
    base: 'modelo-normas-convivencia',
    nombreDescarga: 'Modelo-Normas-Convivencia-RESIMET',
    meta: '2 páginas · 74 KB',
    icono: ScrollText,
  },
  {
    id: 'acta',
    titulo: 'Acta de entrega e inventario de habitación',
    descripcion:
      'Para registrar junto al proveedor el estado de la habitación y lo que contiene el día que entras.',
    base: 'acta-entrega-inventario-habitacion',
    nombreDescarga: 'Acta-Entrega-Inventario-RESIMET',
    meta: null,
    icono: ClipboardList,
  },
];

const FORMATOS = [
  { ext: 'pdf', etiqueta: 'PDF', tipos: ['application/pdf'] },
  {
    ext: 'docx',
    etiqueta: 'Word editable',
    tipos: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
];

/** 'verificando' | 'disponible' | 'pendiente' según exista el archivo en public/documentos/. */
function useArchivoDisponible(url, tipos) {
  const [estado, setEstado] = useState('verificando');
  useEffect(() => {
    let activo = true;
    fetch(url, { method: 'HEAD' })
      .then((r) => {
        const tipo = (r.headers.get('content-type') || '').split(';')[0].trim();
        if (activo) setEstado(r.ok && tipos.includes(tipo) ? 'disponible' : 'pendiente');
      })
      .catch(() => activo && setEstado('pendiente'));
    return () => {
      activo = false;
    };
  }, [url, tipos]);
  return estado;
}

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

function Descarga({ documento, formato, estado, principal }) {
  if (estado === 'disponible') {
    return (
      <Button
        href={`/documentos/${documento.base}.${formato.ext}`}
        download={`${documento.nombreDescarga}.${formato.ext}`}
        variant={principal ? 'primary' : 'outline'}
        icon={Download}
        size="sm"
      >
        Descargar {formato.etiqueta}
        <span className="sr-only"> · {documento.titulo}</span>
      </Button>
    );
  }
  return (
    <span
      aria-busy={estado === 'verificando' || undefined}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-surface-strong px-3.5 text-xs font-semibold text-ink-muted"
    >
      <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
      {formato.etiqueta}: {estado === 'verificando' ? 'comprobando…' : 'disponible pronto'}
    </span>
  );
}

function TarjetaDocumento({ documento }) {
  const { titulo, descripcion, base, meta } = documento;
  const Icono = documento.icono;
  const [mostrarPreview, setMostrarPreview] = useState(true);
  const esEscritorio = useEsEscritorio();
  const urlPdf = `/documentos/${base}.pdf`;
  const estadoPdf = useArchivoDisponible(urlPdf, FORMATOS[0].tipos);
  const estadoDocx = useArchivoDisponible(`/documentos/${base}.docx`, FORMATOS[1].tipos);
  const estados = [estadoPdf, estadoDocx];
  const nadaDisponible = estados.every((e) => e === 'pendiente');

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
            {meta && estadoPdf === 'disponible' && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-subtle">
                <FileText aria-hidden="true" className="size-3.5" />
                PDF · {meta}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:max-w-sm md:justify-end">
            {nadaDisponible ? (
              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-surface-strong px-3.5 text-sm font-semibold text-ink-muted">
                <Clock aria-hidden="true" strokeWidth={1.75} className="size-4" />
                Disponible pronto
              </span>
            ) : (
              FORMATOS.map((formato, i) => (
                <Descarga
                  key={formato.ext}
                  documento={documento}
                  formato={formato}
                  estado={estados[i]}
                  principal={i === 0}
                />
              ))
            )}

            {estadoPdf === 'disponible' && (
              <>
                <a
                  href={urlPdf}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden min-h-10 items-center gap-1.5 rounded-control border border-line bg-white px-3.5 py-2 text-xs font-semibold text-unimet-blue transition-colors hover:border-unimet-blue hover:bg-unimet-blue-50 md:inline-flex"
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                  Abrir en pestaña
                </a>

                <button
                  type="button"
                  onClick={() => setMostrarPreview((prev) => !prev)}
                  aria-expanded={mostrarPreview}
                  className="hidden min-h-10 items-center gap-1.5 rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-unimet-blue hover:text-unimet-blue md:inline-flex"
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
              </>
            )}
          </div>
        </div>

        {esEscritorio && estadoPdf === 'disponible' && mostrarPreview && (
          <div className="overflow-hidden rounded-control border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line bg-surface-strong/70 px-3.5 py-2 text-xs text-ink-muted">
              <span className="font-medium text-ink">Vista previa del documento</span>
              <span className="hidden sm:inline">
                Usa los controles internos para zoom o imprimir
              </span>
            </div>
            <iframe
              src={`${urlPdf}#view=FitH`}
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
          description="Utiliza nuestras plantillas referenciales como base para formalizar tus acuerdos de alojamiento. Descárgalas en PDF o en Word para editarlas; en computadora también puedes revisar los PDF aquí mismo."
        />
      </header>

      <ul className="entrada grid max-w-5xl gap-6">
        {DOCUMENTOS.map((doc) => (
          <TarjetaDocumento key={doc.id} documento={doc} />
        ))}
      </ul>

      <Card className="entrada flex max-w-5xl flex-wrap items-center justify-between gap-4 border border-line bg-surface p-6">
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
          Escribir a RESIMET
          <ArrowRight aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </Link>
      </Card>

      {/* Nota legal: texto PENDIENTE DDBE en src/data/contenidoDDBE.js */}
      <p className="max-w-5xl border-t border-line pt-5 text-sm text-ink-subtle">
        {NOTA_LEGAL_DOCUMENTOS.texto}
      </p>
    </div>
  );
}
