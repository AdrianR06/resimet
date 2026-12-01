const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12 MB antes de comprimir

/**
 * Comprime y redimensiona una imagen en el navegador usando <canvas> nativo
 * antes de subirla a Supabase Storage (ahorra ~85–95% del peso original).
 */
export async function compressImageFile(file, { maxDimension = 1280, quality = 0.8 } = {}) {
  if (!file || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Formato no permitido. Usa únicamente imágenes JPG, PNG o WebP.');
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('La imagen supera el límite de 12 MB antes de comprimir.');
  }

  const bitmapUrl = URL.createObjectURL(file);

  try {
    const img = await loadImage(bitmapUrl);
    const { width, height } = fitDimensions(img.naturalWidth, img.naturalHeight, maxDimension);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el lienzo para comprimir la imagen.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Preferimos WebP por mejor relación peso/calidad; si el navegador no soporta codificar WebP, cae a JPEG.
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let contentType = 'image/webp';
    let extension = 'webp';

    if (!blob || blob.type !== 'image/webp') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      contentType = 'image/jpeg';
      extension = 'jpg';
    }

    if (!blob) {
      throw new Error('No se pudo comprimir la imagen seleccionada.');
    }

    return { blob, contentType, extension };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    img.src = src;
  });
}

function fitDimensions(origWidth, origHeight, maxDimension) {
  if (origWidth <= maxDimension && origHeight <= maxDimension) {
    return { width: origWidth, height: origHeight };
  }

  const ratio = Math.min(maxDimension / origWidth, maxDimension / origHeight);
  return {
    width: Math.max(1, Math.round(origWidth * ratio)),
    height: Math.max(1, Math.round(origHeight * ratio)),
  };
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}
