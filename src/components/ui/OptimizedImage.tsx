import type { ImgHTMLAttributes } from 'react';

const WEBP_MARKETING_ASSETS = new Set([
  '/Ordini.png',
  '/DDT.png',
  '/DDT2.png',
  '/CentroEmail.png',
  '/InventarioDDT.png',
  '/DDT-Fornitore.png',
  '/Scadenziario.png',
  '/Scadenziario-PDF.png',
]);

function toWebpSrc(src: string): string | null {
  if (!WEBP_MARKETING_ASSETS.has(src)) return null;
  return `${src.slice(0, -4)}.webp`;
}

type OptimizedImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  alt: string;
};

export function OptimizedImage({
  src,
  alt,
  loading = 'lazy',
  decoding = 'async',
  ...props
}: OptimizedImageProps) {
  const webpSrc = toWebpSrc(src);

  if (!webpSrc) {
    return <img src={src} alt={alt} loading={loading} decoding={decoding} {...props} />;
  }

  return (
    <picture>
      <source srcSet={webpSrc} type="image/webp" />
      <img src={src} alt={alt} loading={loading} decoding={decoding} {...props} />
    </picture>
  );
}
