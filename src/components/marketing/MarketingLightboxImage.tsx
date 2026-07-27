import { OptimizedImage } from '@/components/ui/OptimizedImage';

export function MarketingLightboxImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  return (
    <OptimizedImage
      src={src}
      alt={alt}
      className="mx-auto block h-auto max-h-[calc(94vh-5.75rem)] w-auto max-w-full object-contain rounded-lg border border-slate-200 bg-white shadow-sm"
      draggable={false}
    />
  );
}
