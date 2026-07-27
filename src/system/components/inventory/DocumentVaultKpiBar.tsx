import React from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';

interface DocumentVaultKpiBarProps {
  kpis: {
    pending: number;
    applied: number;
    duplicate: number;
    dual?: number;
    errors?: number;
    fromEmail: number;
    uploaded: number;
  };
  total: number;
}

function ProgressRing({ value, total, color }: { value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="relative w-16 h-16 shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-slate-700">
        {pct}%
      </span>
    </div>
  );
}

export const DocumentVaultKpiBar: React.FC<DocumentVaultKpiBarProps> = ({ kpis, total }) => {
  // `dual` è un sottoinsieme di `applied` (DDT + fattura collegati) — non va sommato due volte.
  const okCount = kpis.applied + kpis.duplicate;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
      <div className="flex items-center gap-4">
        <ProgressRing value={okCount} total={total || 1} color="#2563eb" />
        <div>
          <p className="text-xs font-bold uppercase text-slate-500 tracking-wide">Archivio documenti</p>
          <p className="text-2xl font-extrabold text-slate-900">{total}</p>
          <p className="text-xs text-slate-500">{kpis.pending} in attesa di analisi</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 rounded-lg px-2 py-1.5">
          <Clock size={14} />
          <span className="font-bold">{kpis.pending}</span> da fare
        </div>
        <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 rounded-lg px-2 py-1.5">
          <CheckCircle2 size={14} />
          <span className="font-bold">{kpis.applied}</span> ok
        </div>
        {(kpis.errors ?? 0) > 0 && (
          <div className="col-span-2 flex items-center gap-1.5 text-red-700 bg-red-50 rounded-lg px-2 py-1.5">
            <span className="font-bold">{kpis.errors}</span> errori
          </div>
        )}
      </div>
    </div>
  );
};
