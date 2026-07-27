import { OptimizedImage } from '@/components/ui/OptimizedImage';

const THUMB_FRAME =
  'absolute inset-0 h-full w-full rounded-sm border border-slate-200/90 bg-white shadow-xl object-contain object-top';

export function MarketingDocumentThumb({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <OptimizedImage
      src={src}
      alt={alt}
      className={[THUMB_FRAME, className].filter(Boolean).join(' ')}
      loading="lazy"
      draggable={false}
    />
  );
}
