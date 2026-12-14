// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useCallback, useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { MarketingDocumentThumb } from '@/components/marketing/MarketingDocumentThumb';
import { MarketingLightboxImage } from '@/components/marketing/MarketingLightboxImage';
import { MarketingPdfLightboxContent } from '@/components/marketing/MarketingPdfLightboxContent';
import { PreviewLightbox } from '@/components/marketing/PreviewLightbox';
import { OptimizedImage } from '@/components/ui/OptimizedImage';

const SYSTEM_IMAGE = {
  src: '/Ordini.png',
  alt: tr("Schermata ordine RE: Flaxel"),
  label: tr("Sistema ordini"),
} as const;

const ORDER_PDF = '/marketing-docs/Ordine_2026-0012.pdf';

const DOCUMENTS = [
  {
    src: '/DDT.png',
    pdfSrc: ORDER_PDF,
    alt: tr("Dichiarazione di vendita"),
    label: tr("Dichiarazione di vendita"),
    layer: 'front',
    base: 'rotate-[3deg] translate-x-[5%] translate-y-[1%]',
    hover: 'group-hover:rotate-[5deg] group-hover:translate-x-[8%] group-hover:-translate-y-[26%]',
  },
  {
    src: '/DDT2.png',
    pdfSrc: ORDER_PDF,
    alt: tr("Condizioni generali di vendita"),
    label: tr("Condizioni generali"),
    layer: 'back',
    base: 'rotate-[-4deg] translate-x-[-6%] translate-y-[5%]',
    hover: 'group-hover:rotate-[-6deg] group-hover:translate-x-[-10%] group-hover:-translate-y-[14%]',
  },
] as const;

const STACK_DOCUMENTS = [...DOCUMENTS].sort((a, b) => (a.layer === 'back' ? -1 : 1));

type PreviewFocus = 'system' | 'documents' | null;

export function OrderDocumentsPreview() {
  const [focus, setFocus] = useState<PreviewFocus>(null);
  const close = useCallback(() => setFocus(null), []);

  return (
    <>
      <div className="group relative pb-20 pl-16 sm:pb-24 sm:pl-20 lg:pb-28 lg:pl-24">
        <button
          type="button"
          onClick={() => setFocus('system')}
          className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
          aria-label={tr("Vedi sistema") + ': ' + SYSTEM_IMAGE.label}
        >
          <div className="relative overflow-hidden rounded-lg ring-1 ring-slate-200/70 shadow-[0_28px_70px_-20px_rgba(15,23,42,0.45)] transition-transform duration-500 ease-out group-hover:-translate-y-1">
            <OptimizedImage
              src={SYSTEM_IMAGE.src}
              alt={SYSTEM_IMAGE.alt}
              className="w-full h-auto block select-none bg-white"
              loading="lazy"
              draggable={false}
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[var(--flexius-bg)] via-[var(--flexius-bg)]/70 to-transparent"
              aria-hidden="true"
            />
          </div>

          <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100">
            <ZoomIn size={14} />
             {tr("Vedi sistema")} </span>
        </button>

        <button
          type="button"
          onClick={() => setFocus('documents')}
          className="absolute left-0 bottom-0 w-[42%] max-w-[200px] sm:max-w-[230px] lg:max-w-[260px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-4"
          aria-label={tr("Vedi documenti") + ': ' + tr("Documenti generati dall'ordine")}
        >
          <div className="relative aspect-[210/297]">
            {STACK_DOCUMENTS.map((doc) => (
              <MarketingDocumentThumb
                key={doc.src}
                src={doc.src}
                alt={doc.alt}
                className={[
                  'transition-all duration-500 ease-out',
                  doc.layer === 'back' ? 'z-10' : 'z-20',
                  doc.base,
                  doc.hover,
                ].join(' ')}
              />
            ))}
          </div>
          <span className="pointer-events-none absolute -bottom-1 left-1/2 z-30 inline-flex -translate-x-1/2 translate-y-full items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900/85 px-3 py-1.5 text-[11px] font-medium text-white opacity-80 backdrop-blur transition-opacity group-hover:opacity-100 sm:text-xs">
            <ZoomIn size={13} />
             {tr("Vedi documenti")} </span>
        </button>
      </div>

      {focus === 'system' && (
        <PreviewLightbox title={SYSTEM_IMAGE.label} onClose={close}>
          <MarketingLightboxImage src={SYSTEM_IMAGE.src} alt={SYSTEM_IMAGE.alt} />
        </PreviewLightbox>
      )}

      {focus === 'documents' && (
        <PreviewLightbox title={tr("Documenti generati dall'ordine")} onClose={close} variant="pdf">
          <MarketingPdfLightboxContent pdfSrc={ORDER_PDF} title={tr("Ordine 2026-0012")} />
        </PreviewLightbox>
      )}
    </>
  );
}
