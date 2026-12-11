import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Heart, Home, MessageCircle, Send } from 'lucide-react';
import Button from '../ui/Button';
import { useAuth } from '../../context/useAuth';
import { CORREO_RESIDENCIAS } from '../../data/ddbe';
import { notificarEventoCorreo } from '../../lib/correos';
import { supabase } from '../../lib/supabase';

/*
 * Acciones de la ficha de residencia:
 * - "Solicitar residencia": envía una solicitud formal vinculada a la unidad y al perfil del estudiante.
 * - "Hacer una consulta": permite enviar una pregunta puntual a RESIMET sobre la unidad.
 * - "Guardar en favoritos": guarda/quita la unidad en `unidad_favorita`.
 *
 * Todas las comunicaciones llegan a RESIMET (residenciasestudiantiles@unimet.edu.ve), nunca al proveedor.
 */

const SIN_PERFIL = '23503';

const CAMPO =
  'block w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-[0.9375rem] text-ink ' +
  'focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

function Aviso({ tipo = 'info', children }) {
  const estilos =
    tipo === 'ok'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : 'border-unimet-blue-100 bg-unimet-blue-50 text-ink';
  return (
    <div role="status" className={`rounded-control border p-3 text-sm ${estilos}`}>
      {children}
    </div>
  );
}

function AvisoPerfil() {
  return (
    <Aviso>
      Antes de solicitar una residencia, consultar o guardar favoritos, completa tu perfil en{' '}
      <Link to="/cuenta" className="font-semibold text-unimet-blue underline">
        Mi cuenta
      </Link>
      .
    </Aviso>
  );
}

export default function AccionesResidencia({ unidad }) {
  const { user, loading } = useAuth();
  const idCampo = useId();

  const [favorita, setFavorita] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null); // 'perfil' | 'error' | 'solicitud_enviada' | 'consulta_enviada'
  const [ticketGenerado, setTicketGenerado] = useState('');
  const [modoFormulario, setModoFormulario] = useState(null); // null | 'solicitar' | 'consultar'
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (!user || !supabase) return undefined;
    let activo = true;
    supabase
      .from('unidad_favorita')
      .select('unidad_id')
      .eq('estudiante_id', user.id)
      .eq('unidad_id', unidad.id)
      .maybeSingle()
      .then(({ data }) => activo && setFavorita(Boolean(data)));
    return () => {
      activo = false;
    };
  }, [user, unidad.id]);

  const manejarError = (error) => setAviso(error.code === SIN_PERFIL ? 'perfil' : 'error');

  if (loading) {
    return (
      <div className="grid gap-3">
        <Button fullWidth disabled icon={Home}>
          Solicitar residencia
        </Button>
        <Button fullWidth disabled variant="outline" icon={MessageCircle}>
          Hacer una consulta
        </Button>
        <Button fullWidth disabled variant="outline" icon={Heart}>
          Guardar en favoritos
        </Button>
      </div>
    );
  }

  if (!user) {
    const destinoAcceso = `/acceso?next=${encodeURIComponent(`/catalogo/${unidad.id}`)}`;
    return (
      <div className="grid gap-3">
        <Button to={destinoAcceso} fullWidth icon={Home}>
          Solicitar residencia
        </Button>
        <Button to={destinoAcceso} fullWidth variant="outline" icon={MessageCircle}>
          Hacer una consulta
        </Button>
        <Button to={destinoAcceso} fullWidth variant="outline" icon={Heart}>
          Guardar en favoritos
        </Button>
        <p className="text-center text-sm text-ink-subtle">
          Inicia sesión para solicitar esta residencia, consultar a RESIMET o guardarla en
          favoritos.
        </p>
      </div>
    );
  }

  async function alternarFavorita() {
    setOcupado(true);
    setAviso(null);
    const tabla = supabase.from('unidad_favorita');
    const { error } = favorita
      ? await tabla.delete().eq('estudiante_id', user.id).eq('unidad_id', unidad.id)
      : await tabla.insert({ estudiante_id: user.id, unidad_id: unidad.id });
    setOcupado(false);
    if (error) manejarError(error);
    else setFavorita(!favorita);
  }

  async function enviarFormulario(event) {
    event.preventDefault();
    const esSolicitud = modoFormulario === 'solicitar';
    const textoLimpio = mensaje.trim();
    if (!esSolicitud && !textoLimpio) return;

    setOcupado(true);
    setAviso(null);

    const asunto = esSolicitud
      ? `Solicitud de residencia ${unidad.codigo}`
      : `Consulta sobre ${unidad.codigo}`;

    const cuerpo =
      textoLimpio ||
      `Solicito enlace y orientación de RESIMET para optar por la residencia ${unidad.codigo} (${unidad.titulo}).`;

    const { data, error } = await supabase
      .from('consulta')
      .insert({
        estudiante_id: user.id,
        unidad_id: unidad.id,
        asunto,
        mensaje: cuerpo,
      })
      .select('id, ticket_codigo')
      .single();

    setOcupado(false);
    if (error) return manejarError(error);
    if (data?.id) {
      notificarEventoCorreo('solicitud_recibida', { consulta_id: data.id });
    }
    setTicketGenerado(data?.ticket_codigo || '');
    setAviso(esSolicitud ? 'solicitud_enviada' : 'consulta_enviada');
    setModoFormulario(null);
    setMensaje('');
  }

  const esSolicitud = modoFormulario === 'solicitar';

  return (
    <div className="grid gap-3">
      {modoFormulario ? (
        <form onSubmit={enviarFormulario} className="grid gap-3 rounded-control bg-surface p-3.5">
          <label htmlFor={idCampo} className="text-sm font-semibold text-unimet-blue">
            {esSolicitud
              ? `Solicitar residencia ${unidad.codigo}`
              : `Tu consulta sobre ${unidad.codigo}`}
          </label>
          <p className="text-xs text-ink-muted">
            {esSolicitud
              ? 'RESIMET recibirá tu solicitud junto con los datos de tu perfil y te enviará el enlace con el proveedor por correo.'
              : `Tu mensaje llegará al equipo de RESIMET (${CORREO_RESIDENCIAS}).`}
          </p>
          <textarea
            id={idCampo}
            required={!esSolicitud}
            rows={4}
            maxLength={2000}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder={
              esSolicitud
                ? 'Opcional: indica tu fecha estimada de mudanza o cualquier duda adicional.'
                : 'Por ejemplo: ¿sigue disponible para el próximo trimestre? ¿Incluye los servicios?'
            }
            className={CAMPO}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setModoFormulario(null);
                setMensaje('');
              }}
              disabled={ocupado}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              icon={Send}
              disabled={ocupado || (!esSolicitud && !mensaje.trim())}
            >
              {esSolicitud ? 'Enviar solicitud' : 'Enviar'}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Button
            fullWidth
            icon={Home}
            onClick={() => {
              setAviso(null);
              setMensaje('');
              setModoFormulario('solicitar');
            }}
          >
            Solicitar residencia
          </Button>
          <Button
            fullWidth
            variant="secondary"
            icon={MessageCircle}
            onClick={() => {
              setAviso(null);
              setMensaje('');
              setModoFormulario('consultar');
            }}
          >
            Hacer una consulta
          </Button>
        </>
      )}

      <Button
        fullWidth
        variant="outline"
        icon={Heart}
        aria-pressed={favorita}
        disabled={ocupado}
        onClick={alternarFavorita}
        className={favorita ? '[&_svg]:fill-current' : ''}
      >
        {favorita ? 'Guardada en favoritos' : 'Guardar en favoritos'}
      </Button>

      {aviso === 'perfil' && <AvisoPerfil />}
      {aviso === 'error' && <Aviso>Algo salió mal. Inténtalo de nuevo en un momento.</Aviso>}
      {aviso === 'solicitud_enviada' && (
        <Aviso tipo="ok">
          <span className="flex items-start gap-2">
            <CircleCheck aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            <span>
              Solicitud registrada
              {ticketGenerado ? (
                <>
                  {' '}
                  con el ticket <strong className="font-mono">{ticketGenerado}</strong>
                </>
              ) : null}
              . El equipo de RESIMET ({CORREO_RESIDENCIAS}) revisará tu perfil y se pondrá en
              contacto contigo por correo.
            </span>
          </span>
        </Aviso>
      )}
      {aviso === 'consulta_enviada' && (
        <Aviso tipo="ok">
          <span className="flex items-start gap-2">
            <CircleCheck aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            <span>
              Consulta enviada a RESIMET
              {ticketGenerado ? (
                <>
                  {' '}
                  (<strong className="font-mono">{ticketGenerado}</strong>)
                </>
              ) : null}
              . Puedes ver su estado en tu área personal.
            </span>
          </span>
        </Aviso>
      )}
    </div>
  );
}
