import React from 'react';
import { getDocumentActions } from '../../inbox/documentActions';

interface DocumentActionButtonsProps {
  detectedType?: string | null;
  isSent: boolean;
  documentStatus?: string | null;
  onAction: (actionId: string) => void;
  compact?: boolean;
}

export function DocumentActionButtons({
  detectedType,
  isSent,
  documentStatus,
  onAction,
  compact,
}: DocumentActionButtonsProps) {
  const actions = getDocumentActions(detectedType, isSent, documentStatus);
  const sizeClass = compact ? 'text-[10px] px-2 py-1' : 'text-xs px-3 py-1.5';

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <button
          key={action.id}
          onClick={(e) => { e.stopPropagation(); onAction(action.id); }}
          className={`${sizeClass} font-bold rounded-lg transition-colors ${
            action.variant === 'primary'
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
