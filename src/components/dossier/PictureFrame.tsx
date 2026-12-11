interface PictureFrameProps {
  src: string;
  webp?: string;
  alt: string;
  width: number;
  height: number;
  loading?: 'lazy' | 'eager';
  className?: string;
  pictureClassName?: string;
}

/**
 * Render a <picture> with an optional WebP source and raster fallback.
 */
export function PictureFrame({
  src,
  webp,
  alt,
  width,
  height,
  loading = 'lazy',
  className = 'w-full h-full object-cover',
  pictureClassName = 'absolute inset-0 block w-full h-full',
}: PictureFrameProps) {
  return (
    <picture className={pictureClassName}>
      {webp && <source srcSet={webp} type="image/webp" />}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        className={className}
      />
    </picture>
  );
}
