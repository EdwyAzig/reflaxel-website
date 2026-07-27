import React, { useEffect, useState } from 'react';
import { Cloud, FileText, Loader2, Mail, X } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { api } from '@cms/services/api';
import { docKey } from '@cms/utils/documentVaultSettings';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { DemoVaultDocumentPreview, getVaultDemoDocumentId } from '@cms/demo/supplierDocuments/DemoVaultDocumentPreview';

interface DocumentInlinePreviewProps {
  documents: VaultDocument[];
  activeDoc: VaultDocument | null;
  onActiveDocChange: (doc: VaultDocument) => void;
  onRemove?: (doc: VaultDocument) => void;
  compact?: boolean;
}

export const DocumentInlinePreview: React.FC<DocumentInlinePreviewProps> = ({
  documents,
  activeDoc,
  onActiveDocChange,
  onRemove,
  compact = false,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDemoHtmlDoc = IS_WEBSITE_DEMO && activeDoc && !!getVaultDemoDocumentId(activeDoc);

  useEffect(() => {
    if (!activeDoc || isDemoHtmlDoc) {
      setBlobUrl(null);
      setLoading(false);
      setError(null);
      return undefined;
    }

    let revoked: string | null = null;
    setLoading(true);
    setError(null);

    api.fetchInventoryDocumentBlob(activeDoc.id, activeDoc.source)
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        revoked = url;
        setBlobUrl(url);
      })
      .catch((e) => setError(e?.message || 'Anteprima non disponibile'))
      .finally(() => setLoading(false));

    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [activeDoc?.id, activeDoc?.source, isDemoHtmlDoc]);

  const isPdf =
    activeDoc &&
    (activeDoc.mimeType === 'application/pdf' || activeDoc.filename.toLowerCase().endsWith('.pdf'));
  const isImage = activeDoc?.mimeType?.startsWith('image/');

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-slate-900">
      {!compact && documents.length > 1 && (
        <div className="shrink-0 flex items-center gap-2 px-3 py-2 bg-slate-800 border-b border-slate-700 overflow-x-auto">
          {documents.map((doc) => {
            const active = activeDoc && docKey(doc) === docKey(activeDoc);
            return (
              <div key={docKey(doc)} className="shrink-0 flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onActiveDocChange(doc)}
                  className={`max-w-[180px] px-3 py-1.5 rounded-lg text-left text-xs font-semibold truncate transition-colors ${
                    active ? 'bg-white text-slate-900' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                  }`}
                  title={doc.filename}
                >
                  {doc.filename}
                </button>
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(doc)}
                    className="p-1 rounded text-slate-400 hover:text-red-300 hover:bg-slate-700"
                    title="Scollega"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!compact && activeDoc && (
        <div className="shrink-0 px-3 py-1.5 bg-slate-800/80 text-[11px] text-slate-300 flex items-center gap-2 border-b border-slate-700">
          {activeDoc.source === 'EMAIL' ? (
            <span className="inline-flex items-center gap-1 text-indigo-300"><Mail size={11} /> Da email</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-blue-300"><Cloud size={11} /> Archivio inventario</span>
          )}
          <span className="truncate">{activeDoc.filename}</span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-hidden relative bg-slate-100">
        {!activeDoc && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <FileText size={36} className="text-slate-300 mb-2" />
            <p className="font-semibold text-slate-600 text-sm">Seleziona un documento dalla ricerca</p>
          </div>
        )}

        {activeDoc && isDemoHtmlDoc && (
          <div className="absolute inset-0 overflow-auto">
            <DemoVaultDocumentPreview vaultDoc={activeDoc} className="min-h-full" />
          </div>
        )}

        {activeDoc && !isDemoHtmlDoc && loading && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-500">
            <Loader2 size={24} className="animate-spin mr-2" />
            Caricamento...
          </div>
        )}

        {activeDoc && !isDemoHtmlDoc && error && (
          <div className="absolute inset-0 flex items-center justify-center text-red-600 text-sm px-4 text-center">
            {error}
          </div>
        )}

        {activeDoc && !isDemoHtmlDoc && !loading && !error && blobUrl && isPdf && (
          <iframe
            src={blobUrl}
            title={activeDoc.filename}
            className="absolute inset-0 w-full h-full border-0 bg-white"
          />
        )}

        {activeDoc && !isDemoHtmlDoc && !loading && !error && blobUrl && isImage && (
          <div className="absolute inset-0 overflow-auto flex items-start justify-center p-4">
            <img src={blobUrl} alt={activeDoc.filename} className="max-w-full object-contain rounded shadow-lg" />
          </div>
        )}

        {activeDoc && !isDemoHtmlDoc && !loading && !error && blobUrl && !isPdf && !isImage && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">
            Anteprima non disponibile
          </div>
        )}
      </div>
    </div>
  );
};
