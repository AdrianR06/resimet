import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, Heart, MessageCircle, Send } from 'lucide-react';
import Button from '../ui/Button';
import { useAuth } from '../../context/useAuth';
import { supabase } from '../../lib/supabase';

/*
 * Botones "Consultar" y "Guardar en favoritos" de la ficha.
 *
 * - Sin sesión: ambos llevan a /acceso.
 * - Con sesión: favoritos se guardan en `unidad_favorita` y las consultas en `consulta`
 *   (RLS: cada estudiante solo escribe lo suyo).
 * - Ambas tablas exigen una fila en `estudiante`. Si todavía no existe el perfil
 *   (error 23503 de clave foránea), se pide completarlo en "Mi cuenta".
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
      Antes de consultar o guardar favoritos, completa tu perfil de estudiante en{' '}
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
  const [aviso, setAviso] = useState(null); // 'perfil' | 'error' | 'enviada'
  const [abierta, setAbierta] = useState(false);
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
        <Button fullWidth disabled icon={MessageCircle}>
          Consultar
        </Button>
        <Button fullWidth disabled variant="outline" icon={Heart}>
          Guardar en favoritos
        </Button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="grid gap-3">
        <Button to="/acceso" fullWidth icon={MessageCircle}>
          Consultar
        </Button>
        <Button to="/acceso" fullWidth variant="outline" icon={Heart}>
          Guardar en favoritos
        </Button>
        <p className="text-center text-sm text-ink-subtle">
          Inicia sesión para consultar o guardar esta residencia.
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

  async function enviarConsulta(event) {
    event.preventDefault();
    setOcupado(true);
    setAviso(null);
    const { error } = await supabase.from('consulta').insert({
      estudiante_id: user.id,
      unidad_id: unidad.id,
      asunto: `Consulta sobre ${unidad.codigo}`,
      mensaje: mensaje.trim(),
    });
    setOcupado(false);
    if (error) return manejarError(error);
    setAviso('enviada');
    setAbierta(false);
    setMensaje('');
  }

  return (
    <div className="grid gap-3">
      {abierta ? (
        <form onSubmit={enviarConsulta} className="grid gap-3">
          <label htmlFor={idCampo} className="text-sm font-semibold text-ink">
            Tu consulta sobre {unidad.codigo}
          </label>
          <textarea
            id={idCampo}
            required
            rows={4}
            maxLength={2000}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Por ejemplo: ¿sigue disponible para enero? ¿Incluye los servicios?"
            className={CAMPO}
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => setAbierta(false)} disabled={ocupado}>
              Cancelar
            </Button>
            <Button type="submit" icon={Send} disabled={ocupado || !mensaje.trim()}>
              Enviar
            </Button>
          </div>
        </form>
      ) : (
        <Button fullWidth icon={MessageCircle} onClick={() => setAbierta(true)}>
          Consultar
        </Button>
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
      {aviso === 'enviada' && (
        <Aviso tipo="ok">
          <span className="flex items-start gap-2">
            <CircleCheck aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            Consulta enviada. El equipo de RESIMET la revisará y te responderá.
          </span>
        </Aviso>
      )}
    </div>
  );
}
