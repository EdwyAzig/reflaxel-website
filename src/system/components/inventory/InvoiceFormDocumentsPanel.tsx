import React, { useRef, useState } from 'react';
import { Cloud, Eye, FileText, Loader2, Mail, Paperclip, Upload, X } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { api } from '@cms/services/api';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { docKey } from '@cms/utils/documentVaultSettings';

interface InvoiceFormDocumentsPanelProps {
  documents: VaultDocument[];
  onDocumentsChange: (docs: VaultDocument[]) => void;
  compact?: boolean;
}

export const InvoiceFormDocumentsPanel: React.FC<InvoiceFormDocumentsPanelProps> = ({
  documents,
  onDocumentsChange,
  compact = false,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const res = await api.uploadInventoryDocuments(Array.from(files));
      const existing = new Set(documents.map((d) => docKey(d)));
      const merged = [...documents];
      for (const item of res.items) {
        if (!existing.has(docKey(item))) merged.push(item);
      }
      onDocumentsChange(merged);
    } catch (e: any) {
      alert(e?.message || 'Errore caricamento file');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeDocument = (doc: VaultDocument) => {
    onDocumentsChange(documents.filter((d) => docKey(d) !== docKey(doc)));
  };

  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50/80 ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
            <Paperclip size={14} />
            Documenti collegati
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Fatture o PDF ricevuti via email e file caricati manualmente
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg disabled:opacity-50"
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          Carica file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
          multiple
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
        />
      </div>

      {documents.length === 0 ? (
        <p className="text-xs text-slate-500 italic py-2">
          Nessun documento ancora. Carica un PDF o collega un file dall&apos;email/archivio.
        </p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={docKey(doc)}
              className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white border border-slate-200"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={16} className="text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate" title={doc.filename}>
                    {doc.filename}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    {doc.source === 'EMAIL' ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-indigo-600">
                        <Mail size={10} /> Email
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-600">
                        <Cloud size={10} /> Caricato
                      </span>
                    )}
                    {doc.detectedType && (
                      <span className="text-[10px] font-bold uppercase text-slate-400">{doc.detectedType}</span>
                    )}
                    {doc.fileSize ? (
                      <span className="text-[10px] text-slate-400">
                        {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                  title="Anteprima"
                >
                  <Eye size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => removeDocument(doc)}
                  className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"
                  title="Rimuovi dalla scadenza"
                >
                  <X size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
};
