import React from 'react';
import { Download, FileText } from 'lucide-react';
import type { CollectionType } from '../../types/catalog';
import { getTechnicalSheetLabel } from '../../utils/collectionTypeFields';

interface Props {
  url?: string | null;
  collectionType?: CollectionType | null;
}

export function ProductTechnicalSheet({ url, collectionType }: Props) {
  if (!url) return null;

  const label = getTechnicalSheetLabel(collectionType);
  const filename = url.split('/').pop() || 'scheda-tecnica.pdf';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex items-start gap-4">
        <div className="p-3 rounded-xl bg-slate-100 text-slate-600">
          <FileText size={24} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900">{label}</h3>
          <p className="text-sm text-slate-500 mt-1 truncate">{filename}</p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          download
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shrink-0"
        >
          <Download size={16} />
          Scarica PDF
        </a>
      </div>
    </div>
  );
}
