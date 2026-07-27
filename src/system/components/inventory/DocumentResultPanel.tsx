import React from 'react';
import { FileText, Truck, CheckCircle2, XCircle, AlertCircle, ShieldCheck, Wand2, Brain } from 'lucide-react';
import type { VaultDocument } from '@cms/types';

interface DocumentResultPanelProps {
  doc: VaultDocument;
  compact?: boolean;
}

export const DocumentResultPanel: React.FC<DocumentResultPanelProps> = ({ doc, compact = false }) => {
  const log = doc.processingLog;
  if (!log) return null;

  const verified = !!log.userVerified || log.actions?.some((a) => a.type === 'USER_VERIFIED');
  const invOk = !!log.invoice?.applied;
  const ddtOk = !!log.ddt?.applied;

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {verified ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800">
            <ShieldCheck size={11} /> Controllato
          </span>
        ) : (
          <>
            {log.summary && (
              <span className="text-slate-700 font-medium truncate max-w-full">{log.summary}</span>
            )}
            {log.parserMeta?.activeSource && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-600">
                {log.parserMeta.activeSource === 'ai' ? 'AI' : 'Parser'}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                invOk ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {invOk ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
              Fattura
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                ddtOk ? 'bg-indigo-50 text-indigo-800' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {ddtOk ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
              DDT
            </span>
          </>
        )}
        {log.warnings?.length > 0 && (
          <span className="inline-flex items-center gap-1 text-amber-700">
            <AlertCircle size={11} /> {log.warnings.length} avvisi
          </span>
        )}
      </div>
    );
  }

  const reason = log.parserMeta?.classificationReason;
  const trust = log.parserMeta?.supplierTrust;

  return (
    <div className="space-y-2">
      {log.summary && (
        <p className="text-sm text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2">
          {log.summary}
        </p>
      )}
      {reason && (
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900 space-y-1">
          <div className="flex items-center gap-1 font-bold">
            <Wand2 size={12} /> Come l&apos;ho interpretato
          </div>
          <p className="leading-snug">{reason}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {typeof trust === 'number' && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700">
                Affidabilità parser: {Math.round((trust || 0) * 100)}%
              </span>
            )}
            {log.parserMeta?.parserTrusted && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                <Brain size={10} /> Fornitore appreso
              </span>
            )}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {verified ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900">
            <ShieldCheck size={14} /> Controllato dall&apos;utente
          </span>
        ) : (
          <>
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
              invOk ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}>
              <FileText size={14} /> Fattura {invOk ? 'importata' : 'non importata'}
            </span>
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${
              ddtOk ? 'border-indigo-200 bg-indigo-50 text-indigo-900' : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}>
              <Truck size={14} /> DDT {ddtOk ? 'collegato' : 'non collegato'}
            </span>
          </>
        )}
      </div>
      {log.warnings?.length > 0 && (
        <ul className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 space-y-0.5">
          {log.warnings.slice(0, 3).map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
