import React from 'react';
import type { PriceProvenance } from '@cms/types/catalog';

const LABELS: Record<string, string> = {
  MANUAL: 'Manuale',
  EXCEL: 'Import Excel',
  VAULT: 'Documento vault',
  METEL: 'Listino METEL',
  CATALOG_INGEST: 'Import catalogo',
  DDT: 'DDT',
};

const STYLES: Record<string, string> = {
  MANUAL: 'bg-slate-100 text-slate-600',
  EXCEL: 'bg-blue-50 text-blue-700',
  VAULT: 'bg-violet-50 text-violet-700',
  METEL: 'bg-cyan-50 text-cyan-800',
  CATALOG_INGEST: 'bg-indigo-50 text-indigo-700',
  DDT: 'bg-amber-50 text-amber-800',
};

interface PriceProvenanceBadgeProps {
  provenance?: PriceProvenance | string | null;
  sourceRef?: string | null;
  compact?: boolean;
}

export const PriceProvenanceBadge: React.FC<PriceProvenanceBadgeProps> = ({
  provenance,
  sourceRef,
  compact = false,
}) => {
  if (!provenance) return null;
  const key = String(provenance).toUpperCase();
  const label = LABELS[key] || key;
  const style = STYLES[key] || 'bg-slate-100 text-slate-600';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${style}`}
      title={sourceRef || undefined}
    >
      {label}
      {!compact && sourceRef && (
        <span className="opacity-70 truncate max-w-[120px]">{sourceRef}</span>
      )}
    </span>
  );
};
