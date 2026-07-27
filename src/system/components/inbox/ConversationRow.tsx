import React from 'react';
import { Eye, EyeOff, Paperclip } from 'lucide-react';
import type { EmailWorkflowStatus } from '../../types';
import {
  getContactDisplayName,
  getContactType,
  getContactTypeLabel,
  getDirectionLabel,
  getDirectionBadge,
  getAttachmentSummary,
  getLinkedEntities,
  getWorkflowBadge,
  getListRecommendedAction,
} from '../../inbox/conversationHelpers';

interface ConversationRowProps {
  email: any;
  isSelected: boolean;
  onSelect: (email: any) => void;
  onToggleRead: (e: React.MouseEvent, email: any) => void;
  fmtDate: (d: string | Date) => string;
  selectionMode?: boolean;
  isChecked?: boolean;
  onToggleSelect?: (e: React.MouseEvent, email: any) => void;
}

const CONTACT_TYPE_STYLES = {
  supplier: 'bg-amber-50 text-amber-700 border-amber-200',
  client: 'bg-blue-50 text-blue-700 border-blue-200',
  unknown: 'bg-slate-50 text-slate-500 border-slate-200',
};

export function ConversationRow({
  email,
  isSelected,
  onSelect,
  onToggleRead,
  fmtDate,
  selectionMode = false,
  isChecked = false,
  onToggleSelect,
}: ConversationRowProps) {
  const isUnread = !email.isRead;
  const contactName = getContactDisplayName(email);
  const contactType = getContactType(email);
  const direction = getDirectionLabel(email);
  const directionBadge = getDirectionBadge(direction);
  const attachmentSummary = getAttachmentSummary(email);
  const linkedEntities = getLinkedEntities(email);
  const recommended = getListRecommendedAction(email);
  const workflowLabel = getWorkflowBadge(email.workflowStatus as EmailWorkflowStatus);

  return (
    <div
      onClick={() => (selectionMode ? onToggleSelect?.({ stopPropagation: () => {} } as React.MouseEvent, email) : onSelect(email))}
      className={`relative w-full text-left p-4 transition-all cursor-pointer border-b border-slate-100 ${
        selectionMode ? 'pr-4 pl-12' : 'pr-12'
      } ${
        isSelected
          ? 'bg-blue-50 shadow-[inset_3px_0_0_0_#2563eb]'
          : 'hover:bg-white border-l-[3px] border-transparent'
      } ${isChecked ? 'bg-indigo-50/60' : ''}`}
    >
      {selectionMode && (
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => {}}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect?.(e, email);
          }}
          className="absolute top-4 left-3 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
      )}
      {!selectionMode && (
      <button
        onClick={(e) => onToggleRead(e, email)}
        className="absolute top-2 right-2 p-2 hover:bg-slate-200 rounded-lg transition-colors z-10 min-h-[44px] min-w-[44px] flex items-center justify-center"
        title={email.isRead ? 'Marca come non letto' : 'Marca come letto'}
      >
        {email.isRead ? (
          <EyeOff size={16} className="text-slate-500" />
        ) : (
          <Eye size={16} className="text-blue-600" />
        )}
      </button>
      )}

      {isUnread && (
        <div className="absolute top-5 -left-1 w-2.5 h-2.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
      )}

      {/* Row 1: contact + type + direction + date */}
      <div className="flex justify-between items-start gap-2 mb-1">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span className={`text-sm truncate ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
            {contactName}
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold shrink-0 ${CONTACT_TYPE_STYLES[contactType]}`}>
            {getContactTypeLabel(contactType)}
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold shrink-0 ${directionBadge.className}`}>
            {directionBadge.text}
          </span>
        </div>
        <span className={`text-[10px] whitespace-nowrap shrink-0 ${isUnread ? 'font-bold text-blue-600' : 'text-slate-500'}`}>
          {fmtDate(email.date)}
        </span>
      </div>

      {/* Row 2: subject */}
      <h4 className={`text-[13px] mb-1 truncate ${isUnread ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
        {email.subject || '(Nessun oggetto)'}
      </h4>

      {/* Row 3: preview */}
      <p className={`text-[12px] line-clamp-1 leading-snug ${isUnread ? 'text-slate-600' : 'text-slate-400'}`}>
        {email.preview?.trim() || email.textBody?.trim() || 'Apri per leggere il messaggio'}
      </p>

      {/* Row 4: attachments + linked entities + status + action */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {attachmentSummary && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold border border-slate-200">
            <Paperclip size={10} /> {attachmentSummary}
          </span>
        )}
        {linkedEntities.slice(0, 3).map((entity) => (
          <span
            key={`${entity.type}-${entity.label}`}
            className="inline-flex items-center px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-semibold border border-indigo-200"
          >
            {entity.label}
          </span>
        ))}
        {linkedEntities.length > 3 && (
          <span className="text-[10px] text-slate-400">+{linkedEntities.length - 3}</span>
        )}
        {!['HANDLED', 'ARCHIVED', 'IMPORTED'].includes(email.workflowStatus) && (
          <span className="inline-flex items-center px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded text-[10px] font-semibold border border-amber-200">
            {workflowLabel}
          </span>
        )}
        {recommended && (
          <span className="inline-flex items-center px-1.5 py-0.5 bg-blue-600 text-white rounded text-[10px] font-bold ml-auto">
            → {recommended.label}
          </span>
        )}
      </div>
    </div>
  );
}
