// Opciones sincronizadas 1-a-1 con los tipos ENUM de supabase/migrations/001_schema_inicial.sql

export const TIPOS_INMUEBLE = [
  { value: 'apartamento', label: 'Apartamento' },
  { value: 'casa', label: 'Casa' },
  { value: 'quinta', label: 'Quinta' },
  { value: 'anexo', label: 'Anexo' },
  { value: 'residencia_estudiantil', label: 'Residencia estudiantil' },
];

export const ROLES_RESPONSABLE = [
  { value: 'propietario', label: 'Propietario(a)' },
  { value: 'encargado', label: 'Encargado(a)' },
  { value: 'administrador', label: 'Administrador(a)' },
];

export const NACIONALIDADES = [
  { value: 'venezolana', label: 'Venezolana' },
  { value: 'extranjera', label: 'Extranjera' },
];

export const TIPOS_UNIDAD = [
  { value: 'habitacion_individual', label: 'Habitación individual' },
  { value: 'habitacion_compartida', label: 'Habitación compartida' },
  { value: 'anexo', label: 'Anexo completo' },
  { value: 'apartamento', label: 'Apartamento completo' },
  { value: 'casa', label: 'Casa completa' },
];

export const SEXOS_ACEPTADOS = [
  { value: 'indistinto', label: 'Indistinto' },
  { value: 'femenino', label: 'Solo femenino' },
  { value: 'masculino', label: 'Solo masculino' },
];

export const ESTADO_INICIAL_PROVEEDOR = {
  tipo_proveedor: 'N',
  tipo_documento: 'V',
  documento: '',
  correo: '',
  telefono_movil: '',
  telefono_local: '',
  // Documento de identidad obligatorio (cédula o RIF — privado, solo administradores DDBE/RESIMET)
  documento_identidad_archivo: null,
  documento_identidad_preview: '',
  documento_identidad_nombre: '',
  // Persona natural ('N')
  nombres: '',
  apellidos: '',
  nacionalidad: 'venezolana',
  // Organización ('O')
  razon_social: '',
  persona_contacto: '',
};

export const ESTADO_INICIAL_INMUEBLE = {
  zona_id: '',
  tipo_inmueble: 'apartamento',
  direccion: '',
  punto_referencia: '',
  responsable_reside: true,
  rol_responsable: 'propietario',
  politicas_convivencia: '',
  problemas_servicios: '',
  otras_formas_pago: '',
  servicio_ids: [],
  forma_pago_ids: [],
};

export function crearUnidadInicial() {
  return {
    localId: crypto.randomUUID(),
    titulo: '',
    tipo_unidad: 'habitacion_individual',
    descripcion: '',
    capacidad: '1',
    bano_privado: false,
    sexo_aceptado: 'indistinto',
    precio_mensual: '',
    meses_deposito: '1',
    meses_adelantados: '1',
    duracion_contrato_meses: '6',
    disponible_desde: '',
    comodidad_ids: [],
    fotos: [], // [{ id, file, preview, es_portada }]
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s()-]{6,18}$/;

export function validarPasoProveedor(proveedor) {
  const errores = {};
  const docLimpio = proveedor.documento.replace(/[.\-\s]/g, '');

  if (proveedor.tipo_proveedor === 'N') {
    if (!['V', 'E'].includes(proveedor.tipo_documento)) {
      errores.tipo_documento = 'Para persona natural el documento debe ser V o E.';
    }
    if (!/^\d{6,9}$/.test(docLimpio)) {
      errores.documento = 'Ingresa una cédula válida (6 a 9 dígitos sin puntos).';
    }
    if (!proveedor.nombres.trim()) {
      errores.nombres = 'Ingresa tus nombres.';
    }
    if (!proveedor.apellidos.trim()) {
      errores.apellidos = 'Ingresa tus apellidos.';
    }
  } else {
    if (!['J', 'G'].includes(proveedor.tipo_documento)) {
      errores.tipo_documento = 'Para organización el RIF debe comenzar con J o G.';
    }
    if (!/^\d{8,10}$/.test(docLimpio)) {
      errores.documento = 'Ingresa un RIF válido (8 a 10 dígitos sin guiones).';
    }
    if (!proveedor.razon_social.trim()) {
      errores.razon_social = 'Ingresa la razón social de la organización.';
    }
    if (!proveedor.persona_contacto.trim()) {
      errores.persona_contacto = 'Ingresa el nombre de la persona de contacto.';
    }
  }

  if (!proveedor.documento_identidad_archivo) {
    errores.documento_identidad_archivo =
      'Adjunta una foto o PDF legible de tu documento de identidad (cédula o RIF). Solo lo ven los administradores de RESIMET.';
  }

  if (!EMAIL_REGEX.test(proveedor.correo.trim())) {
    errores.correo = 'Ingresa un correo electrónico válido.';
  }

  if (!PHONE_REGEX.test(proveedor.telefono_movil.trim())) {
    errores.telefono_movil = 'Ingresa un teléfono móvil válido (ej. 0414-1234567).';
  }

  if (proveedor.telefono_local.trim() && !PHONE_REGEX.test(proveedor.telefono_local.trim())) {
    errores.telefono_local = 'El teléfono local no tiene un formato válido.';
  }

  return errores;
}

export function validarPasoInmueble(inmueble) {
  const errores = {};

  if (!inmueble.zona_id) {
    errores.zona_id = 'Selecciona la zona donde se ubica el inmueble.';
  }
  if (!inmueble.direccion.trim() || inmueble.direccion.trim().length < 10) {
    errores.direccion = 'Describe la dirección del inmueble (al menos 10 caracteres).';
  }
  if (!inmueble.punto_referencia.trim()) {
    errores.punto_referencia = 'Indica un punto de referencia cercano.';
  }
  if (inmueble.forma_pago_ids.length === 0) {
    errores.forma_pago_ids = 'Selecciona al menos una forma de pago aceptada.';
  }

  return errores;
}

export function validarPasoUnidades(unidades) {
  const erroresPorUnidad = {};

  unidades.forEach((u, index) => {
    const err = {};

    if (!u.titulo.trim() || u.titulo.trim().length < 8) {
      err.titulo = 'Escribe un título descriptivo (mínimo 8 caracteres).';
    }

    const precio = Number(u.precio_mensual);
    if (!u.precio_mensual || Number.isNaN(precio) || precio <= 0) {
      err.precio_mensual = 'Ingresa un canon mensual válido mayor a 0 USD.';
    }

    const capacidad = Number(u.capacidad);
    if (!Number.isInteger(capacidad) || capacidad < 1 || capacidad > 10) {
      err.capacidad = 'La capacidad debe ser un número entero entre 1 y 10.';
    }

    const deposito = Number(u.meses_deposito);
    if (u.meses_deposito === '' || Number.isNaN(deposito) || deposito < 0 || deposito > 12) {
      err.meses_deposito = 'Ingresa entre 0 y 12 meses de depósito.';
    }

    const adelantados = Number(u.meses_adelantados);
    if (
      u.meses_adelantados === '' ||
      Number.isNaN(adelantados) ||
      adelantados < 0 ||
      adelantados > 12
    ) {
      err.meses_adelantados = 'Ingresa entre 0 y 12 meses adelantados.';
    }

    if (u.duracion_contrato_meses !== '') {
      const duracion = Number(u.duracion_contrato_meses);
      if (!Number.isInteger(duracion) || duracion < 1 || duracion > 36) {
        err.duracion_contrato_meses = 'Duración válida: 1 a 36 meses (o déjalo vacío).';
      }
    }

    if (u.fotos.length === 0) {
      err.fotos = 'Agrega al menos 1 fotografía de esta unidad (máximo 5).';
    }

    if (Object.keys(err).length > 0) {
      erroresPorUnidad[index] = err;
    }
  });

  return erroresPorUnidad;
}
