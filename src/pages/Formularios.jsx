import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { compressImageFile } from '../lib/imageCompression';
import {
  ESTADO_INICIAL_INMUEBLE,
  ESTADO_INICIAL_PROVEEDOR,
  crearUnidadInicial,
  validarPasoInmueble,
  validarPasoProveedor,
  validarPasoUnidades,
} from '../lib/postulacionValidation';
import PasoProveedor from '../components/formularios/PasoProveedor';
import PasoInmueble from '../components/formularios/PasoInmueble';
import PasoUnidades from '../components/formularios/PasoUnidades';
import PasoResumen from '../components/formularios/PasoResumen';
import FormularioBaja from '../components/formularios/FormularioBaja';

const PASOS = [
  { id: 1, label: 'Proveedor' },
  { id: 2, label: 'Inmueble' },
  { id: 3, label: 'Unidades y fotos' },
  { id: 4, label: 'Revisión' },
];

export default function Formularios() {
  const [searchParams, setSearchParams] = useSearchParams();
  const modo = searchParams.get('tab') === 'baja' ? 'baja' : 'postular';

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
      // 1. Subir foto opcional del proveedor (bucket privado fotos-proveedores)
      let fotoProveedorPath = null;
      if (
        proveedor.tipo_proveedor === 'N' &&
        proveedor.foto_consentimiento &&
        proveedor.foto_archivo
      ) {
        setProgresoEnvio('Comprimiendo y subiendo foto del proveedor…');
        const { blob, contentType, extension } = await compressImageFile(proveedor.foto_archivo, {
          maxDimension: 600,
          quality: 0.82,
        });
        const objectPath = `proveedores/${crypto.randomUUID()}.${extension}`;
        const { error: uploadErr } = await supabase.storage
          .from('fotos-proveedores')
          .upload(objectPath, blob, { contentType, upsert: false });

        if (uploadErr) {
          throw new Error(`No se pudo subir la foto del proveedor: ${uploadErr.message}`);
        }
        fotoProveedorPath = objectPath;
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
      setProgresoEnvio('Registrando postulación en la base de datos…');
      const docLimpio = proveedor.documento.replace(/[.\-\s]/g, '');

      const p_payload = {
        proveedor: {
          tipo_proveedor: proveedor.tipo_proveedor,
          tipo_documento: proveedor.tipo_documento,
          documento: docLimpio,
          correo: proveedor.correo.trim().toLowerCase(),
          telefono_movil: proveedor.telefono_movil.trim(),
          telefono_local: proveedor.telefono_local.trim(),
          ...(proveedor.tipo_proveedor === 'N'
            ? {
                nombres: proveedor.nombres.trim(),
                apellidos: proveedor.apellidos.trim(),
                nacionalidad: proveedor.nacionalidad,
                foto_path: fotoProveedorPath,
                foto_consentimiento: proveedor.foto_consentimiento,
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
          servicio_ids: inmueble.servicio_ids,
          forma_pago_ids: inmueble.forma_pago_ids,
        },
        unidades: unidadesPayload,
      };

      const { data, error: rpcError } = await supabase.rpc('postular_residencia', { p_payload });
      if (rpcError) {
        throw new Error(rpcError.message);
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
    if (proveedor.foto_preview) URL.revokeObjectURL(proveedor.foto_preview);
    unidades.forEach((u) => u.fotos.forEach((f) => URL.revokeObjectURL(f.preview)));
    setProveedor(ESTADO_INICIAL_PROVEEDOR);
    setInmueble(ESTADO_INICIAL_INMUEBLE);
    setUnidades([crearUnidadInicial()]);
    setErroresProveedor({});
    setErroresInmueble({});
    setErroresUnidades({});
    setResultado(null);
    setPaso(1);
  }

  if (resultado) {
    const codigos = Array.isArray(resultado.codigos) ? resultado.codigos : [];
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-xs">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Postulación recibida
        </span>
        <h1 className="mt-3 text-2xl font-bold text-unimet-blue">
          ¡Gracias por postular tu residencia en RESIMET!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tu información quedó registrada en estado <strong>pendiente de revisión</strong>. El
          equipo de la DDBE verificará los datos antes de publicarla en el catálogo.
        </p>

        {codigos.length > 0 && (
          <div className="mt-5 rounded-xl border border-unimet-orange/30 bg-unimet-orange/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-unimet-orange-dark">
              Guarda {codigos.length === 1 ? 'tu código de unidad' : 'tus códigos de unidad'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {codigos.map((cod) => (
                <span
                  key={cod}
                  className="rounded-lg bg-white px-3 py-1.5 font-mono text-sm font-bold text-unimet-blue shadow-xs"
                >
                  {cod}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Necesitarás este código junto con tu documento y correo si más adelante deseas dar de
              baja la unidad al alquilarla.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleNuevaPostulacion}
            className="rounded-lg bg-unimet-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-unimet-blue-dark"
          >
            Postular otro inmueble
          </button>
          <Link
            to="/catalogo"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Ver catálogo público
          </Link>
        </div>
      </section>
    );
  }

  function cambiarModo(nuevoModo) {
    if (nuevoModo === 'baja') {
      setSearchParams({ tab: 'baja' });
    } else {
      setSearchParams({});
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <span className="inline-block rounded-full bg-unimet-orange/10 px-3 py-1 text-xs font-semibold text-unimet-orange-dark">
          Proveedores · Sin necesidad de crear cuenta
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-unimet-blue">
          Formularios para proveedores
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Postula nuevos alojamientos para revisión de la DDBE o reporta la baja de una unidad ya
          publicada.
        </p>

        <nav aria-label="Tipo de trámite de proveedor" className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cambiarModo('postular')}
            className={`rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
              modo === 'postular'
                ? 'bg-unimet-blue text-white'
                : 'border border-line bg-white text-ink hover:border-unimet-blue'
            }`}
          >
            Postular una residencia
          </button>
          <button
            type="button"
            onClick={() => cambiarModo('baja')}
            className={`rounded-control px-4 py-2 text-sm font-semibold transition-colors ${
              modo === 'baja'
                ? 'bg-unimet-blue text-white'
                : 'border border-line bg-white text-ink hover:border-unimet-blue'
            }`}
          >
            Dar de baja una unidad
          </button>
        </nav>
      </header>

      {!isSupabaseConfigured && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <strong>Modo vista previa:</strong> configura las variables de Supabase en{' '}
          <code>.env</code> para conectar los formularios con la base de datos.
        </div>
      )}

      {modo === 'baja' ? (
        <FormularioBaja />
      ) : (
        <>
          {errorCatalogos && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {errorCatalogos}
            </div>
          )}

          {/* Barra de pasos */}
          <nav aria-label="Pasos de la postulación">
            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PASOS.map((item) => {
                const activo = item.id === paso;
                const completado = item.id < paso;
                return (
                  <li
                    key={item.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      activo
                        ? 'border-unimet-orange bg-unimet-orange text-white'
                        : completado
                          ? 'border-unimet-blue/30 bg-unimet-blue/5 text-unimet-blue'
                          : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    {completado ? '✓ ' : `${item.id}. `}
                    {item.label}
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Tarjeta principal del paso activo */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            {cargandoCatalogos ? (
              <p className="py-10 text-center text-sm text-slate-600">
                Cargando zonas, servicios y comodidades…
              </p>
            ) : (
              <>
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

                {errorEnvio && (
                  <div
                    role="alert"
                    className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
                  >
                    {errorEnvio}
                  </div>
                )}

                {progresoEnvio && (
                  <div
                    role="status"
                    className="mt-6 rounded-xl border border-unimet-blue/20 bg-unimet-blue/5 p-3.5 text-sm text-unimet-blue"
                  >
                    {progresoEnvio}
                  </div>
                )}

                {/* Botonera inferior */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    onClick={handleAnterior}
                    disabled={paso === 1 || enviando}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Anterior
                  </button>

                  {paso < 4 ? (
                    <button
                      type="button"
                      onClick={handleSiguiente}
                      className="rounded-lg bg-unimet-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-blue-dark"
                    >
                      Siguiente →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnviarPostulacion}
                      disabled={enviando || !isSupabaseConfigured}
                      className="rounded-lg bg-unimet-orange px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-unimet-orange-dark disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {enviando ? 'Enviando postulación…' : 'Enviar postulación'}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
