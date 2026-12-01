import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { supabase } from '../lib/supabase';
import TabPostulaciones from '../components/admin/TabPostulaciones';
import TabUnidades from '../components/admin/TabUnidades';
import TabBandejas from '../components/admin/TabBandejas';

const SELECT_UNIDADES_ADMIN = `
  id, codigo, titulo, descripcion, tipo_unidad, capacidad, bano_privado,
  sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
  duracion_contrato_meses, disponible_desde, estado, creado_en, actualizado_en,
  imagen ( orden, ruta, es_portada ),
  unidad_comodidad ( comodidad ( id, nombre ) ),
  revision ( id, fecha, decision, motivo ),
  baja ( id, fecha, motivo, alquilada_a_unimet, comentario ),
  inmueble (
    id, tipo_inmueble, direccion, punto_referencia, responsable_reside,
    rol_responsable, politicas_convivencia, problemas_servicios,
    zona ( id, nombre, municipio ),
    inmueble_servicio ( servicio ( id, nombre ) ),
    inmueble_forma_pago ( forma_pago ( id, nombre ) ),
    proveedor (
      id, tipo_proveedor, tipo_documento, documento, correo, telefono_movil, telefono_local,
      persona_natural ( nombres, apellidos, nacionalidad, foto_path, foto_consentimiento ),
      organizacion ( razon_social, persona_contacto )
    )
  )
`;

export default function Admin() {
  const { user, isAdmin, loading } = useAuth();
  const [tab, setTab] = useState('postulaciones');
  const [unidades, setUnidades] = useState([]);
  const [mensajes, setMensajes] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');

  const cargarPanel = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setCargandoDatos(true);
    setErrorCarga('');

    const [unidadesRes, mensajesRes, consultasRes] = await Promise.all([
      supabase
        .from('unidad')
        .select(SELECT_UNIDADES_ADMIN)
        .order('creado_en', { ascending: false }),
      supabase.from('mensaje_contacto').select('*').order('creado_en', { ascending: false }),
      supabase
        .from('consulta')
        .select(
          'id, asunto, mensaje, estado, creado_en, estudiante ( nombres, apellidos, carnet ), unidad ( codigo, titulo )'
        )
        .order('creado_en', { ascending: false }),
    ]);

    const err = unidadesRes.error || mensajesRes.error || consultasRes.error;
    if (err) {
      setErrorCarga(`Error al cargar el panel de administración: ${err.message}`);
    } else {
      setUnidades(unidadesRes.data || []);
      setMensajes(mensajesRes.data || []);
      setConsultas(consultasRes.data || []);
    }

    setCargandoDatos(false);
  }, [isAdmin]);

  useEffect(() => {
    if (!loading && isAdmin) {
      cargarPanel();
    }
  }, [loading, isAdmin, cargarPanel]);

  if (loading) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="text-sm text-slate-600">Verificando permisos de administración…</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-unimet-orange/10 px-3 py-1 text-xs font-semibold text-unimet-orange-dark">
          Área protegida · DDBE
        </span>
        <h1 className="mt-3 text-2xl font-bold text-unimet-blue">Panel de administración</h1>
        <p className="mt-2 text-sm text-slate-600">
          Inicia sesión con tu cuenta institucional autorizada para revisar postulaciones y
          gestionar el catálogo de RESIMET.
        </p>
        <div className="mt-6">
          <Link
            to="/acceso"
            className="inline-flex rounded-lg bg-unimet-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-unimet-blue-dark"
          >
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
          Acceso restringido
        </span>
        <h1 className="mt-3 text-2xl font-bold text-unimet-blue">
          Solo personal autorizado de la DDBE
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tu cuenta (<strong>{user.email}</strong>) no figura en la tabla de administradores. Si
          eres estudiante o aspirante, puedes continuar en tu área personal.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/cuenta"
            className="rounded-lg bg-unimet-orange px-4 py-2 text-sm font-semibold text-white hover:bg-unimet-orange-dark"
          >
            Ir a Mi cuenta
          </Link>
          <Link
            to="/catalogo"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Ver catálogo
          </Link>
        </div>
      </section>
    );
  }

  const totalPendientes = unidades.filter((u) => u.estado === 'pendiente').length;
  const totalAprobadas = unidades.filter((u) => u.estado === 'aprobada').length;
  const totalBandejaNueva =
    mensajes.filter((m) => m.estado === 'nuevo').length +
    consultas.filter((c) => c.estado === 'nuevo').length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-unimet-blue/10 px-3 py-1 text-xs font-semibold text-unimet-blue">
            Panel DDBE · {user.email}
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-unimet-blue">
            Administración RESIMET
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisión de postulaciones, gestión de unidades publicadas y bandejas de atención.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarPanel}
          disabled={cargandoDatos}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {cargandoDatos ? 'Actualizando…' : 'Actualizar datos'}
        </button>
      </header>

      {/* Indicadores rápidos (sin gráficos aún — estadísticas completas van en Post-MVP) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Postulaciones pendientes</p>
          <p className="mt-1 text-2xl font-bold text-unimet-orange-dark">{totalPendientes}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Unidades activas en catálogo</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{totalAprobadas}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Mensajes / consultas nuevas</p>
          <p className="mt-1 text-2xl font-bold text-unimet-blue">{totalBandejaNueva}</p>
        </div>
      </div>

      {/* Pestañas principales del MVP */}
      <nav aria-label="Secciones del panel de administración" className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('postulaciones')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === 'postulaciones'
              ? 'bg-unimet-orange text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-unimet-orange'
          }`}
        >
          Postulaciones pendientes ({totalPendientes})
        </button>
        <button
          type="button"
          onClick={() => setTab('unidades')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === 'unidades'
              ? 'bg-unimet-orange text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-unimet-orange'
          }`}
        >
          Unidades gestionadas ({unidades.length - totalPendientes})
        </button>
        <button
          type="button"
          onClick={() => setTab('bandejas')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            tab === 'bandejas'
              ? 'bg-unimet-orange text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-unimet-orange'
          }`}
        >
          Mensajes y consultas ({totalBandejaNueva} nuevos)
        </button>
      </nav>

      {errorCarga && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {errorCarga}
        </div>
      )}

      {cargandoDatos && unidades.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-600">Cargando panel DDBE…</p>
      ) : (
        <>
          {tab === 'postulaciones' && (
            <TabPostulaciones unidades={unidades} adminId={user.id} onRefrescar={cargarPanel} />
          )}
          {tab === 'unidades' && <TabUnidades unidades={unidades} onRefrescar={cargarPanel} />}
          {tab === 'bandejas' && (
            <TabBandejas mensajes={mensajes} consultas={consultas} onRefrescar={cargarPanel} />
          )}
        </>
      )}
    </div>
  );
}
