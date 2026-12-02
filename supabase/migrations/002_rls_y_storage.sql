-- =============================================================================
-- RESIMET UNIMET — Migración 002: Row Level Security (RLS) y Storage
-- Reglas de acceso por rol:
--   - Anónimo: solo lee catálogos y unidades aprobadas (cero datos personales).
--              Envía mensajes de contacto y postulaciones/bajas mediante RPC.
--   - Estudiante (autenticado): lee y edita solo su propio perfil, favoritos,
--              consultas, solicitudes de búsqueda y reportes.
--   - Administrador (tabla `administrador`): acceso completo.
-- =============================================================================

-- Funciones auxiliares para evitar recursión en políticas RLS
CREATE OR REPLACE FUNCTION public.es_administrador()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.administrador WHERE id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.es_estudiante()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.estudiante WHERE id = auth.uid()
  );
$$;

-- -----------------------------------------------------------------------------
-- 1. ACTIVAR RLS EN LAS 25 TABLAS
-- -----------------------------------------------------------------------------

ALTER TABLE public.zona                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicio                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comodidad                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forma_pago                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programa                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proveedor                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.persona_natural            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizacion               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inmueble                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inmueble_servicio          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inmueble_forma_pago        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidad                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidad_comodidad           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.imagen                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.baja                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.administrador              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estudiante                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estudiante_programa        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidad_favorita            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consulta                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitud_busqueda         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitud_tipo_alojamiento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reporte                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensaje_contacto           ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 2. POLÍTICAS PARA CATÁLOGOS (lectura pública, escritura solo admin)
-- -----------------------------------------------------------------------------

CREATE POLICY "zona_lectura_publica" ON public.zona FOR SELECT USING (true);
CREATE POLICY "zona_admin_total" ON public.zona FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "servicio_lectura_publica" ON public.servicio FOR SELECT USING (true);
CREATE POLICY "servicio_admin_total" ON public.servicio FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "comodidad_lectura_publica" ON public.comodidad FOR SELECT USING (true);
CREATE POLICY "comodidad_admin_total" ON public.comodidad FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "forma_pago_lectura_publica" ON public.forma_pago FOR SELECT USING (true);
CREATE POLICY "forma_pago_admin_total" ON public.forma_pago FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "programa_lectura_publica" ON public.programa FOR SELECT USING (true);
CREATE POLICY "programa_admin_total" ON public.programa FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- -----------------------------------------------------------------------------
-- 3. POLÍTICAS DE OFERTA (catálogo público solo ve unidades aprobadas)
-- -----------------------------------------------------------------------------

-- Proveedor y sus subtipos: NUNCA visibles para público ni estudiantes (datos sensibles)
CREATE POLICY "proveedor_admin_total" ON public.proveedor
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "persona_natural_admin_total" ON public.persona_natural
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "organizacion_admin_total" ON public.organizacion
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- Unidad: lectura pública únicamente cuando estado = 'aprobada'
CREATE POLICY "unidad_lectura_aprobada" ON public.unidad
  FOR SELECT USING (estado = 'aprobada' OR public.es_administrador());

CREATE POLICY "unidad_admin_escritura" ON public.unidad
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- Inmueble: lectura pública solo si tiene al menos una unidad aprobada
CREATE POLICY "inmueble_lectura_con_unidad_aprobada" ON public.inmueble
  FOR SELECT USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.unidad u
       WHERE u.inmueble_id = inmueble.id
         AND u.estado = 'aprobada'
    )
  );

CREATE POLICY "inmueble_admin_escritura" ON public.inmueble
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "inmueble_servicio_lectura_publica" ON public.inmueble_servicio
  FOR SELECT USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.unidad u
       WHERE u.inmueble_id = inmueble_servicio.inmueble_id
         AND u.estado = 'aprobada'
    )
  );
CREATE POLICY "inmueble_servicio_admin_escritura" ON public.inmueble_servicio
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "inmueble_forma_pago_lectura_publica" ON public.inmueble_forma_pago
  FOR SELECT USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.unidad u
       WHERE u.inmueble_id = inmueble_forma_pago.inmueble_id
         AND u.estado = 'aprobada'
    )
  );
CREATE POLICY "inmueble_forma_pago_admin_escritura" ON public.inmueble_forma_pago
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "unidad_comodidad_lectura_publica" ON public.unidad_comodidad
  FOR SELECT USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.unidad u
       WHERE u.id = unidad_comodidad.unidad_id
         AND u.estado = 'aprobada'
    )
  );
CREATE POLICY "unidad_comodidad_admin_escritura" ON public.unidad_comodidad
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "imagen_lectura_publica" ON public.imagen
  FOR SELECT USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.unidad u
       WHERE u.id = imagen.unidad_id
         AND u.estado = 'aprobada'
    )
  );
CREATE POLICY "imagen_admin_escritura" ON public.imagen
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- Historial de bajas y revisiones: solo administradores (baja pública entra por RPC)
CREATE POLICY "baja_admin_total" ON public.baja
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "administrador_lectura_propia" ON public.administrador
  FOR SELECT USING (id = auth.uid() OR public.es_administrador());

CREATE POLICY "revision_admin_total" ON public.revision
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- -----------------------------------------------------------------------------
-- 4. POLÍTICAS DE ESTUDIANTES (cada estudiante ve y edita solo lo suyo)
-- -----------------------------------------------------------------------------

CREATE POLICY "estudiante_lectura_propia" ON public.estudiante
  FOR SELECT USING (id = auth.uid() OR public.es_administrador());

-- Al registrarse, un estudiante solo puede crear su propia fila con verificado = false
-- (o true automático únicamente si su correo en JWT termina en @correo.unimet.edu.ve)
CREATE POLICY "estudiante_insert_propio" ON public.estudiante
  FOR INSERT WITH CHECK (
    id = auth.uid()
    AND (
      verificado = false
      OR lower(COALESCE(auth.jwt() ->> 'email', '')) LIKE '%@correo.unimet.edu.ve'
    )
  );

CREATE POLICY "estudiante_update_propio" ON public.estudiante
  FOR UPDATE
  USING (id = auth.uid() OR public.es_administrador())
  WITH CHECK (
    public.es_administrador()
    OR (
      id = auth.uid()
      AND verificado = (SELECT e.verificado FROM public.estudiante e WHERE e.id = auth.uid())
    )
  );

CREATE POLICY "estudiante_programa_propio" ON public.estudiante_programa
  FOR ALL
  USING (estudiante_id = auth.uid() OR public.es_administrador())
  WITH CHECK (estudiante_id = auth.uid() OR public.es_administrador());

CREATE POLICY "unidad_favorita_propia" ON public.unidad_favorita
  FOR ALL
  USING (estudiante_id = auth.uid() OR public.es_administrador())
  WITH CHECK (estudiante_id = auth.uid() OR public.es_administrador());

CREATE POLICY "consulta_lectura_propia" ON public.consulta
  FOR SELECT USING (estudiante_id = auth.uid() OR public.es_administrador());
CREATE POLICY "consulta_insert_propia" ON public.consulta
  FOR INSERT WITH CHECK (estudiante_id = auth.uid() AND estado = 'nuevo');
CREATE POLICY "consulta_admin_update" ON public.consulta
  FOR UPDATE USING (public.es_administrador()) WITH CHECK (public.es_administrador());

CREATE POLICY "solicitud_busqueda_propia" ON public.solicitud_busqueda
  FOR ALL
  USING (estudiante_id = auth.uid() OR public.es_administrador())
  WITH CHECK (estudiante_id = auth.uid() OR public.es_administrador());

CREATE POLICY "solicitud_tipo_alojamiento_propia" ON public.solicitud_tipo_alojamiento
  FOR ALL
  USING (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.solicitud_busqueda s
       WHERE s.id = solicitud_tipo_alojamiento.solicitud_id
         AND s.estudiante_id = auth.uid()
    )
  )
  WITH CHECK (
    public.es_administrador()
    OR EXISTS (
      SELECT 1 FROM public.solicitud_busqueda s
       WHERE s.id = solicitud_tipo_alojamiento.solicitud_id
         AND s.estudiante_id = auth.uid()
    )
  );

CREATE POLICY "reporte_lectura_propia" ON public.reporte
  FOR SELECT USING (estudiante_id = auth.uid() OR public.es_administrador());
CREATE POLICY "reporte_insert_propio" ON public.reporte
  FOR INSERT WITH CHECK (estudiante_id = auth.uid() AND estado = 'nuevo');
CREATE POLICY "reporte_admin_update" ON public.reporte
  FOR UPDATE USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- -----------------------------------------------------------------------------
-- 5. CONTACTO GENERAL (cualquiera inserta; solo DDBE lee y gestiona)
-- -----------------------------------------------------------------------------

CREATE POLICY "mensaje_contacto_insert_publico" ON public.mensaje_contacto
  FOR INSERT WITH CHECK (estado = 'nuevo');

CREATE POLICY "mensaje_contacto_admin_total" ON public.mensaje_contacto
  FOR ALL USING (public.es_administrador()) WITH CHECK (public.es_administrador());

-- -----------------------------------------------------------------------------
-- 6. PERMISOS DE EJECUCIÓN EN FUNCIONES RPC
-- -----------------------------------------------------------------------------

GRANT EXECUTE ON FUNCTION public.postular_residencia(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_baja_proveedor(varchar, char, varchar, varchar, public.motivo_baja, boolean, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.obtener_foto_proveedor_unidad(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.republicar_unidad(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. BUCKETS DE STORAGE (imágenes de residencias vs. fotos de proveedores)
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('imagenes-unidades', 'imagenes-unidades', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('fotos-proveedores', 'fotos-proveedores', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Lectura pública de imágenes de unidades
CREATE POLICY "storage_imagenes_unidades_lectura" ON storage.objects
  FOR SELECT USING (bucket_id = 'imagenes-unidades');

-- Subida durante postulación (anon o authenticated) y gestión total por admin
CREATE POLICY "storage_imagenes_unidades_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'imagenes-unidades');

CREATE POLICY "storage_imagenes_unidades_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'imagenes-unidades' AND public.es_administrador());

-- Fotos de proveedores: solo visibles con sesión iniciada; subida permitida en postulación
CREATE POLICY "storage_fotos_proveedores_lectura_auth" ON storage.objects
  FOR SELECT USING (bucket_id = 'fotos-proveedores' AND auth.uid() IS NOT NULL);

CREATE POLICY "storage_fotos_proveedores_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'fotos-proveedores');

CREATE POLICY "storage_fotos_proveedores_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'fotos-proveedores' AND public.es_administrador());
