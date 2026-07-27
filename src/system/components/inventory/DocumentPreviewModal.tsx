import React, { useEffect, useState } from 'react';
import { X, Download, ExternalLink, Loader2 } from 'lucide-react';
import type { VaultDocument } from '@cms/types';
import { api } from '@cms/services/api';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { DemoVaultDocumentPreview, getVaultDemoDocumentId } from '@cms/demo/supplierDocuments/DemoVaultDocumentPreview';

interface DocumentPreviewModalProps {
  doc: VaultDocument | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ doc, onClose }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDemoHtmlDoc = IS_WEBSITE_DEMO && doc && !!getVaultDemoDocumentId(doc);

  useEffect(() => {
    if (!doc || isDemoHtmlDoc) {
      setBlobUrl(null);
      setLoading(false);
      setError(null);
      return undefined;
    }

    let revoked: string | null = null;
    setLoading(true);
    setError(null);

    api.fetchInventoryDocumentBlob(doc.id, doc.source)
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
  }, [doc?.id, doc?.source, isDemoHtmlDoc]);

  if (!doc) return null;

  const isPdf = doc.mimeType === 'application/pdf' || doc.filename.toLowerCase().endsWith('.pdf');
  const isImage = doc.mimeType?.startsWith('image/');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <div className="min-w-0">
            <p className="font-bold text-slate-900 truncate">{doc.filename}</p>
            <p className="text-xs text-slate-500">
              {doc.source === 'EMAIL' ? 'Da email' : 'Caricato'} · {doc.detectedType || 'Non classificato'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isDemoHtmlDoc && blobUrl && (
              <>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                  title="Apri in nuova scheda"
                >
                  <ExternalLink size={18} />
                </a>
                <a
                  href={blobUrl}
                  download={doc.filename}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                  title="Scarica"
                >
                  <Download size={18} />
                </a>
              </>
            )}
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-slate-100 min-h-[400px]">
          {isDemoHtmlDoc && <DemoVaultDocumentPreview vaultDoc={doc} className="min-h-[70vh]" />}

          {!isDemoHtmlDoc && loading && (
            <div className="flex items-center justify-center h-64 text-slate-500">
              <Loader2 size={24} className="animate-spin mr-2" />
              Caricamento anteprima...
            </div>
          )}
          {!isDemoHtmlDoc && error && (
            <div className="flex items-center justify-center h-64 text-red-600 text-sm">{error}</div>
          )}
          {!isDemoHtmlDoc && !loading && !error && blobUrl && isPdf && (
            <iframe src={blobUrl} title={doc.filename} className="w-full h-[70vh] border-0" />
          )}
          {!isDemoHtmlDoc && !loading && !error && blobUrl && isImage && (
            <div className="flex items-center justify-center p-4 min-h-[400px]">
              <img src={blobUrl} alt={doc.filename} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow" />
            </div>
          )}
          {!isDemoHtmlDoc && !loading && !error && blobUrl && !isPdf && !isImage && (
            <div className="flex items-center justify-center h-64 text-slate-500">
              Anteprima non disponibile per questo tipo di file
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
