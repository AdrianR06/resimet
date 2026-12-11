import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Inbox,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { ESTADOS_VISIBLES_CATALOGO } from '../data/estadosUnidad';
import { supabase } from '../lib/supabase';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SectionTitle from '../components/ui/SectionTitle';
import TabPostulaciones from '../components/admin/TabPostulaciones';
import TabUnidades from '../components/admin/TabUnidades';
import TabBandejas from '../components/admin/TabBandejas';
import TabSolicitudes from '../components/admin/TabSolicitudes';
import TabCatalogos from '../components/admin/TabCatalogos';
import TabEstudiantes from '../components/admin/TabEstudiantes';
import TabAdministradores from '../components/admin/TabAdministradores';

const SELECT_UNIDADES_ADMIN = `
  id, codigo, titulo, descripcion, tipo_unidad, capacidad, cupos_disponibles, bano_privado,
  sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
  duracion_contrato_meses, disponible_desde, estado, creado_en, actualizado_en,
  fecha_aprobacion_publicacion, fecha_ultima_confirmacion, aviso_vigencia_enviado_en,
  imagen ( orden, ruta, es_portada ),
  unidad_comodidad ( comodidad ( id, nombre ) ),
  revision ( id, fecha, decision, motivo ),
  inspeccion ( id, fecha_visita, nombre_inspector, cupos_verificados, observaciones, resultado, creado_en ),
  baja ( id, fecha, motivo, alquilada_a_unimet, comentario ),
  inmueble (
    id, tipo_inmueble, direccion, punto_referencia, responsable_reside,
    rol_responsable, politicas_convivencia, problemas_servicios, otras_formas_pago,
    zona ( id, nombre, municipio ),
    inmueble_servicio ( servicio ( id, nombre ) ),
    inmueble_forma_pago ( forma_pago ( id, nombre ) ),
    proveedor (
      id, tipo_proveedor, tipo_documento, documento, correo, telefono_movil, telefono_local,
      documento_identidad_path, tyc_aceptado_en,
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
  const [reportes, setReportes] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [comodidades, setComodidades] = useState([]);
  const [formasPago, setFormasPago] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [correosPorEstudiante, setCorreosPorEstudiante] = useState({});
  const [actualizacionesPendientes, setActualizacionesPendientes] = useState([]);
  const [administradores, setAdministradores] = useState([]);
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');

  const cargarPanel = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setCargandoDatos(true);
    setErrorCarga('');

    const [
      unidadesRes,
      mensajesRes,
      consultasRes,
      reportesRes,
      solicitudesRes,
      zonasRes,
      serviciosRes,
      comodidadesRes,
      formasPagoRes,
      estudiantesRes,
      correosRes,
      actualizacionesRes,
      adminsRes,
    ] = await Promise.all([
      supabase
        .from('unidad')
        .select(SELECT_UNIDADES_ADMIN)
        .order('creado_en', { ascending: false }),
      supabase.from('mensaje_contacto').select('*').order('creado_en', { ascending: false }),
      supabase
        .from('consulta')
        .select(
          'id, ticket_codigo, estudiante_id, unidad_id, asunto, mensaje, estado, estado_gestion, notas_internas, creado_en, estudiante ( nombres, apellidos, carnet ), unidad ( id, codigo, titulo, cupos_disponibles )'
        )
        .order('creado_en', { ascending: false }),
      supabase
        .from('reporte')
        .select(
          'id, estudiante_id, tipo, descripcion, estado, creado_en, estudiante ( nombres, apellidos, carnet ), unidad ( codigo, titulo )'
        )
        .order('creado_en', { ascending: false }),
      supabase
        .from('solicitud_busqueda')
        .select(
          'id, estudiante_id, zona_id, presupuesto_max, comentarios, estado, creado_en, zona!zona_id ( id, nombre, municipio ), solicitud_zona_preferida ( prioridad, zona ( id, nombre ) ), solicitud_tipo_alojamiento ( tipo_unidad ), estudiante ( nombres, apellidos, carnet, rol, verificado )'
        )
        .order('creado_en', { ascending: false }),
      supabase
        .from('zona')
        .select('id, nombre, parroquia, municipio, estado')
        .order('nombre', { ascending: true }),
      supabase.from('servicio').select('id, nombre').order('nombre', { ascending: true }),
      supabase.from('comodidad').select('id, nombre').order('nombre', { ascending: true }),
      supabase.from('forma_pago').select('id, nombre').order('nombre', { ascending: true }),
      supabase
        .from('estudiante')
        .select(
          'id, carnet, cedula, comprobante_admision, via_ingreso, fecha_probable_ingreso, nombres, apellidos, telefono, rol, estado_procedencia, verificado, creado_en, estudiante_programa ( programa ( id, nombre, nivel ) )'
        )
        .order('verificado', { ascending: true })
        .order('creado_en', { ascending: false }),
      supabase.rpc('obtener_correos_estudiantes'),
      supabase
        .from('actualizacion_unidad')
        .select(
          'id, unidad_id, datos_propuestos, estado, creado_en, unidad ( id, codigo, titulo, precio_mensual, capacidad, bano_privado, sexo_aceptado, meses_deposito, meses_adelantados, duracion_contrato_meses, disponible_desde, descripcion, inmueble ( politicas_convivencia, problemas_servicios, otras_formas_pago ) )'
        )
        .eq('estado', 'pendiente')
        .order('creado_en', { ascending: false }),
      supabase.rpc('listar_administradores'),
    ]);

    const err =
      unidadesRes.error ||
      mensajesRes.error ||
      consultasRes.error ||
      reportesRes.error ||
      solicitudesRes.error ||
      zonasRes.error ||
      serviciosRes.error ||
      comodidadesRes.error ||
      formasPagoRes.error ||
      estudiantesRes.error;
    if (err) {
      setErrorCarga(
        `Error al cargar el panel de administración: ${err.message}. Asegúrate de haber ejecutado las migraciones 004–007 en Supabase.`
      );
    } else {
      setUnidades(unidadesRes.data || []);
      setMensajes(mensajesRes.data || []);
      setConsultas(consultasRes.data || []);
      setReportes(reportesRes.data || []);
      setSolicitudes(solicitudesRes.data || []);
      setZonas(zonasRes.data || []);
      setServicios(serviciosRes.data || []);
      setComodidades(comodidadesRes.data || []);
      setFormasPago(formasPagoRes.data || []);
      setEstudiantes(estudiantesRes.data || []);

      const mapaCorreos = {};
      if (!correosRes.error && Array.isArray(correosRes.data)) {
        for (const fila of correosRes.data) {
          if (fila.estudiante_id && fila.correo) {
            mapaCorreos[fila.estudiante_id] = fila.correo;
          }
        }
      }
      setCorreosPorEstudiante(mapaCorreos);
      setActualizacionesPendientes(!actualizacionesRes.error ? actualizacionesRes.data || [] : []);
      setAdministradores(!adminsRes.error && Array.isArray(adminsRes.data) ? adminsRes.data : []);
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
      <Card as="section" className="mx-auto max-w-xl border border-line p-8 text-center">
        <p className="text-sm text-ink-muted">Verificando permisos de administración…</p>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card as="section" className="entrada mx-auto max-w-xl border border-line p-6 sm:p-8">
        <h1 className="text-h2 text-unimet-blue">Panel de administración</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Inicia sesión con tu cuenta institucional autorizada para revisar postulaciones y
          gestionar el catálogo de RESIMET.
        </p>
        <div className="mt-6">
          <Button variant="secondary" to="/acceso" icon={LogIn}>
            Iniciar sesión
          </Button>
        </div>
      </Card>
    );
  }

  if (!isAdmin) {
    return (
      <Card as="section" className="entrada mx-auto max-w-xl border border-red-200 p-6 sm:p-8">
        <div className="flex items-center gap-2 text-red-700">
          <ShieldAlert aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <span className="text-sm font-semibold">Acceso restringido</span>
        </div>
        <h1 className="mt-3 text-h2 text-unimet-blue">Solo personal autorizado de RESIMET</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Tu cuenta (<strong className="text-ink">{user.email}</strong>) no figura en la tabla de
          administradores. Si eres estudiante o aspirante, puedes continuar en tu área personal.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" to="/cuenta" icon={UserRound}>
            Ir a Mi cuenta
          </Button>
          <Button variant="outline" to="/catalogo">
            Ver catálogo
          </Button>
        </div>
      </Card>
    );
  }

  const totalPendientes = unidades.filter((u) => u.estado === 'pendiente').length;
  const totalInspeccion = unidades.filter((u) => u.estado === 'aprobada_inspeccion').length;
  const totalPublicas = unidades.filter(
    (u) => ESTADOS_VISIBLES_CATALOGO.includes(u.estado) && (u.cupos_disponibles ?? 1) > 0
  ).length;
  const totalBandejaNueva =
    mensajes.filter((m) => m.estado === 'nuevo').length +
    consultas.filter((c) => c.estado === 'nuevo').length;
  const totalReportesAbiertos = reportes.filter((r) => r.estado !== 'cerrado').length;
  const totalSolicitudesActivas = solicitudes.filter((s) => s.estado === 'activa').length;
  const totalCatalogos = zonas.length + servicios.length + comodidades.length + formasPago.length;
  const totalEstudiantesPendientes = estudiantes.filter((e) => !e.verificado).length;

  const pestanas = [
    {
      id: 'postulaciones',
      label: 'Revisión e inspección',
      count: totalPendientes + totalInspeccion + actualizacionesPendientes.length,
      icon: ClipboardCheck,
    },
    {
      id: 'unidades',
      label: 'Data Catálogo',
      count: unidades.length,
      icon: Building2,
    },
    {
      id: 'bandejas',
      label: 'Bandejas y reportes',
      count: totalBandejaNueva + totalReportesAbiertos,
      icon: Inbox,
    },
    {
      id: 'solicitudes',
      label: 'Solicitudes de búsqueda',
      count: totalSolicitudesActivas,
      icon: Search,
    },
    {
      id: 'catalogos',
      label: 'Catálogos',
      count: totalCatalogos,
      icon: SlidersHorizontal,
    },
    {
      id: 'estudiantes',
      label: 'Verificación',
      count: totalEstudiantesPendientes,
      icon: UserCheck,
    },
    {
      id: 'administradores',
      label: 'Equipo Admin',
      count: administradores.length,
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="entrada flex flex-wrap items-start justify-between gap-4">
        <SectionTitle
          as="h1"
          title="Administración RESIMET"
          description={`Revisión de postulaciones, gestión de unidades publicadas y atención de consultas, mensajes y reportes. Sesión iniciada como ${user.email}.`}
        />

        <Button
          type="button"
          variant="outline"
          icon={RefreshCw}
          onClick={cargarPanel}
          disabled={cargandoDatos}
        >
          {cargandoDatos ? 'Actualizando…' : 'Actualizar datos'}
        </Button>
      </header>

      {/* Indicadores rápidos */}
      <div className="entrada grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Revisión / inspección / cambios</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-orange-ink">
            {totalPendientes + totalInspeccion + actualizacionesPendientes.length}
          </p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Visibles en catálogo</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{totalPublicas}</p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Mensajes y consultas nuevas</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-blue">
            {totalBandejaNueva}
          </p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Reportes abiertos</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-red-700">
            {totalReportesAbiertos}
          </p>
        </Card>
      </div>

      {/* Pestañas principales */}
      <nav
        aria-label="Secciones del panel de administración"
        className="flex flex-wrap gap-2 rounded-card border border-line bg-white p-1.5 shadow-soft"
      >
        {pestanas.map((item) => {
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
              <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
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

      {errorCarga && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {errorCarga}
        </div>
      )}

      {cargandoDatos && unidades.length === 0 ? (
        <Card className="border border-line p-8 text-center">
          <p className="text-sm text-ink-muted">Cargando panel de RESIMET…</p>
        </Card>
      ) : (
        <div key={tab} className="entrada">
          {tab === 'postulaciones' && (
            <TabPostulaciones
              unidades={unidades}
              actualizacionesPendientes={actualizacionesPendientes}
              serviciosCatalogo={servicios}
              comodidadesCatalogo={comodidades}
              formasPagoCatalogo={formasPago}
              adminId={user.id}
              adminNombreDefault={
                administradores.find((a) => a.es_actual)?.nombre ||
                user.user_metadata?.full_name ||
                user.email ||
                ''
              }
              onRefrescar={cargarPanel}
            />
          )}
          {tab === 'unidades' && <TabUnidades unidades={unidades} onRefrescar={cargarPanel} />}
          {tab === 'bandejas' && (
            <TabBandejas
              mensajes={mensajes}
              consultas={consultas}
              reportes={reportes}
              correosPorEstudiante={correosPorEstudiante}
              onRefrescar={cargarPanel}
            />
          )}
          {tab === 'solicitudes' && (
            <TabSolicitudes solicitudes={solicitudes} correosPorEstudiante={correosPorEstudiante} />
          )}
          {tab === 'catalogos' && (
            <TabCatalogos
              zonas={zonas}
              servicios={servicios}
              comodidades={comodidades}
              formasPago={formasPago}
              onRefrescar={cargarPanel}
            />
          )}
          {tab === 'estudiantes' && (
            <TabEstudiantes
              estudiantes={estudiantes}
              correosPorEstudiante={correosPorEstudiante}
              onRefrescar={cargarPanel}
            />
          )}
          {tab === 'administradores' && (
            <TabAdministradores administradores={administradores} onRefrescar={cargarPanel} />
          )}
        </div>
      )}
    </div>
  );
}
