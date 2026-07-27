import React from 'react';
import {
  CheckCircle2, PlusCircle, Link2, AlertTriangle, Copy, RefreshCw, FileText, Truck,
} from 'lucide-react';
import type { DocumentProcessingAction, DocumentProcessingLog } from '@cms/types';

const ACTION_ICONS: Record<string, React.ReactNode> = {
  INVOICE_CREATED: <PlusCircle size={14} className="text-emerald-600" />,
  INVOICE_UPDATED: <RefreshCw size={14} className="text-blue-600" />,
  INVOICE_MATCHED: <Link2 size={14} className="text-indigo-600" />,
  PAYMENT_ADDED: <PlusCircle size={14} className="text-emerald-600" />,
  PAYMENT_KEPT: <CheckCircle2 size={14} className="text-slate-500" />,
  PAYMENT_UPDATED: <RefreshCw size={14} className="text-amber-600" />,
  DDT_CREATED: <Truck size={14} className="text-emerald-600" />,
  DDT_LINKED: <Link2 size={14} className="text-indigo-600" />,
  DUPLICATE_DETECTED: <Copy size={14} className="text-amber-600" />,
};

function formatAction(action: DocumentProcessingAction): string {
  if (action.type === 'PAYMENT_ADDED') {
    return `Aggiunta rata ${action.label}${action.dueDate ? ` (${action.dueDate})` : ''}${action.amount ? ` — €${action.amount.toFixed(2)}` : ''}`;
  }
  if (action.type === 'PAYMENT_KEPT') {
    const paid = action.isPaid ? ' (già pagata)' : '';
    return `Rata ${action.label} mantenuta${paid}`;
  }
  if (action.type === 'PAYMENT_UPDATED') {
    return `Rata ${action.label} aggiornata a €${action.amount?.toFixed(2)}`;
  }
  return action.label;
}

interface DocumentProcessingLogProps {
  log?: DocumentProcessingLog | null;
  compact?: boolean;
}

export const DocumentProcessingLogView: React.FC<DocumentProcessingLogProps> = ({ log, compact }) => {
  if (!log) return null;

  const hasDualSections = log.invoice || log.ddt;

  return (
    <div className={`space-y-2 ${compact ? 'text-xs' : 'text-sm'}`}>
      {log.summary && (
        <p className="font-medium text-slate-800 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
          {log.summary}
        </p>
      )}

      {hasDualSections && !compact && (
        <div className="grid grid-cols-2 gap-2 text-[10px] font-bold uppercase tracking-wide">
          <div className={`rounded-lg px-2 py-1 ${log.invoice?.applied ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            Fattura {log.invoice?.applied ? '✓' : '—'}
          </div>
          <div className={`rounded-lg px-2 py-1 ${log.ddt?.applied ? 'bg-indigo-50 text-indigo-800' : 'bg-slate-100 text-slate-500'}`}>
            DDT {log.ddt?.applied ? '✓' : '—'}
          </div>
        </div>
      )}

      {log.actions?.length > 0 && (
        <ul className="space-y-1.5">
          {log.actions.map((action, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-700">
              <span className="mt-0.5 shrink-0">{ACTION_ICONS[action.type] || <FileText size={14} className="text-slate-400" />}</span>
              <span>{formatAction(action)}</span>
            </li>
          ))}
        </ul>
      )}
      {log.warnings?.length > 0 && (
        <ul className="space-y-1">
          {log.warnings.map((w, i) => (
            <li key={i} className="flex items-start gap-2 text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}
      {log.confidence != null && !compact && (
        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">
          Confidenza AI: {Math.round(log.confidence * 100)}%
        </p>
      )}
    </div>
  );
};
