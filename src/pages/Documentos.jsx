import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Download, FileText } from 'lucide-react';
import Button from '../components/ui/Button';

/*
 * Documentos descargables. Los PDF viven en public/documentos/ y se sirven tal cual.
 *
 * Para publicar uno: copia el PDF en public/documentos/ y pon su nombre en `archivo`.
 * Mientras `archivo` sea null, la tarjeta muestra "Disponible pronto" en lugar de un
 * enlace roto (Vite y Vercel devolverían la página de inicio en vez de un 404).
 */
const DOCUMENTOS = [
  {
    titulo: 'Modelo de contrato de arrendamiento referencial',
    descripcion:
      'Una base para redactar el contrato de alquiler con el proveedor. Revísalo y adáptalo a tu caso antes de firmar.',
    archivo: null, // p. ej. 'modelo-contrato-arrendamiento.pdf'
    formato: 'PDF',
  },
];

function TarjetaDocumento({ titulo, descripcion, archivo, formato }) {
  return (
    <li className="flex flex-col gap-5 rounded-card border border-line bg-white p-6 sm:flex-row sm:items-center sm:gap-8 sm:p-7">
      <div className="min-w-0 flex-1">
        <h2 className="flex items-start gap-3 text-h3 text-ink">
          <FileText
            aria-hidden="true"
            strokeWidth={1.5}
            className="mt-0.5 size-6 shrink-0 text-unimet-blue"
          />
          {titulo}
        </h2>
        <p className="mt-2 max-w-prose text-ink-muted">{descripcion}</p>
        <p className="mt-2 text-sm font-semibold text-ink-subtle">{formato}</p>
      </div>

      {archivo ? (
        <Button
          href={`/documentos/${archivo}`}
          download
          variant="secondary"
          icon={Download}
          className="shrink-0"
        >
          Descargar
          <span className="sr-only"> {titulo}</span>
        </Button>
      ) : (
        <div className="shrink-0 sm:text-right">
          <p className="inline-flex items-center gap-2 text-[0.9375rem] font-medium text-ink-muted">
            <Clock aria-hidden="true" strokeWidth={1.75} className="size-4" />
            Disponible pronto
          </p>
          <Link
            to="/contacto"
            className="mt-1 flex min-h-11 items-center gap-1.5 font-semibold text-unimet-blue hover:underline sm:justify-end"
          >
            Mientras tanto, pídelo a la DDBE
            <ArrowRight aria-hidden="true" strokeWidth={1.75} className="size-4" />
          </Link>
        </div>
      )}
    </li>
  );
}

export default function Documentos() {
  return (
    <div>
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">Descarga y personaliza tus documentos</h1>
        <p className="mt-heading text-lead text-ink-muted">
          ¡Todo listo para empezar! Utiliza nuestras plantillas como base para tus acuerdos.
        </p>
      </header>

      <ul className="mt-content grid max-w-4xl gap-4">
        {DOCUMENTOS.map((d) => (
          <TarjetaDocumento key={d.titulo} {...d} />
        ))}
      </ul>
    </div>
  );
}
