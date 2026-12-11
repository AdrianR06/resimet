-- =============================================================================
-- RESIMET UNIMET — Migración 004: Cierre de mejoras finales (POR MEJORAR DDBE)
-- Idempotente y retrocompatible con 001, 002 y 003.
--
-- Incluye:
--   1. Forma de pago "Otros" + campo otras_formas_pago en inmueble.
--   2. T&C obligatorios (tyc_aceptado_en) y documento de identidad privado
--      solo-admin (documento_identidad_path + bucket documentos-proveedores).
--   3. Retiro de foto personal de proveedor para estudiantes (solo admins).
--   4. Aspirantes: vía de ingreso (PDU, CPES, BI, Extensión) + fecha probable.
--   5. Solicitudes de búsqueda: múltiples zonas preferidas por prioridad.
--   6. RPC solo-admin obtener_correos_estudiantes() para mostrar correos en /admin.
--   7. Actualización y confirmación de vigencia sin login (código + cédula/RIF),
--      tabla actualizacion_unidad y cron mensual (30 días + 5 días de gracia).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. FORMAS DE PAGO ("Otros") + CAMPO DESCRIPTIVO EN INMUEBLE
-- -----------------------------------------------------------------------------
INSERT INTO public.forma_pago (nombre)
VALUES ('Otros')
ON CONFLICT (nombre) DO NOTHING;

ALTER TABLE public.inmueble
  ADD COLUMN IF NOT EXISTS otras_formas_pago varchar(150);

-- -----------------------------------------------------------------------------
-- 2. PROVEEDOR: T&C OBLIGATORIOS + DOCUMENTO DE IDENTIDAD (SOLO DDBE)
-- -----------------------------------------------------------------------------
ALTER TABLE public.proveedor
  ADD COLUMN IF NOT EXISTS tyc_aceptado_en timestamptz,
  ADD COLUMN IF NOT EXISTS documento_identidad_path text;

-- Bucket privado solo-admin para documentos de identidad (cédula / RIF)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documentos-proveedores',
  'documentos-proveedores',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "storage_documentos_proveedores_insert" ON storage.objects;
CREATE POLICY "storage_documentos_proveedores_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'documentos-proveedores');

DROP POLICY IF EXISTS "storage_documentos_proveedores_admin_select" ON storage.objects;
CREATE POLICY "storage_documentos_proveedores_admin_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'documentos-proveedores' AND public.es_administrador());

DROP POLICY IF EXISTS "storage_documentos_proveedores_admin_delete" ON storage.objects;
CREATE POLICY "storage_documentos_proveedores_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'documentos-proveedores' AND public.es_administrador());

-- Endurecer bucket heredado fotos-proveedores: solo administradores pueden leer
DROP POLICY IF EXISTS "storage_fotos_proveedores_lectura_auth" ON storage.objects;
DROP POLICY IF EXISTS "storage_fotos_proveedores_admin_select" ON storage.objects;
CREATE POLICY "storage_fotos_proveedores_admin_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'fotos-proveedores' AND public.es_administrador());

-- Los estudiantes nunca ven imagen ni documento del proveedor
CREATE OR REPLACE FUNCTION public.obtener_foto_proveedor_unidad(p_unidad_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_doc text;
BEGIN
  IF NOT public.es_administrador() THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(p.documento_identidad_path, pn.foto_path)
    INTO v_doc
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
    LEFT JOIN public.persona_natural pn ON pn.proveedor_id = p.id
   WHERE u.id = p_unidad_id;

  RETURN v_doc;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. ESTUDIANTE ASPIRANTE: VÍA DE INGRESO (PDU, CPES, BI, EXTENSIÓN) + FECHA
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'via_ingreso_aspirante') THEN
    CREATE TYPE public.via_ingreso_aspirante AS ENUM ('PDU', 'CPES', 'BI', 'Extension');
  END IF;
END $$;

ALTER TABLE public.estudiante
  ADD COLUMN IF NOT EXISTS via_ingreso public.via_ingreso_aspirante,
  ADD COLUMN IF NOT EXISTS fecha_probable_ingreso date;

-- Reemplazar el CHECK de estudiante para admitir via_ingreso (manteniendo retrocompatibilidad)
DO $$
DECLARE
  v_constraint text;
BEGIN
  FOR v_constraint IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'public.estudiante'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) ILIKE '%comprobante_admision%'
  LOOP
    EXECUTE format('ALTER TABLE public.estudiante DROP CONSTRAINT %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE public.estudiante
  ADD CONSTRAINT estudiante_rol_identificacion_chk CHECK (
    (rol = 'actual' AND carnet IS NOT NULL AND length(trim(carnet)) > 0)
    OR (
      rol = 'aspirante'
      AND (
        via_ingreso IS NOT NULL
        OR (cedula IS NOT NULL AND length(trim(cedula)) > 0)
        OR (comprobante_admision IS NOT NULL AND length(trim(comprobante_admision)) > 0)
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 4. SOLICITUD DE BÚSQUEDA: MÚLTIPLES ZONAS PREFERIDAS POR PRIORIDAD
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.solicitud_zona_preferida (
  solicitud_id bigint NOT NULL REFERENCES public.solicitud_busqueda (id) ON DELETE CASCADE,
  zona_id      smallint NOT NULL REFERENCES public.zona (id) ON DELETE RESTRICT,
  prioridad    smallint NOT NULL CHECK (prioridad >= 1),
  PRIMARY KEY (solicitud_id, zona_id),
  UNIQUE (solicitud_id, prioridad)
);

ALTER TABLE public.solicitud_zona_preferida ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "solicitud_zona_preferida_propia" ON public.solicitud_zona_preferida;
CREATE POLICY "solicitud_zona_preferida_propia" ON public.solicitud_zona_preferida
  FOR ALL
  USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.solicitud_busqueda s
       WHERE s.id = solicitud_zona_preferida.solicitud_id
         AND s.estudiante_id = auth.uid()
    )
  )
  WITH CHECK (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.solicitud_busqueda s
       WHERE s.id = solicitud_zona_preferida.solicitud_id
         AND s.estudiante_id = auth.uid()
    )
  );

-- Migrar solicitudes existentes con zona_id a prioridad 1
INSERT INTO public.solicitud_zona_preferida (solicitud_id, zona_id, prioridad)
SELECT id, zona_id, 1
  FROM public.solicitud_busqueda
 WHERE zona_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. RPC SOLO-ADMIN: CORREOS DE ESTUDIANTES (para consultas, reportes, perfiles)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.obtener_correos_estudiantes()
RETURNS TABLE (estudiante_id uuid, correo text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.es_administrador() THEN
    RAISE EXCEPTION 'Solo el personal autorizado de RESIMET puede consultar correos de estudiantes';
  END IF;

  RETURN QUERY
  SELECT e.id AS estudiante_id, u.email::text AS correo
    FROM public.estudiante e
    JOIN auth.users u ON u.id = e.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.obtener_correos_estudiantes() TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. VIGENCIA MENSUAL (30 DÍAS + 5 DÍAS DE GRACIA) Y ACTUALIZACIÓN SIN LOGIN
-- -----------------------------------------------------------------------------
ALTER TABLE public.unidad
  ADD COLUMN IF NOT EXISTS fecha_ultima_confirmacion timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS aviso_vigencia_enviado_en timestamptz;

-- Sincronizar fecha_ultima_confirmacion cuando una unidad se aprueba en revision
CREATE OR REPLACE FUNCTION public.fn_sync_unidad_desde_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.unidad
     SET estado = CASE
                    WHEN NEW.decision = 'aprobada' THEN 'aprobada'::public.estado_unidad
                    ELSE 'rechazada'::public.estado_unidad
                  END,
         fecha_ultima_confirmacion = CASE
                                       WHEN NEW.decision = 'aprobada' THEN now()
                                       ELSE fecha_ultima_confirmacion
                                     END,
         aviso_vigencia_enviado_en = CASE
                                       WHEN NEW.decision = 'aprobada' THEN NULL
                                       ELSE aviso_vigencia_enviado_en
                                     END,
         actualizado_en = now()
   WHERE id = NEW.unidad_id;
  RETURN NEW;
END;
$$;

-- Tabla de solicitudes de actualización de datos enviadas por el proveedor
CREATE TABLE IF NOT EXISTS public.actualizacion_unidad (
  id               bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  unidad_id        uuid NOT NULL REFERENCES public.unidad (id) ON DELETE CASCADE,
  datos_propuestos jsonb NOT NULL,
  estado           varchar(20) NOT NULL DEFAULT 'pendiente'
                     CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
  motivo_rechazo   text,
  creado_en        timestamptz NOT NULL DEFAULT now(),
  revisado_en      timestamptz,
  revisado_por     uuid REFERENCES public.administrador (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_actualizacion_unidad_estado
  ON public.actualizacion_unidad (estado, creado_en DESC);

ALTER TABLE public.actualizacion_unidad ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "actualizacion_unidad_admin" ON public.actualizacion_unidad;
CREATE POLICY "actualizacion_unidad_admin" ON public.actualizacion_unidad
  FOR ALL
  USING (public.es_administrador())
  WITH CHECK (public.es_administrador());

-- Actualizar postular_residencia para guardar tyc_aceptado_en, documento_identidad_path y otras_formas_pago
CREATE OR REPLACE FUNCTION public.postular_residencia(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prov         jsonb := p_payload -> 'proveedor';
  v_inm          jsonb := p_payload -> 'inmueble';
  v_unidades     jsonb := p_payload -> 'unidades';
  v_proveedor_id uuid;
  v_inmueble_id  uuid;
  v_unidad_id    uuid;
  v_codigo       varchar(10);
  v_codigos      text[] := ARRAY[]::text[];
  v_tipo_prov    char(1);
  v_doc_path     text;
  v_u            jsonb;
  v_img          jsonb;
  v_ord          smallint;
BEGIN
  IF v_prov IS NULL OR v_inm IS NULL OR jsonb_typeof(v_unidades) <> 'array' OR jsonb_array_length(v_unidades) = 0 THEN
    RAISE EXCEPTION 'Payload inválido: se requiere proveedor, inmueble y al menos una unidad';
  END IF;

  IF COALESCE((v_prov ->> 'tyc_aceptado')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Debes aceptar los Términos y Condiciones antes de postular tu residencia';
  END IF;

  v_tipo_prov := upper(trim(v_prov ->> 'tipo_proveedor'))::char(1);
  v_doc_path  := NULLIF(trim(COALESCE(v_prov ->> 'documento_identidad_path', '')), '');

  -- Reutilizar proveedor si ya existe con el mismo tipo y número de documento
  SELECT id
    INTO v_proveedor_id
    FROM public.proveedor
   WHERE tipo_documento = upper(trim(v_prov ->> 'tipo_documento'))::char(1)
     AND documento = trim(v_prov ->> 'documento');

  IF v_proveedor_id IS NOT NULL THEN
    UPDATE public.proveedor
       SET correo                   = lower(trim(v_prov ->> 'correo')),
           telefono_movil           = trim(v_prov ->> 'telefono_movil'),
           telefono_local           = NULLIF(trim(COALESCE(v_prov ->> 'telefono_local', '')), ''),
           tyc_aceptado_en          = now(),
           documento_identidad_path = COALESCE(v_doc_path, documento_identidad_path)
     WHERE id = v_proveedor_id;
  ELSE
    INSERT INTO public.proveedor (
      tipo_proveedor, tipo_documento, documento, correo, telefono_movil, telefono_local,
      tyc_aceptado_en, documento_identidad_path
    )
    VALUES (
      v_tipo_prov,
      upper(trim(v_prov ->> 'tipo_documento'))::char(1),
      trim(v_prov ->> 'documento'),
      lower(trim(v_prov ->> 'correo')),
      trim(v_prov ->> 'telefono_movil'),
      NULLIF(trim(COALESCE(v_prov ->> 'telefono_local', '')), ''),
      now(),
      v_doc_path
    )
    RETURNING id INTO v_proveedor_id;

    IF v_tipo_prov = 'N' THEN
      INSERT INTO public.persona_natural (
        proveedor_id, tipo_proveedor, nombres, apellidos, nacionalidad, foto_path, foto_consentimiento
      )
      VALUES (
        v_proveedor_id,
        'N',
        trim(v_prov ->> 'nombres'),
        trim(v_prov ->> 'apellidos'),
        (v_prov ->> 'nacionalidad')::public.nacionalidad,
        NULL,
        false
      );
    ELSE
      INSERT INTO public.organizacion (
        proveedor_id, tipo_proveedor, razon_social, persona_contacto
      )
      VALUES (
        v_proveedor_id,
        'O',
        trim(v_prov ->> 'razon_social'),
        trim(v_prov ->> 'persona_contacto')
      );
    END IF;
  END IF;

  -- Insertar inmueble
  INSERT INTO public.inmueble (
    proveedor_id, zona_id, tipo_inmueble, direccion, punto_referencia,
    latitud, longitud, responsable_reside, rol_responsable,
    politicas_convivencia, problemas_servicios, otras_formas_pago
  )
  VALUES (
    v_proveedor_id,
    (v_inm ->> 'zona_id')::smallint,
    (v_inm ->> 'tipo_inmueble')::public.tipo_inmueble,
    trim(v_inm ->> 'direccion'),
    trim(v_inm ->> 'punto_referencia'),
    NULLIF(v_inm ->> 'latitud', '')::numeric(9, 6),
    NULLIF(v_inm ->> 'longitud', '')::numeric(9, 6),
    COALESCE((v_inm ->> 'responsable_reside')::boolean, false),
    (v_inm ->> 'rol_responsable')::public.rol_responsable,
    NULLIF(trim(COALESCE(v_inm ->> 'politicas_convivencia', '')), ''),
    NULLIF(trim(COALESCE(v_inm ->> 'problemas_servicios', '')), ''),
    NULLIF(trim(COALESCE(v_inm ->> 'otras_formas_pago', '')), '')
  )
  RETURNING id INTO v_inmueble_id;

  -- Servicios del inmueble
  IF jsonb_typeof(v_inm -> 'servicio_ids') = 'array' THEN
    INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
    SELECT v_inmueble_id, (elem)::smallint
      FROM jsonb_array_elements_text(v_inm -> 'servicio_ids') AS elem
    ON CONFLICT DO NOTHING;
  END IF;

  -- Formas de pago del inmueble
  IF jsonb_typeof(v_inm -> 'forma_pago_ids') = 'array' THEN
    INSERT INTO public.inmueble_forma_pago (inmueble_id, forma_pago_id)
    SELECT v_inmueble_id, (elem)::smallint
      FROM jsonb_array_elements_text(v_inm -> 'forma_pago_ids') AS elem
    ON CONFLICT DO NOTHING;
  END IF;

  -- Unidades (siempre nacen en estado 'pendiente')
  FOR v_u IN SELECT * FROM jsonb_array_elements(v_unidades)
  LOOP
    INSERT INTO public.unidad (
      inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
      sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
      duracion_contrato_meses, disponible_desde, estado
    )
    VALUES (
      v_inmueble_id,
      (v_u ->> 'tipo_unidad')::public.tipo_unidad,
      trim(v_u ->> 'titulo'),
      NULLIF(trim(COALESCE(v_u ->> 'descripcion', '')), ''),
      (v_u ->> 'capacidad')::smallint,
      COALESCE((v_u ->> 'bano_privado')::boolean, false),
      COALESCE((v_u ->> 'sexo_aceptado')::public.sexo_aceptado, 'indistinto'),
      (v_u ->> 'precio_mensual')::numeric(10, 2),
      COALESCE((v_u ->> 'meses_deposito')::smallint, 0),
      COALESCE((v_u ->> 'meses_adelantados')::smallint, 0),
      NULLIF(v_u ->> 'duracion_contrato_meses', '')::smallint,
      NULLIF(v_u ->> 'disponible_desde', '')::date,
      'pendiente'
    )
    RETURNING id, codigo INTO v_unidad_id, v_codigo;

    v_codigos := array_append(v_codigos, v_codigo);

    IF jsonb_typeof(v_u -> 'comodidad_ids') = 'array' THEN
      INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
      SELECT v_unidad_id, (elem)::smallint
        FROM jsonb_array_elements_text(v_u -> 'comodidad_ids') AS elem
      ON CONFLICT DO NOTHING;
    END IF;

    IF jsonb_typeof(v_u -> 'imagenes') = 'array' THEN
      v_ord := 1;
      FOR v_img IN SELECT * FROM jsonb_array_elements(v_u -> 'imagenes')
      LOOP
        INSERT INTO public.imagen (unidad_id, orden, ruta, es_portada)
        VALUES (
          v_unidad_id,
          COALESCE((v_img ->> 'orden')::smallint, v_ord),
          trim(v_img ->> 'ruta'),
          COALESCE((v_img ->> 'es_portada')::boolean, v_ord = 1)
        );
        v_ord := v_ord + 1;
      END LOOP;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'inmueble_id', v_inmueble_id,
    'codigos', to_jsonb(v_codigos)
  );
END;
$$;

-- RPC: Consultar datos actuales de una residencia verificando Código + Cédula/RIF (+ Correo opcional)
CREATE OR REPLACE FUNCTION public.consultar_residencia_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res jsonb;
BEGIN
  SELECT jsonb_build_object(
    'unidad_id', u.id,
    'codigo', u.codigo,
    'estado', u.estado,
    'titulo', u.titulo,
    'descripcion', COALESCE(u.descripcion, ''),
    'tipo_unidad', u.tipo_unidad,
    'capacidad', u.capacidad,
    'bano_privado', u.bano_privado,
    'sexo_aceptado', u.sexo_aceptado,
    'precio_mensual', u.precio_mensual,
    'meses_deposito', u.meses_deposito,
    'meses_adelantados', u.meses_adelantados,
    'duracion_contrato_meses', u.duracion_contrato_meses,
    'disponible_desde', u.disponible_desde,
    'fecha_ultima_confirmacion', u.fecha_ultima_confirmacion,
    'aviso_vigencia_enviado_en', u.aviso_vigencia_enviado_en,
    'actualizado_en', u.actualizado_en,
    'zona_nombre', z.nombre,
    'zona_municipio', z.municipio,
    'tipo_inmueble', i.tipo_inmueble,
    'punto_referencia', i.punto_referencia,
    'responsable_reside', i.responsable_reside,
    'politicas_convivencia', COALESCE(i.politicas_convivencia, ''),
    'problemas_servicios', COALESCE(i.problemas_servicios, ''),
    'otras_formas_pago', COALESCE(i.otras_formas_pago, ''),
    'servicio_ids', COALESCE((
      SELECT jsonb_agg(s.servicio_id) FROM public.inmueble_servicio s WHERE s.inmueble_id = i.id
    ), '[]'::jsonb),
    'servicios_nombres', COALESCE((
      SELECT jsonb_agg(sv.nombre ORDER BY sv.nombre)
        FROM public.inmueble_servicio s
        JOIN public.servicio sv ON sv.id = s.servicio_id
       WHERE s.inmueble_id = i.id
    ), '[]'::jsonb),
    'forma_pago_ids', COALESCE((
      SELECT jsonb_agg(fp.forma_pago_id) FROM public.inmueble_forma_pago fp WHERE fp.inmueble_id = i.id
    ), '[]'::jsonb),
    'formas_pago_nombres', COALESCE((
      SELECT jsonb_agg(f.nombre ORDER BY f.nombre)
        FROM public.inmueble_forma_pago fp
        JOIN public.forma_pago f ON f.id = fp.forma_pago_id
       WHERE fp.inmueble_id = i.id
    ), '[]'::jsonb),
    'comodidad_ids', COALESCE((
      SELECT jsonb_agg(uc.comodidad_id) FROM public.unidad_comodidad uc WHERE uc.unidad_id = u.id
    ), '[]'::jsonb),
    'comodidades_nombres', COALESCE((
      SELECT jsonb_agg(c.nombre ORDER BY c.nombre)
        FROM public.unidad_comodidad uc
        JOIN public.comodidad c ON c.id = uc.comodidad_id
       WHERE uc.unidad_id = u.id
    ), '[]'::jsonb),
    'tiene_actualizacion_pendiente', EXISTS (
      SELECT 1 FROM public.actualizacion_unidad au
       WHERE au.unidad_id = u.id AND au.estado = 'pendiente'
    )
  )
    INTO v_res
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.zona z ON z.id = i.zona_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
   WHERE upper(u.codigo) = upper(trim(p_codigo))
     AND p.tipo_documento = upper(trim(p_tipo_documento))::char(1)
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g');

  IF v_res IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código y documento';
  END IF;

  RETURN v_res;
END;
$$;

GRANT EXECUTE ON FUNCTION public.consultar_residencia_proveedor(varchar, char, varchar) TO anon, authenticated;

-- RPC: Confirmar vigencia de una residencia en 1 clic (reinicia ciclo mensual de 30 días)
CREATE OR REPLACE FUNCTION public.confirmar_vigencia_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unidad_id uuid;
  v_estado    public.estado_unidad;
BEGIN
  SELECT u.id, u.estado
    INTO v_unidad_id, v_estado
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
   WHERE upper(u.codigo) = upper(trim(p_codigo))
     AND p.tipo_documento = upper(trim(p_tipo_documento))::char(1)
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g');

  IF v_unidad_id IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código y documento';
  END IF;

  IF v_estado <> 'aprobada' THEN
    RAISE EXCEPTION 'Solo las residencias actualmente aprobadas y publicadas pueden confirmar vigencia';
  END IF;

  UPDATE public.unidad
     SET fecha_ultima_confirmacion = now(),
         aviso_vigencia_enviado_en = NULL,
         actualizado_en = now()
   WHERE id = v_unidad_id;

  RETURN jsonb_build_object(
    'ok', true,
    'codigo', upper(trim(p_codigo)),
    'fecha_ultima_confirmacion', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.confirmar_vigencia_proveedor(varchar, char, varchar) TO anon, authenticated;

-- RPC: Enviar solicitud de actualización de campos editables permitidos (pasa a revisión de RESIMET)
CREATE OR REPLACE FUNCTION public.solicitar_actualizacion_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar,
  p_cambios        jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unidad_id uuid;
  v_estado    public.estado_unidad;
  v_precio    numeric(10, 2);
  v_cap       smallint;
  v_dep       smallint;
  v_adel      smallint;
  v_act_id    bigint;
BEGIN
  SELECT u.id, u.estado
    INTO v_unidad_id, v_estado
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
   WHERE upper(u.codigo) = upper(trim(p_codigo))
     AND p.tipo_documento = upper(trim(p_tipo_documento))::char(1)
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g');

  IF v_unidad_id IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código y documento';
  END IF;

  IF v_estado NOT IN ('aprobada', 'pendiente') THEN
    RAISE EXCEPTION 'Esta residencia no está activa para actualización; contacta a RESIMET si deseas republicarla';
  END IF;

  v_precio := (p_cambios ->> 'precio_mensual')::numeric(10, 2);
  v_cap    := (p_cambios ->> 'capacidad')::smallint;
  v_dep    := COALESCE((p_cambios ->> 'meses_deposito')::smallint, 0);
  v_adel   := COALESCE((p_cambios ->> 'meses_adelantados')::smallint, 0);

  IF v_precio IS NULL OR v_precio <= 0 THEN
    RAISE EXCEPTION 'El canon mensual debe ser mayor a 0 USD';
  END IF;
  IF v_cap IS NULL OR v_cap < 1 OR v_cap > 10 THEN
    RAISE EXCEPTION 'La capacidad debe estar entre 1 y 10 personas';
  END IF;
  IF v_dep < 0 OR v_adel < 0 THEN
    RAISE EXCEPTION 'Los meses de depósito y adelanto no pueden ser negativos';
  END IF;

  -- Reemplaza cualquier solicitud pendiente anterior de la misma unidad
  DELETE FROM public.actualizacion_unidad
   WHERE unidad_id = v_unidad_id AND estado = 'pendiente';

  INSERT INTO public.actualizacion_unidad (unidad_id, datos_propuestos, estado)
  VALUES (
    v_unidad_id,
    jsonb_build_object(
      'titulo', trim(COALESCE(p_cambios ->> 'titulo', '')),
      'descripcion', NULLIF(trim(COALESCE(p_cambios ->> 'descripcion', '')), ''),
      'precio_mensual', v_precio,
      'capacidad', v_cap,
      'bano_privado', COALESCE((p_cambios ->> 'bano_privado')::boolean, false),
      'sexo_aceptado', COALESCE(p_cambios ->> 'sexo_aceptado', 'indistinto'),
      'meses_deposito', v_dep,
      'meses_adelantados', v_adel,
      'duracion_contrato_meses', NULLIF(COALESCE(p_cambios ->> 'duracion_contrato_meses', ''), '')::smallint,
      'disponible_desde', NULLIF(COALESCE(p_cambios ->> 'disponible_desde', ''), ''),
      'politicas_convivencia', NULLIF(trim(COALESCE(p_cambios ->> 'politicas_convivencia', '')), ''),
      'problemas_servicios', NULLIF(trim(COALESCE(p_cambios ->> 'problemas_servicios', '')), ''),
      'otras_formas_pago', NULLIF(trim(COALESCE(p_cambios ->> 'otras_formas_pago', '')), ''),
      'servicio_ids', COALESCE(p_cambios -> 'servicio_ids', '[]'::jsonb),
      'forma_pago_ids', COALESCE(p_cambios -> 'forma_pago_ids', '[]'::jsonb),
      'comodidad_ids', COALESCE(p_cambios -> 'comodidad_ids', '[]'::jsonb)
    ),
    'pendiente'
  )
  RETURNING id INTO v_act_id;

  -- El proveedor respondió al ciclo de vigencia
  UPDATE public.unidad
     SET fecha_ultima_confirmacion = now(),
         aviso_vigencia_enviado_en = NULL
   WHERE id = v_unidad_id;

  RETURN jsonb_build_object(
    'ok', true,
    'actualizacion_id', v_act_id,
    'codigo', upper(trim(p_codigo))
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.solicitar_actualizacion_proveedor(varchar, char, varchar, jsonb) TO anon, authenticated;

-- RPC solo-admin: Aprobar o rechazar solicitud de actualización del proveedor
CREATE OR REPLACE FUNCTION public.resolver_actualizacion_unidad(
  p_actualizacion_id bigint,
  p_decision         varchar,
  p_motivo           text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_act         public.actualizacion_unidad%ROWTYPE;
  v_inmueble_id uuid;
  v_d           jsonb;
BEGIN
  IF NOT public.es_administrador() THEN
    RAISE EXCEPTION 'Solo un administrador autorizado puede resolver actualizaciones';
  END IF;

  SELECT * INTO v_act FROM public.actualizacion_unidad WHERE id = p_actualizacion_id;
  IF NOT FOUND OR v_act.estado <> 'pendiente' THEN
    RAISE EXCEPTION 'Actualización no encontrada o ya resuelta';
  END IF;

  IF p_decision = 'rechazada' THEN
    IF p_motivo IS NULL OR length(trim(p_motivo)) = 0 THEN
      RAISE EXCEPTION 'Debes indicar un motivo al rechazar la actualización';
    END IF;

    UPDATE public.actualizacion_unidad
       SET estado = 'rechazada',
           motivo_rechazo = trim(p_motivo),
           revisado_en = now(),
           revisado_por = auth.uid()
     WHERE id = p_actualizacion_id;

    RETURN jsonb_build_object('ok', true, 'decision', 'rechazada');
  END IF;

  IF p_decision <> 'aprobada' THEN
    RAISE EXCEPTION 'Decisión inválida: usa aprobada o rechazada';
  END IF;

  v_d := v_act.datos_propuestos;
  SELECT inmueble_id INTO v_inmueble_id FROM public.unidad WHERE id = v_act.unidad_id;

  UPDATE public.unidad
     SET titulo                  = COALESCE(NULLIF(v_d ->> 'titulo', ''), titulo),
         descripcion             = v_d ->> 'descripcion',
         precio_mensual          = COALESCE((v_d ->> 'precio_mensual')::numeric(10, 2), precio_mensual),
         capacidad               = COALESCE((v_d ->> 'capacidad')::smallint, capacidad),
         bano_privado            = COALESCE((v_d ->> 'bano_privado')::boolean, bano_privado),
         sexo_aceptado           = COALESCE((v_d ->> 'sexo_aceptado')::public.sexo_aceptado, sexo_aceptado),
         meses_deposito          = COALESCE((v_d ->> 'meses_deposito')::smallint, meses_deposito),
         meses_adelantados       = COALESCE((v_d ->> 'meses_adelantados')::smallint, meses_adelantados),
         duracion_contrato_meses = NULLIF(COALESCE(v_d ->> 'duracion_contrato_meses', ''), '')::smallint,
         disponible_desde        = NULLIF(COALESCE(v_d ->> 'disponible_desde', ''), '')::date,
         fecha_ultima_confirmacion = now(),
         aviso_vigencia_enviado_en = NULL,
         actualizado_en          = now()
   WHERE id = v_act.unidad_id;

  UPDATE public.inmueble
     SET politicas_convivencia = v_d ->> 'politicas_convivencia',
         problemas_servicios   = v_d ->> 'problemas_servicios',
         otras_formas_pago     = v_d ->> 'otras_formas_pago'
   WHERE id = v_inmueble_id;

  IF jsonb_typeof(v_d -> 'servicio_ids') = 'array' THEN
    DELETE FROM public.inmueble_servicio WHERE inmueble_id = v_inmueble_id;
    INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
    SELECT v_inmueble_id, (elem)::smallint
      FROM jsonb_array_elements_text(v_d -> 'servicio_ids') AS elem
    ON CONFLICT DO NOTHING;
  END IF;

  IF jsonb_typeof(v_d -> 'forma_pago_ids') = 'array' THEN
    DELETE FROM public.inmueble_forma_pago WHERE inmueble_id = v_inmueble_id;
    INSERT INTO public.inmueble_forma_pago (inmueble_id, forma_pago_id)
    SELECT v_inmueble_id, (elem)::smallint
      FROM jsonb_array_elements_text(v_d -> 'forma_pago_ids') AS elem
    ON CONFLICT DO NOTHING;
  END IF;

  IF jsonb_typeof(v_d -> 'comodidad_ids') = 'array' THEN
    DELETE FROM public.unidad_comodidad WHERE unidad_id = v_act.unidad_id;
    INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
    SELECT v_act.unidad_id, (elem)::smallint
      FROM jsonb_array_elements_text(v_d -> 'comodidad_ids') AS elem
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.actualizacion_unidad
     SET estado = 'aprobada',
         revisado_en = now(),
         revisado_por = auth.uid()
   WHERE id = p_actualizacion_id;

  RETURN jsonb_build_object('ok', true, 'decision', 'aprobada');
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolver_actualizacion_unidad(bigint, varchar, text) TO authenticated;

-- RPC para cron diario de vigencia mensual (30 días -> aviso; +5 días sin confirmar -> baja automática)
CREATE OR REPLACE FUNCTION public.procesar_vigencia_mensual()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bajas  jsonb;
  v_avisos jsonb;
BEGIN
  -- 1. Baja automática tras 5 días calendario desde el aviso sin confirmación
  WITH vencidas AS (
    SELECT u.id, u.codigo, u.titulo, p.correo
      FROM public.unidad u
      JOIN public.inmueble i ON i.id = u.inmueble_id
      JOIN public.proveedor p ON p.id = i.proveedor_id
     WHERE u.estado = 'aprobada'
       AND u.aviso_vigencia_enviado_en IS NOT NULL
       AND u.aviso_vigencia_enviado_en <= now() - interval '5 days'
  ),
  insert_bajas AS (
    INSERT INTO public.baja (unidad_id, motivo, comentario)
    SELECT id, 'retirada'::public.motivo_baja,
           'Baja automática por falta de confirmación de vigencia (5 días tras recordatorio mensual)'
      FROM vencidas
    RETURNING unidad_id
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('codigo', v.codigo, 'titulo', v.titulo, 'correo', v.correo)), '[]'::jsonb)
    INTO v_bajas
    FROM vencidas v;

  -- 2. Marcar aviso mensual a unidades aprobadas con >= 30 días sin confirmar
  WITH por_avisar AS (
    UPDATE public.unidad u
       SET aviso_vigencia_enviado_en = now()
      FROM public.inmueble i, public.proveedor p
     WHERE u.inmueble_id = i.id
       AND i.proveedor_id = p.id
       AND u.estado = 'aprobada'
       AND u.aviso_vigencia_enviado_en IS NULL
       AND u.fecha_ultima_confirmacion <= now() - interval '30 days'
    RETURNING u.codigo, u.titulo, p.correo
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('codigo', codigo, 'titulo', titulo, 'correo', correo)), '[]'::jsonb)
    INTO v_avisos
    FROM por_avisar;

  RETURN jsonb_build_object(
    'ok', true,
    'bajas_automaticas', v_bajas,
    'avisos_mensuales', v_avisos
  );
END;
$$;

-- Solo service_role (Edge Function / cron autenticado) o admin puede invocar procesar_vigencia_mensual
REVOKE ALL ON FUNCTION public.procesar_vigencia_mensual() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.procesar_vigencia_mensual() TO service_role;
