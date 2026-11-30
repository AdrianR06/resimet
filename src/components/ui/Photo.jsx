/*
 * Foto con proporción fija.
 *
 * - Ocupa todo su espacio (object-cover) sin deformarse.
 * - Proporción fija para que las cuadrículas se vean ordenadas: '4/3' (por defecto) o '3/2'.
 * - Carga diferida (loading="lazy") y fondo gris cálido mientras aparece.
 * - Pasa priority cuando la foto está en la primera pantalla (por ejemplo, el hero),
 *   así el navegador la carga de inmediato.
 *
 *   <Photo src={url} alt="Habitación con cama matrimonial y escritorio" />
 */
const RATIOS = {
  '4/3': 'aspect-4/3',
  '3/2': 'aspect-3/2',
  '1/1': 'aspect-square',
};

export default function Photo({
  src,
  srcSet,
  sizes,
  alt,
  ratio = '4/3',
  priority = false,
  rounded = true,
  className = '',
  imgClassName = '',
}) {
  return (
    <div
      className={`relative overflow-hidden bg-surface-strong ${RATIOS[ratio]} ${rounded ? 'rounded-card' : ''} ${className}`}
    >
      {src && (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className={`absolute inset-0 size-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}
