-- =============================================================================
-- RESIMET UNIMET — Migración 003: Catálogos base + datos semilla 100% FICTICIOS
-- Seguro para repositorio público: NO contiene cédulas, teléfonos ni datos reales.
-- Pensado para desarrollar y demostrar el catálogo público con filtros y fichas.
-- =============================================================================

-- 1. Zonas frecuentes cercanas a la UNIMET
INSERT INTO public.zona (nombre, parroquia, municipio, estado) VALUES
  ('Terrazas del Ávila', 'Petare', 'Sucre', 'Miranda'),
  ('La Urbina', 'Petare', 'Sucre', 'Miranda'),
  ('Los Dos Caminos', 'Leoncio Martínez', 'Sucre', 'Miranda'),
  ('Los Cortijos', 'Leoncio Martínez', 'Sucre', 'Miranda'),
  ('El Marqués', 'Petare', 'Sucre', 'Miranda'),
  ('Sebucán', 'Leoncio Martínez', 'Sucre', 'Miranda'),
  ('Los Palos Grandes', 'Chacao', 'Chacao', 'Miranda'),
  ('Altamira', 'Chacao', 'Chacao', 'Miranda'),
  ('Chacao', 'Chacao', 'Chacao', 'Miranda'),
  ('Boleíta', 'Leoncio Martínez', 'Sucre', 'Miranda'),
  ('Parque Caiza', 'Caucagüita', 'Sucre', 'Miranda'),
  ('Santa Eduvigis', 'Leoncio Martínez', 'Sucre', 'Miranda')
ON CONFLICT (nombre, municipio) DO NOTHING;

-- 2. Servicios del inmueble (compartidos por todos los residentes)
INSERT INTO public.servicio (nombre) VALUES
  ('Wi-Fi fibra óptica'),
  ('Agua constante / tanque'),
  ('Planta eléctrica'),
  ('Cocina compartida'),
  ('Lavandería'),
  ('Estacionamiento'),
  ('Vigilancia 24/7'),
  ('Área de estudio común'),
  ('Gas directo'),
  ('Transporte cercano a UNIMET')
ON CONFLICT (nombre) DO NOTHING;

-- 3. Comodidades de la unidad (extras propios de cada habitación/anexo)
INSERT INTO public.comodidad (nombre) VALUES
  ('Aire acondicionado'),
  ('Escritorio y silla de estudio'),
  ('Clóset privado'),
  ('Cama con lencería'),
  ('Nevera ejecutiva'),
  ('Televisor'),
  ('Balcón'),
  ('Limpieza semanal incluida'),
  ('Entrada independiente'),
  ('Calentador de agua')
ON CONFLICT (nombre) DO NOTHING;

-- 4. Formas de pago
INSERT INTO public.forma_pago (nombre) VALUES
  ('Efectivo (USD)'),
  ('Zelle'),
  ('Pago Móvil'),
  ('Transferencia bancaria nacional'),
  ('Binance / USDT'),
  ('Transferencia bancaria internacional')
ON CONFLICT (nombre) DO NOTHING;

-- 5. Programas académicos UNIMET
INSERT INTO public.programa (nombre, nivel) VALUES
  ('Ingeniería de Sistemas', 'pregrado'),
  ('Ingeniería Civil', 'pregrado'),
  ('Ingeniería Mecánica', 'pregrado'),
  ('Ingeniería Química', 'pregrado'),
  ('Ingeniería de Producción', 'pregrado'),
  ('Ingeniería Eléctrica', 'pregrado'),
  ('Ciencias Administrativas', 'pregrado'),
  ('Economía Empresarial', 'pregrado'),
  ('Contaduría Pública', 'pregrado'),
  ('Derecho', 'pregrado'),
  ('Estudios Liberales', 'pregrado'),
  ('Psicología', 'pregrado'),
  ('Idiomas Modernos', 'pregrado'),
  ('Educación', 'pregrado'),
  ('Matemáticas Industriales', 'pregrado'),
  ('Maestría en Administración (MBA)', 'postgrado'),
  ('Especialización en Gerencia de Proyectos', 'postgrado')
ON CONFLICT (nombre, nivel) DO NOTHING;

-- 6. Seis residencias 100% FICTICIAS aprobadas para pruebas y demo del catálogo
--    (idempotente: solo inserta si todavía no hay unidades cargadas)
DO $$
DECLARE
  v_prov1 uuid;
  v_prov2 uuid;
  v_prov3 uuid;
  v_prov4 uuid;
  v_inm1  uuid;
  v_inm2  uuid;
  v_inm3  uuid;
  v_inm4  uuid;
  v_u1    uuid;
  v_u2    uuid;
  v_u3    uuid;
  v_u4    uuid;
  v_u5    uuid;
  v_u6    uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.unidad LIMIT 1) THEN
    RETURN;
  END IF;

  -- Proveedores ficticios (3 personas naturales + 1 organización)
  INSERT INTO public.proveedor (tipo_proveedor, tipo_documento, documento, correo, telefono_movil)
  VALUES ('N', 'V', '00000001', 'demo.terrazas@example.com', '0414-0000001')
  RETURNING id INTO v_prov1;
  INSERT INTO public.persona_natural (proveedor_id, tipo_proveedor, nombres, apellidos, nacionalidad, foto_consentimiento)
  VALUES (v_prov1, 'N', 'María Elena', 'Demostración', 'venezolana', false);

  INSERT INTO public.proveedor (tipo_proveedor, tipo_documento, documento, correo, telefono_movil)
  VALUES ('O', 'J', '000000020', 'demo.residencias@example.com', '0412-0000002')
  RETURNING id INTO v_prov2;
  INSERT INTO public.organizacion (proveedor_id, tipo_proveedor, razon_social, persona_contacto)
  VALUES (v_prov2, 'O', 'Residencias Ávila Demo C.A.', 'Carlos Prueba');

  INSERT INTO public.proveedor (tipo_proveedor, tipo_documento, documento, correo, telefono_movil)
  VALUES ('N', 'V', '00000003', 'demo.chacao@example.com', '0424-0000003')
  RETURNING id INTO v_prov3;
  INSERT INTO public.persona_natural (proveedor_id, tipo_proveedor, nombres, apellidos, nacionalidad, foto_consentimiento)
  VALUES (v_prov3, 'N', 'José Antonio', 'Ejemplo', 'venezolana', false);

  INSERT INTO public.proveedor (tipo_proveedor, tipo_documento, documento, correo, telefono_movil)
  VALUES ('N', 'E', '00000004', 'demo.urbina@example.com', '0416-0000004')
  RETURNING id INTO v_prov4;
  INSERT INTO public.persona_natural (proveedor_id, tipo_proveedor, nombres, apellidos, nacionalidad, foto_consentimiento)
  VALUES (v_prov4, 'N', 'Lucía Fernanda', 'Muestra', 'extranjera', false);

  -- Inmueble 1: Terrazas del Ávila (2 habitaciones en la misma casa)
  INSERT INTO public.inmueble (
    proveedor_id, zona_id, tipo_inmueble, direccion, punto_referencia,
    latitud, longitud, responsable_reside, rol_responsable, politicas_convivencia
  )
  VALUES (
    v_prov1,
    (SELECT id FROM public.zona WHERE nombre = 'Terrazas del Ávila' LIMIT 1),
    'apartamento',
    'Urb. Terrazas del Ávila, Residencias Demo (dirección ficticia)',
    'A 5 minutos de la entrada principal de la UNIMET',
    10.501500, -66.788200, true, 'propietario',
    'Ambiente tranquilo de estudio. No se permiten fiestas ni mascotas. Visitas diurnas con aviso previo.'
  )
  RETURNING id INTO v_inm1;

  -- Inmueble 2: Los Dos Caminos (Organización con 2 unidades)
  INSERT INTO public.inmueble (
    proveedor_id, zona_id, tipo_inmueble, direccion, punto_referencia,
    latitud, longitud, responsable_reside, rol_responsable, politicas_convivencia
  )
  VALUES (
    v_prov2,
    (SELECT id FROM public.zona WHERE nombre = 'Los Dos Caminos' LIMIT 1),
    'residencia_estudiantil',
    'Av. Principal de Los Dos Caminos, Edif. Ávila Demo (dirección ficticia)',
    'A dos cuadras del Metro Los Dos Caminos',
    10.493200, -66.832100, true, 'administrador',
    'Normas de convivencia estudiantil firmadas al ingreso. Silencio después de las 10:00 p. m.'
  )
  RETURNING id INTO v_inm2;

  -- Inmueble 3: Los Palos Grandes (Anexo independiente)
  INSERT INTO public.inmueble (
    proveedor_id, zona_id, tipo_inmueble, direccion, punto_referencia,
    latitud, longitud, responsable_reside, rol_responsable, politicas_convivencia
  )
  VALUES (
    v_prov3,
    (SELECT id FROM public.zona WHERE nombre = 'Los Palos Grandes' LIMIT 1),
    'anexo',
    '4ta Avenida de Los Palos Grandes, Quinta Demo (dirección ficticia)',
    'Cerca de Plaza Los Palos Grandes y paradas hacia la autopista',
    10.498100, -66.843400, true, 'propietario',
    'Entrada independiente. Respeto a los espacios comunes y mantenimiento básico del anexo.'
  )
  RETURNING id INTO v_inm3;

  -- Inmueble 4: La Urbina (Apartamento completo compartido)
  INSERT INTO public.inmueble (
    proveedor_id, zona_id, tipo_inmueble, direccion, punto_referencia,
    latitud, longitud, responsable_reside, rol_responsable, politicas_convivencia
  )
  VALUES (
    v_prov4,
    (SELECT id FROM public.zona WHERE nombre = 'La Urbina' LIMIT 1),
    'apartamento',
    'Calle 7 de La Urbina, Res. Horizonte Demo (dirección ficticia)',
    'A 8 minutos en carro o transporte directo hacia la UNIMET',
    10.489800, -66.803500, false, 'encargado',
    'Ideal para grupo de 2 estudiantes UNIMET. Condominio incluido en el canon.'
  )
  RETURNING id INTO v_inm4;

  -- Servicios por inmueble
  INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
  SELECT v_inm1, id FROM public.servicio
   WHERE nombre IN ('Wi-Fi fibra óptica', 'Agua constante / tanque', 'Cocina compartida', 'Lavandería', 'Vigilancia 24/7', 'Transporte cercano a UNIMET');

  INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
  SELECT v_inm2, id FROM public.servicio
   WHERE nombre IN ('Wi-Fi fibra óptica', 'Agua constante / tanque', 'Planta eléctrica', 'Cocina compartida', 'Lavandería', 'Vigilancia 24/7', 'Área de estudio común');

  INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
  SELECT v_inm3, id FROM public.servicio
   WHERE nombre IN ('Wi-Fi fibra óptica', 'Agua constante / tanque', 'Estacionamiento', 'Vigilancia 24/7', 'Gas directo');

  INSERT INTO public.inmueble_servicio (inmueble_id, servicio_id)
  SELECT v_inm4, id FROM public.servicio
   WHERE nombre IN ('Wi-Fi fibra óptica', 'Agua constante / tanque', 'Estacionamiento', 'Gas directo', 'Transporte cercano a UNIMET');

  -- Formas de pago por inmueble
  INSERT INTO public.inmueble_forma_pago (inmueble_id, forma_pago_id)
  SELECT i.id, fp.id
    FROM (VALUES (v_inm1), (v_inm2), (v_inm3), (v_inm4)) AS i(id)
    JOIN public.forma_pago fp ON fp.nombre IN ('Efectivo (USD)', 'Zelle', 'Pago Móvil');

  -- 6 Unidades ficticias en estado 'aprobada'
  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm1, 'habitacion_individual',
    'Habitación luminosa con baño privado en Terrazas del Ávila',
    'Habitación amplia y silenciosa ideal para estudiante de ingeniería o ciencias administrativas, a pocos minutos caminando o en bus de la UNIMET.',
    1, true, 'femenino', 280.00, 1, 1, 6, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u1;

  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm1, 'habitacion_individual',
    'Habitación individual estándar con vista al Ávila',
    'Habitación cómoda con escritorio y buena iluminación natural en apartamento familiar tranquilo.',
    1, false, 'femenino', 220.00, 1, 1, 6, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u2;

  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm2, 'habitacion_individual',
    'Suite estudiantil en Residencias Ávila Demo',
    'Residencia diseñada para universitarios con áreas comunes de estudio, planta eléctrica y conexión de alta velocidad.',
    1, true, 'indistinto', 310.00, 1, 1, 12, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u3;

  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm2, 'habitacion_compartida',
    'Habitación doble compartida equipada (por cama)',
    'Dos camas individuales con escritorios separados, clósets independientes y acceso a sala de estudio 24 horas.',
    2, true, 'masculino', 180.00, 1, 1, 6, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u4;

  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm3, 'anexo',
    'Anexo tipo estudio independiente en Los Palos Grandes',
    'Espacio privado completamente amoblado con cocina equipada, entrada independiente y puesto de estacionamiento.',
    1, true, 'indistinto', 420.00, 2, 1, 12, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u5;

  INSERT INTO public.unidad (
    inmueble_id, tipo_unidad, titulo, descripcion, capacidad, bano_privado,
    sexo_aceptado, precio_mensual, meses_deposito, meses_adelantados,
    duracion_contrato_meses, disponible_desde, estado
  ) VALUES (
    v_inm4, 'apartamento',
    'Apartamento de 2 habitaciones en La Urbina (cerca UNIMET)',
    'Apartamento moderno listo para habitar, ideal para dos estudiantes que deseen compartir gastos muy cerca del campus.',
    2, true, 'indistinto', 520.00, 2, 1, 12, CURRENT_DATE, 'aprobada'
  ) RETURNING id INTO v_u6;

  -- Comodidades por unidad
  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u1, id FROM public.comodidad WHERE nombre IN ('Aire acondicionado', 'Escritorio y silla de estudio', 'Clóset privado', 'Cama con lencería');

  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u2, id FROM public.comodidad WHERE nombre IN ('Escritorio y silla de estudio', 'Clóset privado', 'Cama con lencería');

  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u3, id FROM public.comodidad WHERE nombre IN ('Aire acondicionado', 'Escritorio y silla de estudio', 'Nevera ejecutiva', 'Limpieza semanal incluida');

  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u4, id FROM public.comodidad WHERE nombre IN ('Aire acondicionado', 'Escritorio y silla de estudio', 'Clóset privado');

  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u5, id FROM public.comodidad WHERE nombre IN ('Aire acondicionado', 'Entrada independiente', 'Nevera ejecutiva', 'Calentador de agua', 'Televisor');

  INSERT INTO public.unidad_comodidad (unidad_id, comodidad_id)
  SELECT v_u6, id FROM public.comodidad WHERE nombre IN ('Aire acondicionado', 'Balcón', 'Calentador de agua', 'Escritorio y silla de estudio');

  -- Imágenes de demostración libres de derechos (Unsplash)
  INSERT INTO public.imagen (unidad_id, orden, ruta, es_portada) VALUES
    (v_u1, 1, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80', true),
    (v_u1, 2, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', false),
    (v_u2, 1, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1000&q=80', true),
    (v_u3, 1, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80', true),
    (v_u3, 2, 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1000&q=80', false),
    (v_u4, 1, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80', true),
    (v_u5, 1, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80', true),
    (v_u6, 1, 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80', true);
END $$;
