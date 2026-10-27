// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useCallback, useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { MarketingDocumentThumb } from '@/components/marketing/MarketingDocumentThumb';
import { MarketingLightboxImage } from '@/components/marketing/MarketingLightboxImage';
import { MarketingPdfLightboxContent } from '@/components/marketing/MarketingPdfLightboxContent';
import { PreviewLightbox } from '@/components/marketing/PreviewLightbox';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

type PreviewDocument = {
  src: string;
  pdfSrc?: string;
  alt: string;
  label: string;
};

type PreviewFocus = 'system' | 'document' | null;

export function SystemScreenshotPreview({
  src,
  alt,
  label,
  document,
}: {
  src: string;
  alt: string;
  label: string;
  document?: PreviewDocument;
}) {
  const [focus, setFocus] = useState<PreviewFocus>(null);
  const close = useCallback(() => setFocus(null), []);

  return (
    <>
      <div className={`group relative ${document ? 'ml-16 sm:ml-20 lg:ml-24' : ''}`}>
        <button
          type="button"
          onClick={() => setFocus('system')}
          className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
          aria-label={(tr("Ingrandisci ") + (label) + tr(""))}
        >
          <div className="relative overflow-hidden rounded-lg ring-1 ring-slate-200/70 shadow-[0_28px_70px_-20px_rgba(15,23,42,0.45)] transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
            <OptimizedImage
              src={src}
              alt={alt}
              className="w-full h-auto block select-none bg-white"
              loading="lazy"
              draggable={false}
            />
          </div>
          <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100">
            <ZoomIn size={14} />
             {tr("Vedi sistema")} </span>
        </button>

        {document && (
          <button
            type="button"
            onClick={() => setFocus('document')}
            className="absolute z-10 top-1 left-0 w-[46%] max-w-[215px] sm:max-w-[235px] lg:max-w-[255px] -translate-x-[54%] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
            aria-label={(tr("Ingrandisci ") + (document.label) + tr(""))}
          >
            <div className="relative aspect-[210/297]">
              <MarketingDocumentThumb
                src={document.src}
                alt={document.alt}
                className="origin-top-right -rotate-[5deg] transition-all duration-500 ease-out group-hover:-rotate-[7deg] group-hover:-translate-x-1 group-hover:-translate-y-1"
              />
            </div>
            <span className="pointer-events-none absolute -bottom-1 left-1/2 inline-flex -translate-x-1/2 translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100 sm:text-xs">
              <ZoomIn size={13} />
               {tr("Vedi documento")} </span>
          </button>
        )}
      </div>

      {focus === 'system' && (
        <PreviewLightbox title={label} onClose={close}>
          <MarketingLightboxImage src={src} alt={alt} />
        </PreviewLightbox>
      )}

      {focus === 'document' && document && (
        <PreviewLightbox title={document.label} onClose={close} variant={document.pdfSrc ? 'pdf' : 'image'}>
          {document.pdfSrc ? (
            <MarketingPdfLightboxContent pdfSrc={document.pdfSrc} title={document.label} />
          ) : (
            <MarketingLightboxImage src={document.src} alt={document.alt} />
          )}
        </PreviewLightbox>
      )}
    </>
  );
}
