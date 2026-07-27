import React, { useState } from 'react';
import {
  Mail, Cloud, FileText, Loader2, Eye, Sparkles, Trash2, AlertTriangle,
  Truck, CreditCard, RefreshCw, ChevronDown, MoreHorizontal, CheckCircle2, ShieldCheck,
} from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { DocumentResultPanel } from './DocumentResultPanel';
import { DocumentLineReviewPanel } from './DocumentLineReviewPanel';
import {
  isVaultFileDuplicate,
  isVaultUserVerified,
  resolveVaultDisplayStatus,
  resolveVaultStatusKey,
  resolveVaultStatusLabel,
} from '@cms/utils/documentVaultSettings';

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800' },
  NEEDS_REVIEW: { bg: 'bg-violet-50 border-violet-200', text: 'text-violet-800' },
  VERIFIED: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-800' },
  APPLIED: { bg: 'bg-violet-50 border-violet-200', text: 'text-violet-800' },
  DUPLICATE: { bg: 'bg-orange-50 border-orange-200', text: 'text-orange-800' },
  ERROR: { bg: 'bg-red-50 border-red-200', text: 'text-red-800' },
  PROCESSING: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800' },
};

interface DocumentVaultCardProps {
  doc: VaultDocument;
  expanded: boolean;
  previewActive?: boolean;
  processing: boolean;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onToggle: () => void;
  onProcess: () => void;
  onPreview: () => void;
  onArchive: () => void;
  onSetType?: (type: string) => void;
  onOpenDdt?: (shipmentId: string) => void;
  onOpenInvoice?: (invoiceId: string) => void;
  suppliers?: Array<{ id: string; name: string }>;
  onSetSupplier?: (doc: VaultDocument, supplierId: string) => void;
  onRefresh?: (doc: VaultDocument) => void;
  onProcessWithAi?: () => void;
  onMarkVerified?: () => void;
}

export const DocumentVaultCard: React.FC<DocumentVaultCardProps> = ({
  doc,
  expanded,
  previewActive = false,
  processing,
  selected,
  onSelect,
  onToggle,
  onProcess,
  onPreview,
  onArchive,
  onSetType,
  onOpenDdt,
  onOpenInvoice,
  suppliers = [],
  onSetSupplier,
  onRefresh,
  onProcessWithAi,
  onMarkVerified,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const displayStatus = resolveVaultDisplayStatus(doc);
  const fileDuplicate = isVaultFileDuplicate(doc);
  const userVerified = isVaultUserVerified(doc);
  const statusKey = resolveVaultStatusKey(doc, displayStatus);
  const status = STATUS_STYLES[statusKey] || STATUS_STYLES.PENDING;
  const statusLabel = resolveVaultStatusLabel(doc, displayStatus);
  const isImage = doc.mimeType?.startsWith('image/');
  const canProcess = doc.vaultStatus !== 'ARCHIVED';
  const isDone = displayStatus === 'APPLIED' || displayStatus === 'ERROR';
  const canMarkVerified =
    !fileDuplicate &&
    !userVerified &&
    (displayStatus === 'APPLIED' || displayStatus === 'ERROR') &&
    !!onMarkVerified;
  const isDualDoc = doc.detectedType === 'FATTURA+DDT' || (!!doc.linkedShipmentId && !!doc.linkedInvoiceId);

  return (
    <article
      data-doc-key={`${doc.source}:${doc.id}`}
      className={`bg-white border rounded-xl transition-all ${
        menuOpen ? 'overflow-visible relative z-30' : 'overflow-hidden'
      } ${
        expanded ? 'shadow-md border-slate-300' : previewActive ? 'border-blue-400 ring-1 ring-blue-200' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-2.5 p-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelect(e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          className="rounded border-slate-300 shrink-0"
        />

        <button
          type="button"
          onClick={onToggle}
          className="flex flex-1 min-w-0 items-center gap-2.5 text-left"
        >
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isImage ? 'bg-violet-100' : 'bg-red-50'}`}>
            <FileText size={18} className={isImage ? 'text-violet-600' : 'text-red-600'} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-slate-900 truncate text-sm">{doc.filename}</p>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-[11px] text-slate-500">
              {doc.source === 'EMAIL' ? (
                <span className="text-indigo-600 font-semibold inline-flex items-center gap-0.5">
                  <Mail size={10} /> Email
                </span>
              ) : (
                <span className="text-blue-600 font-semibold inline-flex items-center gap-0.5">
                  <Cloud size={10} /> Upload
                </span>
              )}
              {doc.supplierName && <span>· {doc.supplierName}</span>}
              {isDualDoc && displayStatus === 'APPLIED' && (
                <span className="text-emerald-700 font-semibold">· DDT + Fattura</span>
              )}
              <span>· {new Date(doc.createdAt).toLocaleDateString('it-IT')}</span>
            </div>
          </div>
          <ChevronDown
            size={16}
            className={`shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </button>

        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${status.bg} ${status.text}`}>
          {processing ? '…' : statusLabel}
        </span>

        {canProcess && (
          <button
            type="button"
            onClick={onProcess}
            disabled={processing}
            title={isDone ? 'Rielabora documento' : 'Elabora documento (fattura + DDT)'}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
          >
            {processing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isDone ? (
              <RefreshCw size={14} />
            ) : (
              <Sparkles size={14} />
            )}
            <span className="hidden sm:inline">{isDone ? 'Rielabora' : 'Elabora'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onPreview}
          title="Anteprima documento"
          className={`shrink-0 p-2 rounded-lg border transition-colors ${
            previewActive
              ? 'bg-blue-50 border-blue-200 text-blue-700'
              : 'border-transparent hover:bg-slate-100 hover:border-slate-200 text-slate-500'
          }`}
        >
          <Eye size={16} />
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            aria-label="Altre azioni"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <>
              <button type="button" className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-label="Chiudi" />
              <div className="absolute right-0 top-full mt-1 z-20 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-sm">
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onPreview(); }}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                >
                  <Eye size={14} /> Anteprima PDF
                </button>
                {doc.linkedShipmentId && onOpenDdt && (
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); onOpenDdt(doc.linkedShipmentId!); }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-indigo-700"
                  >
                    <Truck size={14} /> Apri DDT
                  </button>
                )}
                {doc.linkedInvoiceId && onOpenInvoice && (
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); onOpenInvoice(doc.linkedInvoiceId!); }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-emerald-700"
                  >
                    <CreditCard size={14} /> Scadenziario
                  </button>
                )}
                {canMarkVerified && (
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); onMarkVerified?.(); }}
                    className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center gap-2 text-emerald-800"
                  >
                    <ShieldCheck size={14} /> Controllato, tutto ok
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onArchive(); }}
                  className="w-full px-3 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2"
                >
                  <Trash2 size={14} /> Rimuovi
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {!expanded && !userVerified && doc.processingLog?.summary && (
        <p className="px-3 pb-2.5 -mt-1 text-xs text-slate-500 line-clamp-1">{doc.processingLog.summary}</p>
      )}

      {expanded && (
        <div className="border-t border-slate-100 p-3 bg-slate-50/50 space-y-2">
          {userVerified && (
            <p className="text-xs rounded-lg px-2.5 py-1.5 flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-100">
              <ShieldCheck size={13} className="shrink-0" />
              Controllato dall&apos;utente — dati e import confermati corretti.
            </p>
          )}

          {canMarkVerified && (
            <button
              type="button"
              onClick={onMarkVerified}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700"
            >
              <ShieldCheck size={16} />
              Conferma: controllato, tutto ok
            </button>
          )}

          {displayStatus === 'APPLIED' && !userVerified && !fileDuplicate && (
            <p className="text-xs rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 bg-violet-50 text-violet-800 border border-violet-100">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              Il sistema ha elaborato questo documento. Verifica righe e import, poi conferma con &quot;Controllato&quot;.
            </p>
          )}

          {fileDuplicate && (
            <p className="text-xs rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 bg-orange-50 text-orange-800">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              {doc.processingLog?.summary || 'Stesso file già presente in archivio — puoi rimuoverlo.'}
            </p>
          )}

          {displayStatus === 'ERROR' && !fileDuplicate && (
            <p className="text-xs rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 bg-red-50 text-red-800">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              {doc.processingLog?.summary || 'Elaborazione fallita'}
            </p>
          )}

          {doc.processingLog && <DocumentResultPanel doc={doc} compact />}

          {onSetSupplier && suppliers.length > 0 && (
            <select
              value={doc.linkedSupplierId || ''}
              onChange={(e) => e.target.value && onSetSupplier(doc, e.target.value)}
              className="w-full p-1.5 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="">Fornitore — auto</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}

          <DocumentLineReviewPanel
            doc={doc}
            supplierId={doc.linkedSupplierId || undefined}
            onDocUpdated={onRefresh}
            onProcessWithAi={onProcessWithAi}
            onSetType={onSetType}
          />
        </div>
      )}
    </article>
  );
};
