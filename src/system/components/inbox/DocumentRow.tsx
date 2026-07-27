import React from 'react';
import type { EmailDocument } from '../../types';
import { Paperclip } from 'lucide-react';
import { DOC_STATUS_LABELS } from '../../inbox/inboxConstants';
import { getDocumentActions } from '../../inbox/documentActions';

interface DocumentRowProps {
  doc: EmailDocument;
  onSelect: () => void;
  onAction: (actionId: string) => void;
  fmtDate: (d: string | Date) => string;
}

export function DocumentRow({ doc, onSelect, onAction, fmtDate }: DocumentRowProps) {
  const isSent = doc.documentOrigin === 'SENT';
  const primaryAction = getDocumentActions(doc.detectedType, isSent, doc.documentStatus).find(
    (a) => a.variant === 'primary',
  );

  const linkedLabel =
    doc.emailMessage?.supplier?.name ||
    (doc.emailMessage?.client
      ? [doc.emailMessage.client.name, doc.emailMessage.client.surname].filter(Boolean).join(' ')
      : null);

  return (
    <div
      className="p-4 border-b border-slate-100 hover:bg-white cursor-pointer"
      onClick={onSelect}
    >
      {/* Filename + status */}
      <div className="flex justify-between items-start gap-2 mb-1">
        <span className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
          <Paperclip size={14} className="text-slate-400 shrink-0" />
          {doc.filename}
        </span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
          isSent
            ? 'text-violet-700 bg-violet-50 border-violet-200'
            : 'text-amber-700 bg-amber-50 border-amber-200'
        }`}>
          {isSent ? 'Inviato' : (DOC_STATUS_LABELS[doc.documentStatus] || doc.documentStatus)}
        </span>
      </div>

      {/* Sender + source email */}
      <p className={`text-xs font-semibold truncate ${isSent ? 'text-violet-700' : 'text-emerald-700'}`}>
        {isSent ? '📤 Inviato da te' : '📥'} {doc.senderLabel || 'Mittente sconosciuto'}
      </p>
      <p className="text-xs text-slate-500 truncate mt-0.5">
        Email: {doc.emailMessage?.subject || 'Sconosciuta'}
      </p>

      {/* Date + type + linked entity */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] text-slate-400">
          {fmtDate(doc.emailMessage?.date || doc.createdAt)}
        </span>
        {doc.detectedType && (
          <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold border border-blue-200">
            {doc.detectedType}
          </span>
        )}
        {linkedLabel && (
          <span className="text-[10px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded font-semibold border border-indigo-200">
            {linkedLabel}
          </span>
        )}
        {primaryAction && !isSent && (
          <button
            onClick={(e) => { e.stopPropagation(); onAction(primaryAction.id); }}
            className="ml-auto text-[10px] px-2 py-1 bg-blue-600 text-white font-bold rounded hover:bg-blue-700"
          >
            {primaryAction.label}
          </button>
        )}
      </div>
    </div>
  );
}
