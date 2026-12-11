import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  Flag,
  Heart,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  Shield,
  UserPen,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { supabase } from '../lib/supabase';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import FormularioPerfilEstudiante from '../components/cuenta/FormularioPerfilEstudiante';
import TabFavoritos from '../components/cuenta/TabFavoritos';
import TabConsultas from '../components/cuenta/TabConsultas';
import TabSolicitudes from '../components/cuenta/TabSolicitudes';
import TabReportes from '../components/cuenta/TabReportes';

const TABS_VALIDAS = ['favoritos', 'consultas', 'solicitudes', 'reportes'];
const REDIRECT_STORAGE_KEY = 'resimet_post_auth_redirect';

function consumirRutaRetorno() {
  try {
    const raw = sessionStorage.getItem(REDIRECT_STORAGE_KEY);
    if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
    sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
    return raw;
  } catch {
    return null;
  }
}

export default function Cuenta() {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();

  // ?tab=reportes (u otra pestaña) abre esa pestaña; lo usan los enlaces de /recomendaciones.
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(() =>
    TABS_VALIDAS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'favoritos'
  );
  const [editandoPerfil, setEditandoPerfil] = useState(false);

  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');

  const [perfil, setPerfil] = useState(null);
  const [programaIds, setProgramaIds] = useState([]);
  const [programasCatalogo, setProgramasCatalogo] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [unidadesCatalogo, setUnidadesCatalogo] = useState([]);

  const [favoritos, setFavoritos] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [reportes, setReportes] = useState([]);

  const cargarTodo = useCallback(async () => {
    if (!supabase || !user) return;
    setCargandoDatos(true);
    setErrorCarga('');

    const [
      perfilRes,
      estProgRes,
      programasRes,
      zonasRes,
      unidadesRes,
      favsRes,
      consRes,
      solsRes,
      repsRes,
    ] = await Promise.all([
      supabase.from('estudiante').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('estudiante_programa').select('programa_id').eq('estudiante_id', user.id),
      supabase.from('programa').select('id, nombre, nivel').order('nombre'),
      supabase.from('zona').select('id, nombre').order('nombre'),
      supabase.from('unidad').select('id, codigo, titulo').order('codigo'),
      supabase
        .from('unidad_favorita')
        .select(
          'creado_en, unidad_id, unidad ( id, codigo, titulo, tipo_unidad, precio_mensual, sexo_aceptado, bano_privado, inmueble ( zona ( nombre ) ), imagen ( ruta, es_portada, orden ) )'
        )
        .eq('estudiante_id', user.id)
        .order('creado_en', { ascending: false }),
      supabase
        .from('consulta')
        .select(
          'id, ticket_codigo, asunto, mensaje, estado, estado_gestion, creado_en, unidad ( id, codigo, titulo )'
        )
        .eq('estudiante_id', user.id)
        .order('creado_en', { ascending: false }),
      supabase
        .from('solicitud_busqueda')
        .select(
          'id, presupuesto_max, comentarios, estado, creado_en, zona!zona_id ( id, nombre ), solicitud_zona_preferida ( prioridad, zona ( id, nombre ) ), solicitud_tipo_alojamiento ( tipo_unidad )'
        )
        .eq('estudiante_id', user.id)
        .order('creado_en', { ascending: false }),
      supabase
        .from('reporte')
        .select('id, tipo, descripcion, estado, creado_en, unidad ( id, codigo, titulo )')
        .eq('estudiante_id', user.id)
        .order('creado_en', { ascending: false }),
    ]);

    const primerError = perfilRes.error || programasRes.error || zonasRes.error;
    if (primerError) {
      setErrorCarga(`No pudimos cargar tu cuenta: ${primerError.message}`);
    } else {
      setPerfil(perfilRes.data || null);
      setProgramaIds((estProgRes.data || []).map((r) => r.programa_id));
      setProgramasCatalogo(programasRes.data || []);
      setZonas(zonasRes.data || []);
      setUnidadesCatalogo(unidadesRes.data || []);
      setFavoritos(favsRes.data || []);
      setConsultas(consRes.data || []);
      setSolicitudes(solsRes.data || []);
      setReportes(repsRes.data || []);
    }

    setCargandoDatos(false);
  }, [user]);

  useEffect(() => {
    if (!loading && user) {
      cargarTodo();
    }
  }, [loading, user, cargarTodo]);

  // Si el usuario venía de una ficha (/catalogo/:id) y ya tiene perfil completo, volver allá.
  useEffect(() => {
    if (loading || cargandoDatos || !user || !perfil) return;
    const destino = consumirRutaRetorno();
    if (destino) {
      navigate(destino, { replace: true });
    }
  }, [loading, cargandoDatos, user, perfil, navigate]);

  if (loading) {
    return (
      <Card className="border border-line p-8">
        <p className="text-sm text-ink-muted">Cargando tu cuenta…</p>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="entrada mx-auto max-w-xl border border-line p-8">
        <h1 className="text-h1 text-unimet-blue">Mi cuenta</h1>
        <p className="mt-3 text-ink-muted">
          Inicia sesión con Google o mediante enlace por correo para guardar residencias favoritas,
          enviar consultas, registrar solicitudes de búsqueda y reportar irregularidades.
        </p>
        <div className="mt-6">
          <Button to="/acceso" variant="secondary" icon={LogIn}>
            Iniciar sesión
          </Button>
        </div>
      </Card>
    );
  }

  const TABS = [
    { id: 'favoritos', label: 'Favoritos', count: favoritos.length, icon: Heart },
    { id: 'consultas', label: 'Mis consultas', count: consultas.length, icon: MessageCircle },
    { id: 'solicitudes', label: 'Solicitudes', count: solicitudes.length, icon: Search },
    { id: 'reportes', label: 'Reportar', count: reportes.length, icon: Flag },
  ];

  return (
    <div className="space-y-8">
      {/* Cabecera de cuenta */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-unimet-blue-50 px-3 py-1 text-xs font-semibold text-unimet-blue">
              <BadgeCheck aria-hidden="true" className="size-3.5" />
              {perfil
                ? perfil.verificado
                  ? 'Cuenta verificada'
                  : 'Pendiente de verificación RESIMET'
                : 'Sesión iniciada'}
            </span>
            {perfil && (
              <span className="rounded-full bg-surface-strong px-2.5 py-1 text-xs font-medium text-ink-muted">
                {perfil.rol === 'actual'
                  ? `Estudiante · Carnet ${perfil.carnet}`
                  : `Aspirante${perfil.via_ingreso ? ` · ${perfil.via_ingreso}` : ''}`}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-h1 text-unimet-blue">
            {perfil ? `Hola, ${perfil.nombres}` : 'Mi cuenta'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {perfil && !editandoPerfil && (
            <Button variant="outline" icon={UserPen} onClick={() => setEditandoPerfil(true)}>
              Editar perfil
            </Button>
          )}
          {isAdmin && (
            <Button to="/admin" variant="secondary" icon={Shield}>
              Panel DDBE
            </Button>
          )}
          <Button variant="outline" icon={LogOut} onClick={signOut}>
            Cerrar sesión
          </Button>
        </div>
      </header>

      {errorCarga && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {errorCarga}
        </div>
      )}

      {cargandoDatos && !perfil ? (
        <Card className="border border-line p-8 text-center text-sm text-ink-muted">
          Cargando tu información…
        </Card>
      ) : !perfil || editandoPerfil ? (
        <FormularioPerfilEstudiante
          user={user}
          perfilInicial={perfil}
          programasIniciales={programaIds}
          programasCatalogo={programasCatalogo}
          onGuardado={() => {
            setEditandoPerfil(false);
            const destino = consumirRutaRetorno();
            if (destino) {
              navigate(destino, { replace: true });
              return;
            }
            cargarTodo();
          }}
          onCancelar={perfil ? () => setEditandoPerfil(false) : undefined}
        />
      ) : (
        <>
          {/* Navegación por pestañas del área personal */}
          <nav
            aria-label="Secciones de Mi cuenta"
            className="flex flex-wrap gap-2 rounded-card border border-line bg-white p-1.5 shadow-soft"
          >
            {TABS.map((item) => {
              const Icon = item.icon;
              const activa = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={activa ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
                    activa
                      ? 'bg-unimet-blue text-white'
                      : 'text-ink hover:bg-surface hover:text-unimet-blue'
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      activa ? 'bg-white/20 text-white' : 'bg-surface-strong text-ink-muted'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>

          {tab === 'favoritos' && (
            <TabFavoritos favoritos={favoritos} userId={user.id} onRefrescar={cargarTodo} />
          )}
          {tab === 'consultas' && <TabConsultas consultas={consultas} />}
          {tab === 'solicitudes' && (
            <TabSolicitudes
              solicitudes={solicitudes}
              zonas={zonas}
              userId={user.id}
              onRefrescar={cargarTodo}
            />
          )}
          {tab === 'reportes' && (
            <TabReportes
              reportes={reportes}
              unidadesCatalogo={unidadesCatalogo}
              userId={user.id}
              onRefrescar={cargarTodo}
            />
          )}
        </>
      )}
    </div>
  );
}
