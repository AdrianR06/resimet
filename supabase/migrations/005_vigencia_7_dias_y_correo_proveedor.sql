-- =============================================================================
-- RESIMET UNIMET — Migración 005: Plazo de gracia de 7 días y validación con
-- correo registrado en Actualizar Residencia / Confirmar Vigencia
--
-- Idempotente y alineada con la especificación aprobada por DDBE (Cláusula 4)
-- y la decisión de seguridad del 07/12/2026:
--   1. Unifica el plazo de gracia de vigencia mensual a 7 días calendario
--      (Día 30 -> aviso mensual; Día 37 sin respuesta -> baja automática).
--   2. Endurece las RPCs de autogestión de proveedores para exigir validación
--      combinada: Código RES-XXX + Cédula/RIF + Correo registrado (igual que
--      registrar_baja_proveedor), retirando las firmas previas sin correo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. ACTUALIZAR VIGENCIA MENSUAL A 30 DÍAS + 7 DÍAS DE GRACIA
-- -----------------------------------------------------------------------------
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
  -- 1. Baja automática tras 7 días calendario desde el aviso sin confirmación
  WITH vencidas AS (
    SELECT u.id, u.codigo, u.titulo, p.correo
      FROM public.unidad u
      JOIN public.inmueble i ON i.id = u.inmueble_id
      JOIN public.proveedor p ON p.id = i.proveedor_id
     WHERE u.estado = 'aprobada'
       AND u.aviso_vigencia_enviado_en IS NOT NULL
       AND u.aviso_vigencia_enviado_en <= now() - interval '7 days'
  ),
  insert_bajas AS (
    INSERT INTO public.baja (unidad_id, motivo, comentario)
    SELECT id, 'retirada'::public.motivo_baja,
           'Baja automática por falta de confirmación de vigencia (7 días tras recordatorio mensual)'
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

REVOKE ALL ON FUNCTION public.procesar_vigencia_mensual() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.procesar_vigencia_mensual() TO service_role;

-- -----------------------------------------------------------------------------
-- 2. ENDURECER AUTOGESTIÓN DE PROVEEDORES: CÓDIGO + CÉDULA/RIF + CORREO
-- -----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.consultar_residencia_proveedor(varchar, char, varchar);
DROP FUNCTION IF EXISTS public.confirmar_vigencia_proveedor(varchar, char, varchar);
DROP FUNCTION IF EXISTS public.solicitar_actualizacion_proveedor(varchar, char, varchar, jsonb);

CREATE OR REPLACE FUNCTION public.consultar_residencia_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar,
  p_correo         varchar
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
  IF p_correo IS NULL OR length(trim(p_correo)) = 0 THEN
    RAISE EXCEPTION 'Ingresa el correo electrónico con el que registraste tu residencia';
  END IF;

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
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g')
     AND lower(trim(p.correo)) = lower(trim(p_correo));

  IF v_res IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código, documento y correo';
  END IF;

  RETURN v_res;
END;
$$;

GRANT EXECUTE ON FUNCTION public.consultar_residencia_proveedor(varchar, char, varchar, varchar) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.confirmar_vigencia_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar,
  p_correo         varchar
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
  IF p_correo IS NULL OR length(trim(p_correo)) = 0 THEN
    RAISE EXCEPTION 'Ingresa el correo electrónico con el que registraste tu residencia';
  END IF;

  SELECT u.id, u.estado
    INTO v_unidad_id, v_estado
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
   WHERE upper(u.codigo) = upper(trim(p_codigo))
     AND p.tipo_documento = upper(trim(p_tipo_documento))::char(1)
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g')
     AND lower(trim(p.correo)) = lower(trim(p_correo));

  IF v_unidad_id IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código, documento y correo';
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

GRANT EXECUTE ON FUNCTION public.confirmar_vigencia_proveedor(varchar, char, varchar, varchar) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.solicitar_actualizacion_proveedor(
  p_codigo         varchar,
  p_tipo_documento char(1),
  p_documento      varchar,
  p_correo         varchar,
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
  IF p_correo IS NULL OR length(trim(p_correo)) = 0 THEN
    RAISE EXCEPTION 'Ingresa el correo electrónico con el que registraste tu residencia';
  END IF;

  SELECT u.id, u.estado
    INTO v_unidad_id, v_estado
    FROM public.unidad u
    JOIN public.inmueble i ON i.id = u.inmueble_id
    JOIN public.proveedor p ON p.id = i.proveedor_id
   WHERE upper(u.codigo) = upper(trim(p_codigo))
     AND p.tipo_documento = upper(trim(p_tipo_documento))::char(1)
     AND p.documento = regexp_replace(trim(p_documento), '[.\-\s]', '', 'g')
     AND lower(trim(p.correo)) = lower(trim(p_correo));

  IF v_unidad_id IS NULL THEN
    RAISE EXCEPTION 'No encontramos ninguna residencia que coincida con ese código, documento y correo';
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

GRANT EXECUTE ON FUNCTION public.solicitar_actualizacion_proveedor(varchar, char, varchar, varchar, jsonb) TO anon, authenticated;
