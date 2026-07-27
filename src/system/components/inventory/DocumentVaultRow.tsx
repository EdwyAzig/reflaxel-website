import React from 'react';
import { Mail, Cloud, FileText, Loader2, Eye, Sparkles, Trash2, AlertTriangle } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { DocumentProcessingLogView } from './DocumentProcessingLog';

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  PENDING: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800', label: 'Da analizzare' },
  APPLIED: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-800', label: 'Elaborato' },
  DUPLICATE: { bg: 'bg-orange-50 border-orange-200', text: 'text-orange-800', label: 'Duplicato' },
  ERROR: { bg: 'bg-red-50 border-red-200', text: 'text-red-800', label: 'Errore' },
  PROCESSING: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800', label: 'In elaborazione' },
};

interface DocumentVaultRowProps {
  doc: VaultDocument;
  expanded: boolean;
  processing: boolean;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onToggle: () => void;
  onProcess: () => void;
  onPreview: () => void;
  onArchive: () => void;
  onSetType?: (type: string) => void;
  onOpenDdt?: (shipmentId: string) => void;
}

export const DocumentVaultRow: React.FC<DocumentVaultRowProps> = ({
  doc,
  expanded,
  processing,
  selected,
  onSelect,
  onToggle,
  onProcess,
  onPreview,
  onArchive,
  onSetType,
  onOpenDdt,
}) => {
  const status = STATUS_STYLES[doc.vaultStatus] || STATUS_STYLES.PENDING;
  const isImage = doc.mimeType?.startsWith('image/');

  return (
    <div className={`border rounded-xl overflow-hidden transition-shadow ${expanded ? 'shadow-md border-slate-300' : 'border-slate-200'}`}>
      <div
        className="flex items-center gap-3 p-3 cursor-pointer hover:bg-slate-50"
        onClick={onToggle}
      >
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="rounded border-slate-300 shrink-0"
        />
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isImage ? 'bg-violet-100' : 'bg-red-50'}`}>
          <FileText size={18} className={isImage ? 'text-violet-600' : 'text-red-600'} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-slate-900 truncate">{doc.filename}</p>
            {doc.detectedType && (
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                {doc.detectedType}
              </span>
            )}
            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${status.bg} ${status.text}`}>
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 flex-wrap">
            {doc.source === 'EMAIL' ? (
              <span className="inline-flex items-center gap-1 text-indigo-600 font-medium">
                <Mail size={12} /> Email
                {doc.emailContext?.from && <span className="text-slate-400">· {doc.emailContext.from}</span>}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                <Cloud size={12} /> Caricato
              </span>
            )}
            {doc.supplierName && <span>· {doc.supplierName}</span>}
            <span>· {new Date(doc.createdAt).toLocaleDateString('it-IT')}</span>
          </div>
          {doc.processingLog?.summary && !expanded && (
            <p className="text-xs text-slate-600 mt-1 truncate">{doc.processingLog.summary}</p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onPreview}
            className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 text-slate-500"
            title="Anteprima"
          >
            <Eye size={16} />
          </button>
          {doc.vaultStatus === 'PENDING' && (
            <button
              onClick={onProcess}
              disabled={processing}
              className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              title="Analizza con AI"
            >
              {processing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            </button>
          )}
          <button
            onClick={onArchive}
            className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"
            title="Rimuovi dall'archivio"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 p-4 bg-slate-50/50 space-y-3">
          {doc.vaultStatus === 'DUPLICATE' && (
            <div className="flex items-start gap-2 bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-900">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Duplicato rilevato</p>
                <p className="text-orange-800 mt-0.5">
                  Il documento è già presente nel sistema. Puoi mantenerlo collegato o rimuoverlo dall&apos;archivio.
                </p>
              </div>
            </div>
          )}

          {doc.processingLog && <DocumentProcessingLogView log={doc.processingLog} />}

          {onSetType && (
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-slate-500 self-center w-full sm:w-auto">Tipo documento:</span>
              {(['DDT', 'FATTURA', 'FATTURA+DDT'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSetType(t)}
                  className={`text-xs font-bold px-2 py-1 rounded border ${
                    doc.detectedType === t
                      ? 'bg-slate-800 text-white border-slate-800'
                      : t === 'FATTURA+DDT'
                        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-slate-200 bg-white hover:bg-slate-100'
                  }`}
                >
                  {t === 'FATTURA+DDT' ? 'Fattura + DDT' : t === 'FATTURA' ? 'Fattura' : 'DDT'}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {doc.linkedShipmentId && onOpenDdt && (
              <button
                onClick={() => onOpenDdt(doc.linkedShipmentId!)}
                className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded"
              >
                Apri DDT collegato
              </button>
            )}
            {doc.linkedShipmentId && !onOpenDdt && (
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded">
                DDT collegato
              </span>
            )}
            {doc.linkedInvoiceId && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                Fattura collegata
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
