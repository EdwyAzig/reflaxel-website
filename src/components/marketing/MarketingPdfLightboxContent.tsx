// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { ExternalLink } from 'lucide-react';

export function MarketingPdfLightboxContent({
  pdfSrc,
  title,
}: {
  pdfSrc: string;
  title: string;
}) {
  return (
    <div className="flex h-[calc(92vh-4.75rem)] min-h-[28rem] flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500 sm:text-sm">
           {tr("Scorri o ingrandisci il PDF con i controlli del visualizzatore.")} </p>
        <a
          href={localizeHref(pdfSrc)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <ExternalLink size={14} />
           {tr("Apri a schermo intero")} </a>
      </div>
      <iframe
        src={`${pdfSrc}#view=FitH&toolbar=1&navpanes=0`}
        title={title}
        className="min-h-0 flex-1 w-full rounded-lg border border-slate-200 bg-white shadow-inner"
      />
    </div>
  );
}
