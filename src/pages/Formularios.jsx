import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CircleCheck,
  FileMinus2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { notificarEventoCorreo } from '../lib/correos';
import { compressImageFile } from '../lib/imageCompression';
import {
  ESTADO_INICIAL_INMUEBLE,
  ESTADO_INICIAL_PROVEEDOR,
  crearUnidadInicial,
  validarPasoInmueble,
  validarPasoProveedor,
  validarPasoUnidades,
} from '../lib/postulacionValidation';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import SectionTitle from '../components/ui/SectionTitle';
import PasoTerminos from '../components/formularios/PasoTerminos';
import PasoProveedor from '../components/formularios/PasoProveedor';
import PasoInmueble from '../components/formularios/PasoInmueble';
import PasoUnidades from '../components/formularios/PasoUnidades';
import PasoResumen from '../components/formularios/PasoResumen';
import FormularioBaja from '../components/formularios/FormularioBaja';
import FormularioActualizarResidencia from '../components/formularios/FormularioActualizarResidencia';

const PASOS = [
  { id: 1, label: 'Proveedor' },
  { id: 2, label: 'Inmueble' },
  { id: 3, label: 'Unidades y fotos' },
  { id: 4, label: 'Revisión' },
];

export default function Formularios() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const modo = tabParam === 'baja' ? 'baja' : tabParam === 'actualizar' ? 'actualizar' : 'postular';

  const [tycAceptados, setTycAceptados] = useState(false);
  const [paso, setPaso] = useState(1);
  const [catalogos, setCatalogos] = useState({
    zonas: [],
    servicios: [],
    comodidades: [],
    formasPago: [],
  });
  const [cargandoCatalogos, setCargandoCatalogos] = useState(isSupabaseConfigured);
  const [errorCatalogos, setErrorCatalogos] = useState('');

  const [proveedor, setProveedor] = useState(ESTADO_INICIAL_PROVEEDOR);
  const [inmueble, setInmueble] = useState(ESTADO_INICIAL_INMUEBLE);
  const [unidades, setUnidades] = useState(() => [crearUnidadInicial()]);

  const [erroresProveedor, setErroresProveedor] = useState({});
  const [erroresInmueble, setErroresInmueble] = useState({});
  const [erroresUnidades, setErroresUnidades] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [progresoEnvio, setProgresoEnvio] = useState('');
  const [errorEnvio, setErrorEnvio] = useState('');
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    let activo = true;

    async function cargarCatalogos() {
      setCargandoCatalogos(true);
      setErrorCatalogos('');

      const [zonasRes, serviciosRes, comodidadesRes, formasPagoRes] = await Promise.all([
        supabase.from('zona').select('id, nombre, municipio').order('nombre'),
        supabase.from('servicio').select('id, nombre').order('nombre'),
        supabase.from('comodidad').select('id, nombre').order('nombre'),
        supabase.from('forma_pago').select('id, nombre').order('nombre'),
      ]);

      if (!activo) return;

      const primerError =
        zonasRes.error || serviciosRes.error || comodidadesRes.error || formasPagoRes.error;

      if (primerError) {
        setErrorCatalogos('No se pudieron cargar los catálogos desde Supabase.');
      } else {
        setCatalogos({
          zonas: zonasRes.data || [],
          servicios: serviciosRes.data || [],
          comodidades: comodidadesRes.data || [],
          formasPago: formasPagoRes.data || [],
        });
      }

      setCargandoCatalogos(false);
    }

    cargarCatalogos();
    return () => {
      activo = false;
    };
  }, []);

  function handleSiguiente() {
    setErrorEnvio('');

    if (paso === 1) {
      const errs = validarPasoProveedor(proveedor);
      setErroresProveedor(errs);
      if (Object.keys(errs).length > 0) return;
      setPaso(2);
      return;
    }

    if (paso === 2) {
      const errs = validarPasoInmueble(inmueble);
      setErroresInmueble(errs);
      if (Object.keys(errs).length > 0) return;
      setPaso(3);
      return;
    }

    if (paso === 3) {
      const errs = validarPasoUnidades(unidades);
      setErroresUnidades(errs);
      if (Object.keys(errs).length > 0) return;
      setPaso(4);
    }
  }

  function handleAnterior() {
    setErrorEnvio('');
    setPaso((actual) => Math.max(1, actual - 1));
  }

  async function handleEnviarPostulacion() {
    if (!supabase) {
      setErrorEnvio('Supabase no está configurado en este entorno.');
      return;
    }

    setEnviando(true);
    setErrorEnvio('');

    try {
      // 1. Subir documento de identidad obligatorio al bucket estrictamente privado solo-admin
      let documentoIdentidadPath = null;
      if (proveedor.documento_identidad_archivo) {
        const archivoDoc = proveedor.documento_identidad_archivo;
        const esPdf = archivoDoc.type === 'application/pdf';
        setProgresoEnvio('Subiendo documento de identidad de forma privada…');

        let payloadArchivo = archivoDoc;
        let contentType = archivoDoc.type || 'application/pdf';
        let extension = esPdf ? 'pdf' : 'webp';

        if (!esPdf) {
          const comprimido = await compressImageFile(archivoDoc, {
            maxDimension: 1200,
            quality: 0.85,
          });
          payloadArchivo = comprimido.blob;
          contentType = comprimido.contentType;
          extension = comprimido.extension;
        }

        const objectPath = `identidad/${crypto.randomUUID()}.${extension}`;
        const { error: uploadErr } = await supabase.storage
          .from('documentos-proveedores')
          .upload(objectPath, payloadArchivo, { contentType, upsert: false });

        if (uploadErr) {
          throw new Error(`No se pudo subir el documento de identidad: ${uploadErr.message}`);
        }
        documentoIdentidadPath = objectPath;
      }

      // 2. Comprimir y subir las fotos de cada unidad al bucket público imagenes-unidades
      const unidadesPayload = [];
      for (let i = 0; i < unidades.length; i += 1) {
        const u = unidades[i];
        const imagenesSubidas = [];
        const loteId = crypto.randomUUID();

        for (let j = 0; j < u.fotos.length; j += 1) {
          const foto = u.fotos[j];
          setProgresoEnvio(
            `Comprimiendo y subiendo foto ${j + 1}/${u.fotos.length} de la unidad #${i + 1}…`
          );
          const { blob, contentType, extension } = await compressImageFile(foto.file, {
            maxDimension: 1280,
            quality: 0.8,
          });
          const objectPath = `unidades/${loteId}/${j + 1}-${crypto.randomUUID()}.${extension}`;

          const { error: imgErr } = await supabase.storage
            .from('imagenes-unidades')
            .upload(objectPath, blob, { contentType, upsert: false });

          if (imgErr) {
            throw new Error(
              `No se pudo subir la foto ${j + 1} de la unidad #${i + 1}: ${imgErr.message}`
            );
          }

          const { data: urlData } = supabase.storage
            .from('imagenes-unidades')
            .getPublicUrl(objectPath);

          imagenesSubidas.push({
            orden: j + 1,
            ruta: urlData.publicUrl,
            es_portada: foto.es_portada,
          });
        }

        unidadesPayload.push({
          tipo_unidad: u.tipo_unidad,
          titulo: u.titulo.trim(),
          descripcion: u.descripcion.trim(),
          capacidad: Number(u.capacidad),
          bano_privado: u.bano_privado,
          sexo_aceptado: u.sexo_aceptado,
          precio_mensual: Number(u.precio_mensual),
          meses_deposito: Number(u.meses_deposito),
          meses_adelantados: Number(u.meses_adelantados),
          duracion_contrato_meses:
            u.duracion_contrato_meses === '' ? '' : Number(u.duracion_contrato_meses),
          disponible_desde: u.disponible_desde,
          comodidad_ids: u.comodidad_ids,
          imagenes: imagenesSubidas,
        });
      }

      // 3. Guardar todo en una sola transacción mediante la función RPC postular_residencia
      setProgresoEnvio('Registrando postulación en RESIMET…');
      const docLimpio = proveedor.documento.replace(/[.\-\s]/g, '');

      const p_payload = {
        proveedor: {
          tipo_proveedor: proveedor.tipo_proveedor,
          tipo_documento: proveedor.tipo_documento,
          documento: docLimpio,
          correo: proveedor.correo.trim().toLowerCase(),
          telefono_movil: proveedor.telefono_movil.trim(),
          telefono_local: proveedor.telefono_local.trim(),
          tyc_aceptado: tycAceptados,
          documento_identidad_path: documentoIdentidadPath,
          ...(proveedor.tipo_proveedor === 'N'
            ? {
                nombres: proveedor.nombres.trim(),
                apellidos: proveedor.apellidos.trim(),
                nacionalidad: proveedor.nacionalidad,
              }
            : {
                razon_social: proveedor.razon_social.trim(),
                persona_contacto: proveedor.persona_contacto.trim(),
              }),
        },
        inmueble: {
          zona_id: Number(inmueble.zona_id),
          tipo_inmueble: inmueble.tipo_inmueble,
          direccion: inmueble.direccion.trim(),
          punto_referencia: inmueble.punto_referencia.trim(),
          responsable_reside: inmueble.responsable_reside,
          rol_responsable: inmueble.rol_responsable,
          politicas_convivencia: inmueble.politicas_convivencia.trim(),
          problemas_servicios: inmueble.problemas_servicios.trim(),
          otras_formas_pago: (inmueble.otras_formas_pago || '').trim(),
          servicio_ids: inmueble.servicio_ids,
          forma_pago_ids: inmueble.forma_pago_ids,
        },
        unidades: unidadesPayload,
      };

      const { data, error: rpcError } = await supabase.rpc('postular_residencia', { p_payload });
      if (rpcError) {
        throw new Error(rpcError.message);
      }

      if (Array.isArray(data?.codigos) && data.codigos.length > 0) {
        notificarEventoCorreo('postulacion_recibida', { codigos: data.codigos });
      }
      setResultado(data);
    } catch (err) {
      setErrorEnvio(err.message || 'Ocurrió un error al enviar tu postulación. Intenta de nuevo.');
    } finally {
      setEnviando(false);
      setProgresoEnvio('');
    }
  }

  function handleNuevaPostulacion() {
    if (proveedor.documento_identidad_preview) {
      URL.revokeObjectURL(proveedor.documento_identidad_preview);
    }
    unidades.forEach((u) => u.fotos.forEach((f) => URL.revokeObjectURL(f.preview)));
    setProveedor(ESTADO_INICIAL_PROVEEDOR);
    setInmueble(ESTADO_INICIAL_INMUEBLE);
    setUnidades([crearUnidadInicial()]);
    setErroresProveedor({});
    setErroresInmueble({});
    setErroresUnidades({});
    setResultado(null);
    setTycAceptados(false);
    setPaso(1);
  }

  if (resultado) {
    const codigos = Array.isArray(resultado.codigos) ? resultado.codigos : [];
    return (
      <Card
        as="section"
        role="status"
        className="entrada mx-auto max-w-2xl border border-emerald-200 p-6 sm:p-8"
      >
        <div className="flex items-center gap-2 text-emerald-700">
          <CircleCheck aria-hidden="true" strokeWidth={1.75} className="size-6 shrink-0" />
          <span className="text-label uppercase">Postulación recibida</span>
        </div>
        <h1 className="mt-3 text-h2 text-unimet-blue">
          Gracias por postular tu residencia en RESIMET
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Tu información quedó registrada en estado <strong>pendiente de revisión</strong>. El
          equipo de RESIMET verificará los datos antes de publicarla en el catálogo.
        </p>

        {codigos.length > 0 && (
          <div className="mt-5 rounded-control border border-unimet-orange-100 bg-unimet-orange-50/70 p-4">
            <p className="text-label uppercase text-unimet-orange-ink">
              Guarda {codigos.length === 1 ? 'tu código de unidad' : 'tus códigos de unidad'}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {codigos.map((cod) => (
                <span
                  key={cod}
                  className="rounded-control border border-line bg-white px-3 py-1.5 font-mono text-sm font-bold text-unimet-blue shadow-soft"
                >
                  {cod}
                </span>
              ))}
            </div>
            <p className="mt-2.5 text-xs text-ink-muted">
              Necesitarás este código junto con tu cédula o RIF para confirmar vigencia cada mes,
              actualizar datos o dar de baja la unidad cuando la alquiles.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={handleNuevaPostulacion}>
            Postular otro inmueble
          </Button>
          <Button variant="outline" to="/catalogo">
            Ver catálogo público
          </Button>
        </div>
      </Card>
    );
  }

  function cambiarModo(nuevoModo) {
    if (nuevoModo === 'baja') {
      setSearchParams({ tab: 'baja' });
    } else if (nuevoModo === 'actualizar') {
      setSearchParams({ tab: 'actualizar' });
    } else {
      setSearchParams({});
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="entrada space-y-5">
        <SectionTitle
          as="h1"
          eyebrow="Proveedores · Sin necesidad de crear cuenta"
          title="Quiero ser proveedor"
          description="Postula nuevos alojamientos para revisión de RESIMET, confirma la vigencia mensual o actualiza tus datos, o reporta la baja de una unidad ya publicada."
        />

        <nav
          aria-label="Tipo de trámite de proveedor"
          className="inline-flex flex-wrap gap-2 rounded-card border border-line bg-white p-1.5 shadow-soft"
        >
          <button
            type="button"
            onClick={() => cambiarModo('postular')}
            aria-current={modo === 'postular' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
              modo === 'postular'
                ? 'bg-unimet-blue text-white'
                : 'text-ink hover:bg-surface hover:text-unimet-blue'
            }`}
          >
            <Building2 aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            Postular residencia
          </button>
          <button
            type="button"
            onClick={() => cambiarModo('actualizar')}
            aria-current={modo === 'actualizar' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
              modo === 'actualizar'
                ? 'bg-unimet-blue text-white'
                : 'text-ink hover:bg-surface hover:text-unimet-blue'
            }`}
          >
            <RefreshCw aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            Actualizar / Confirmar vigencia
          </button>
          <button
            type="button"
            onClick={() => cambiarModo('baja')}
            aria-current={modo === 'baja' ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
              modo === 'baja'
                ? 'bg-unimet-blue text-white'
                : 'text-ink hover:bg-surface hover:text-unimet-blue'
            }`}
          >
            <FileMinus2 aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            Dar de baja una unidad
          </button>
        </nav>
      </header>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="rounded-control border border-unimet-orange-100 bg-unimet-orange-50 p-4 text-sm text-ink"
        >
          <strong className="text-unimet-orange-ink">Modo vista previa:</strong> configura las
          variables de Supabase en <code>.env</code> para conectar los formularios con la base de
          datos.
        </div>
      )}

      {modo === 'baja' ? (
        <div className="entrada">
          <FormularioBaja />
        </div>
      ) : modo === 'actualizar' ? (
        <FormularioActualizarResidencia catalogos={catalogos} />
      ) : !tycAceptados ? (
        <PasoTerminos onAceptar={() => setTycAceptados(true)} />
      ) : (
        <>
          {errorCatalogos && (
            <div
              role="alert"
              className="rounded-control border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {errorCatalogos}
            </div>
          )}

          {/* Barra de progreso del asistente */}
          <nav aria-label="Pasos de la postulación">
            <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PASOS.map((item) => {
                const activo = item.id === paso;
                const completado = item.id < paso;
                return (
                  <li
                    key={item.id}
                    aria-current={activo ? 'step' : undefined}
                    className={`flex items-center gap-2.5 rounded-control border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      activo
                        ? 'border-unimet-blue bg-unimet-blue text-white shadow-soft'
                        : completado
                          ? 'border-unimet-blue-200 bg-unimet-blue-50 text-unimet-blue'
                          : 'border-line bg-white text-ink-subtle'
                    }`}
                  >
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                        activo
                          ? 'bg-unimet-orange text-ink'
                          : completado
                            ? 'bg-unimet-blue text-white'
                            : 'bg-surface-strong text-ink-muted'
                      }`}
                    >
                      {completado ? <Check aria-hidden="true" className="size-3" /> : item.id}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Tarjeta principal del paso activo */}
          <Card as="section" className="border border-line p-6 sm:p-8">
            {cargandoCatalogos ? (
              <p className="py-10 text-center text-sm text-ink-muted">
                Cargando zonas, servicios y comodidades…
              </p>
            ) : (
              <>
                <div key={paso} className="entrada">
                  {paso === 1 && (
                    <PasoProveedor
                      proveedor={proveedor}
                      errores={erroresProveedor}
                      onChange={setProveedor}
                    />
                  )}
                  {paso === 2 && (
                    <PasoInmueble
                      inmueble={inmueble}
                      catalogos={catalogos}
                      errores={erroresInmueble}
                      onChange={setInmueble}
                    />
                  )}
                  {paso === 3 && (
                    <PasoUnidades
                      unidades={unidades}
                      catalogos={catalogos}
                      erroresPorUnidad={erroresUnidades}
                      onChange={setUnidades}
                    />
                  )}
                  {paso === 4 && (
                    <PasoResumen
                      proveedor={proveedor}
                      inmueble={inmueble}
                      unidades={unidades}
                      catalogos={catalogos}
                    />
                  )}
                </div>

                {errorEnvio && (
                  <div
                    role="alert"
                    className="mt-6 rounded-control border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
                  >
                    {errorEnvio}
                  </div>
                )}

                {progresoEnvio && (
                  <div
                    role="status"
                    className="mt-6 rounded-control border border-unimet-blue-200 bg-unimet-blue-50 p-3.5 text-sm font-medium text-unimet-blue"
                  >
                    {progresoEnvio}
                  </div>
                )}

                {/* Botonera inferior */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    icon={ArrowLeft}
                    onClick={handleAnterior}
                    disabled={paso === 1 || enviando}
                  >
                    Anterior
                  </Button>

                  {paso < 4 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={ArrowRight}
                      iconPosition="right"
                      onClick={handleSiguiente}
                    >
                      Siguiente
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      icon={Send}
                      onClick={handleEnviarPostulacion}
                      disabled={enviando || !isSupabaseConfigured}
                    >
                      {enviando ? 'Enviando postulación…' : 'Enviar postulación'}
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
