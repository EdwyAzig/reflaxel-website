// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useCallback, useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { MarketingDocumentThumb } from '@/components/marketing/MarketingDocumentThumb';
import { MarketingLightboxImage } from '@/components/marketing/MarketingLightboxImage';
import { MarketingPdfLightboxContent } from '@/components/marketing/MarketingPdfLightboxContent';
import { PreviewLightbox } from '@/components/marketing/PreviewLightbox';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

type Screen = {
  src: string;
  label: string;
  alt: string;
};

type Document = {
  src: string;
  pdfSrc?: string;
  label: string;
  alt: string;
};

type Focus = { type: 'screen'; index: number } | { type: 'document' } | null;

export function EmailDdtFlowPreview({
  screens,
  flowSteps,
  documents = [],
}: {
  screens: readonly Screen[];
  flowSteps: readonly string[];
  documents?: readonly Document[];
}) {
  const [active, setActive] = useState(0);
  const [focus, setFocus] = useState<Focus>(null);
  const close = useCallback(() => setFocus(null), []);
  const current = screens[active];
  const supplierDoc = documents[0];

  if (!current) return null;

  return (
    <>
      <div className="space-y-4">
        <p className="text-center text-xs font-medium text-slate-500 sm:text-sm">
          {flowSteps.map((step, index) => (
            <span key={step}>
              {index > 0 && <span className="mx-2 text-slate-300">→</span>}
              <button
                type="button"
                onClick={() => setActive(index === 0 ? 0 : 1)}
                className={`transition-colors hover:text-cyan-700 ${
                  (index === 0 && active === 0) || (index > 0 && active === 1)
                    ? 'text-slate-800'
                    : ''
                }`}
              >
                {step}
              </button>
            </span>
          ))}
        </p>

        <div className="flex rounded-xl bg-slate-100/90 p-1">
          {screens.map((screen, index) => (
            <button
              key={screen.src}
              type="button"
              onClick={() => setActive(index)}
              className={`flex-1 rounded-lg px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                active === index
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {screen.label}
            </button>
          ))}
        </div>

        <div
          className={`group relative ${supplierDoc ? 'pb-20 pl-16 sm:pb-24 sm:pl-20 lg:pb-28 lg:pl-24' : ''}`}
        >
          <button
            type="button"
            onClick={() => setFocus({ type: 'screen', index: active })}
            className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
            aria-label={(tr("Ingrandisci ") + (current.label) + tr(""))}
          >
            <div className="relative overflow-hidden rounded-lg ring-1 ring-slate-200/70 shadow-[0_28px_70px_-20px_rgba(15,23,42,0.45)] transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
              <OptimizedImage
                src={current.src}
                alt={current.alt}
                className="w-full h-auto block select-none bg-white"
                loading="lazy"
                draggable={false}
              />
            </div>
            <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100">
              <ZoomIn size={14} />
               {tr("Vedi sistema")} </span>
          </button>

          {supplierDoc && (
            <button
              type="button"
              onClick={() => setFocus({ type: 'document' })}
              className="absolute left-0 bottom-0 w-[40%] max-w-[190px] sm:max-w-[220px] lg:max-w-[240px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
              aria-label={(tr("Ingrandisci ") + (supplierDoc.label) + tr(""))}
            >
              <div className="relative aspect-[210/297]">
                <MarketingDocumentThumb
                  src={supplierDoc.src}
                  alt={supplierDoc.alt}
                  className="rotate-[2deg] transition-all duration-500 ease-out group-hover:rotate-[4deg] group-hover:-translate-y-[18%]"
                />
              </div>
              <span className="pointer-events-none absolute -bottom-1 left-1/2 inline-flex -translate-x-1/2 translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100 sm:text-xs">
                <ZoomIn size={13} />
                 {tr("Vedi documento")} </span>
            </button>
          )}
        </div>
      </div>

      {focus?.type === 'screen' && (
        <PreviewLightbox title={screens[focus.index]?.label ?? tr("Sistema")} onClose={close}>
          <MarketingLightboxImage
            src={screens[focus.index]?.src ?? ''}
            alt={screens[focus.index]?.alt ?? ''}
          />
        </PreviewLightbox>
      )}

      {focus?.type === 'document' && supplierDoc && (
        <PreviewLightbox title={supplierDoc.label} onClose={close} variant={supplierDoc.pdfSrc ? 'pdf' : 'image'}>
          {supplierDoc.pdfSrc ? (
            <MarketingPdfLightboxContent pdfSrc={supplierDoc.pdfSrc} title={supplierDoc.label} />
          ) : (
            <MarketingLightboxImage src={supplierDoc.src} alt={supplierDoc.alt} />
          )}
        </PreviewLightbox>
      )}
    </>
  );
}
