import React from 'react';
import { Download, Eye, FileText, Paperclip, RefreshCw } from 'lucide-react';
import { serverUtils } from '@cms/services/api';
import { attachmentCanPreview, attachmentIsPending, attachmentStatusLabel } from '@cms/demo/demoEmailHelpers';

interface EmailAttachmentLike {
  id?: string;
  filename: string;
  mimeType?: string | null;
  fileSize?: number | null;
  fileUrl?: string | null;
  demoDocumentId?: string | null;
}

interface EmailAttachmentsPreviewPanelProps {
  attachments: EmailAttachmentLike[];
  direction?: 'IN' | 'OUT';
  onPreview: (attachment: EmailAttachmentLike) => void;
  compact?: boolean;
}

export const EmailAttachmentsPreviewPanel: React.FC<EmailAttachmentsPreviewPanelProps> = ({
  attachments,
  direction = 'IN',
  onPreview,
  compact = false,
}) => {
  if (!attachments.length) return null;

  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50 ${compact ? 'p-3' : 'p-4'}`}>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2 mb-3">
        <Paperclip size={14} />
        Allegati email ({attachments.length})
      </p>
      <div className="space-y-2">
        {attachments.map((att, idx) => {
          const fileUrl = att.fileUrl ? serverUtils.getAttachmentUrl(att.fileUrl) : '';
          const isImage = att.mimeType?.startsWith('image/') || att.filename.match(/\.(jpg|jpeg|png|gif|webp)$/i);
          const canPreview = attachmentCanPreview(att);
          const isPending = attachmentIsPending(att);

          return (
            <div
              key={att.id || `${att.filename}-${idx}`}
              className="flex items-center gap-3 p-2.5 bg-white border border-slate-200 rounded-lg"
            >
              {isPending ? (
                <div className="w-9 h-9 rounded shrink-0 bg-amber-50 text-amber-600 flex items-center justify-center">
                  <RefreshCw size={14} className="animate-spin" />
                </div>
              ) : isImage && fileUrl ? (
                <button
                  type="button"
                  onClick={() => canPreview && onPreview(att)}
                  className={`w-9 h-9 rounded shrink-0 overflow-hidden border border-slate-200 ${canPreview ? 'cursor-pointer' : ''}`}
                >
                  <img src={fileUrl} alt={att.filename} className="w-full h-full object-cover" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => canPreview && onPreview(att)}
                  className={`w-9 h-9 rounded shrink-0 bg-blue-50 text-blue-500 flex items-center justify-center border border-blue-100 ${canPreview ? 'cursor-pointer' : ''}`}
                >
                  <FileText size={18} />
                </button>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate" title={att.filename}>
                  {att.filename}
                </p>
                <p className="text-[10px] text-slate-400">
                  {attachmentStatusLabel(att, direction)}
                  {att.fileSize ? ` · ${(att.fileSize / 1024 / 1024).toFixed(2)} MB` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {canPreview && (
                  <button
                    type="button"
                    onClick={() => onPreview(att)}
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                    title="Anteprima"
                  >
                    <Eye size={16} />
                  </button>
                )}
                {fileUrl && !att.demoDocumentId && (
                  <a
                    href={fileUrl}
                    download={att.filename}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                    title="Scarica"
                  >
                    <Download size={16} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
