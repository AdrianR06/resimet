import { useEffect, useRef, useState } from 'react';
import { ChevronDown, CircleCheck, Mail, Send } from 'lucide-react';
import MapaUnimet from '../components/MapaUnimet';
import Button from '../components/ui/Button';
import { AUTORIDADES_DDBE, CORREO_RESIDENCIAS, DDBE_NOMBRE } from '../data/ddbe';
import { notificarEventoCorreo } from '../lib/correos';
import { desplazarA } from '../lib/desplazar';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

/*
 * Contacto general (sin cuenta).
 * El formulario guarda en `mensaje_contacto`: RLS permite insertar a cualquiera con
 * estado 'nuevo' (valor por defecto) y solo la DDBE puede leerlos.
 * Los límites de largo son los de las columnas de la tabla.
 */

// Valores del enum `tipo_remitente`.
const REMITENTES = [
  { valor: 'estudiante', etiqueta: 'Estudiante de la Unimet' },
  { valor: 'aspirante', etiqueta: 'Aspirante a la Unimet' },
  { valor: 'proveedor', etiqueta: 'Proveedor de alojamiento' },
  { valor: 'otro', etiqueta: 'Familiar u otro' },
];

const VACIO = { nombre: '', correo: '', tipo_remitente: '', asunto: '', mensaje: '' };

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'placeholder:text-ink-subtle transition-colors hover:border-ink-subtle/60 ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function Etiqueta({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-ink">
      {children}
    </label>
  );
}

function FormularioContacto() {
  const [datos, setDatos] = useState(VACIO);
  const [estado, setEstado] = useState('editando'); // editando | enviando | enviado | error

  // Tras enviar, la confirmación queda arriba de la vista (el bloque es más bajo que el formulario).
  const anclaExito = useRef(null);
  useEffect(() => {
    if (estado === 'enviado') desplazarA(anclaExito.current);
  }, [estado]);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  async function enviar(event) {
    event.preventDefault();
    // Trampa para robots: una persona nunca llena este campo oculto.
    if (new FormData(event.currentTarget).get('sitio_web')) {
      setEstado('enviado');
      return;
    }
    setEstado('enviando');
    const { data, error } = await supabase.rpc('registrar_mensaje_contacto', {
      p_nombre: datos.nombre.trim(),
      p_correo: datos.correo.trim().toLowerCase(),
      p_tipo_remitente: datos.tipo_remitente,
      p_asunto: datos.asunto.trim(),
      p_mensaje: datos.mensaje.trim(),
    });
    if (error) {
      setEstado('error');
      return;
    }
    if (data?.id) {
      notificarEventoCorreo('contacto_recibido', { mensaje_id: data.id });
    }
    setDatos(VACIO);
    setEstado('enviado');
  }

  if (estado === 'enviado') {
    return (
      <div
        ref={anclaExito}
        role="status"
        className="scroll-mt-24 rounded-card bg-unimet-blue-50 p-6 sm:p-8"
      >
        <CircleCheck aria-hidden="true" strokeWidth={1.5} className="size-9 text-unimet-blue" />
        <h2 className="mt-4 text-h3 text-ink">Mensaje enviado</h2>
        <p className="mt-2 text-ink-muted">
          Gracias por escribirnos. El equipo de RESIMET revisará tu mensaje y te responderá al
          correo que indicaste.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setEstado('editando')}>
          Escribir otro mensaje
        </Button>
      </div>
    );
  }

  const enviando = estado === 'enviando';

  return (
    <form onSubmit={enviar} className="relative grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Etiqueta htmlFor="contacto-nombre">Nombre y apellido</Etiqueta>
          <input
            id="contacto-nombre"
            name="nombre"
            required
            maxLength={120}
            autoComplete="name"
            value={datos.nombre}
            onChange={cambiar('nombre')}
            className={CAMPO}
          />
        </div>
        <div>
          <Etiqueta htmlFor="contacto-correo">Correo electrónico</Etiqueta>
          <input
            id="contacto-correo"
            name="correo"
            type="email"
            required
            maxLength={120}
            autoComplete="email"
            inputMode="email"
            value={datos.correo}
            onChange={cambiar('correo')}
            className={CAMPO}
          />
        </div>
      </div>

      <div>
        <Etiqueta htmlFor="contacto-tipo">Escribes como</Etiqueta>
        <div className="relative">
          <select
            id="contacto-tipo"
            name="tipo_remitente"
            required
            value={datos.tipo_remitente}
            onChange={cambiar('tipo_remitente')}
            className={`${CAMPO} cursor-pointer appearance-none pr-9`}
          >
            <option value="" disabled>
              Elige una opción
            </option>
            {REMITENTES.map((r) => (
              <option key={r.valor} value={r.valor}>
                {r.etiqueta}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-subtle"
          />
        </div>
      </div>

      <div>
        <Etiqueta htmlFor="contacto-asunto">Asunto</Etiqueta>
        <input
          id="contacto-asunto"
          name="asunto"
          required
          maxLength={150}
          value={datos.asunto}
          onChange={cambiar('asunto')}
          className={CAMPO}
        />
      </div>

      <div>
        <Etiqueta htmlFor="contacto-mensaje">Mensaje</Etiqueta>
        <textarea
          id="contacto-mensaje"
          name="mensaje"
          required
          rows={6}
          maxLength={3000}
          value={datos.mensaje}
          onChange={cambiar('mensaje')}
          className={`${CAMPO} resize-y`}
        />
      </div>

      {/* Campo trampa: invisible para personas y lectores de pantalla. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="contacto-sitio">No llenes este campo</label>
        <input id="contacto-sitio" name="sitio_web" tabIndex={-1} autoComplete="off" />
      </div>

      {estado === 'error' && (
        <p
          role="alert"
          className="rounded-control border border-unimet-orange/40 bg-unimet-orange-50 p-3 text-sm text-ink"
        >
          No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo; lo que escribiste
          sigue aquí.
        </p>
      )}

      {!isSupabaseConfigured && (
        <p className="text-sm text-ink-subtle">
          El formulario estará disponible cuando la plataforma termine de conectarse.
        </p>
      )}

      <div>
        <Button
          type="submit"
          size="lg"
          icon={Send}
          disabled={enviando || !isSupabaseConfigured}
          className="w-full sm:w-auto"
        >
          {enviando ? 'Enviando…' : 'Enviar mensaje'}
        </Button>
      </div>
    </form>
  );
}

export default function Contacto() {
  return (
    <div>
      <header className="max-w-prose">
        <h1 className="text-h1 text-unimet-blue">Contacto</h1>
        <p className="mt-heading text-lead text-ink-muted">
          ¿Tienes dudas sobre RESIMET o quieres ofrecer un alojamiento? Escríbenos y el equipo de
          RESIMET revisará tu mensaje.
        </p>
      </header>

      <div className="mt-content grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <section aria-label="Formulario de contacto">
          <FormularioContacto />
        </section>

        <aside aria-labelledby="ddbe-contacto-titulo" className="grid content-start gap-8">
          {CORREO_RESIDENCIAS && (
            <div className="rounded-card bg-surface p-5">
              <p className="text-sm font-semibold text-ink">¿Prefieres escribir por correo?</p>
              <a
                href={`mailto:${CORREO_RESIDENCIAS}`}
                className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold break-all text-unimet-blue hover:underline"
              >
                <Mail aria-hidden="true" strokeWidth={1.75} className="size-4.5 shrink-0" />
                {CORREO_RESIDENCIAS}
              </a>
            </div>
          )}
          <div>
            <h2 id="ddbe-contacto-titulo" className="text-h3 text-ink">
              {DDBE_NOMBRE} (DDBE)
            </h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {AUTORIDADES_DDBE.map(({ cargo, nombre }) => (
                <div key={cargo} className="py-3.5">
                  <dt className="text-sm text-ink-subtle">{cargo}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{nombre}</dd>
                </div>
              ))}
            </dl>
          </div>
          <MapaUnimet />
        </aside>
      </div>
    </div>
  );
}
