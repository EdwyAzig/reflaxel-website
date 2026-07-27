import React, { useCallback, useRef, useState } from 'react';
import { CloudUpload, Loader2, FileUp } from 'lucide-react';
import { isAllowedVaultFile } from '@cms/utils/documentVaultSettings';

interface DocumentUploadZoneProps {
  onUpload: (files: File[]) => Promise<void>;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export const DocumentUploadZone: React.FC<DocumentUploadZoneProps> = ({
  onUpload,
  disabled,
  onError,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFiles = useCallback(async (fileList: FileList | null) => {
    if (!fileList?.length || disabled || uploading) return;

    const all = Array.from(fileList);
    const files = all.filter(isAllowedVaultFile);
    const rejected = all.length - files.length;

    if (!files.length) {
      onError?.('Nessun file supportato. Usa PDF, JPG o PNG.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (rejected > 0) {
      onError?.(`${rejected} file ignorati (tipo non supportato).`);
    }

    setUploading(true);
    try {
      await onUpload(files);
      if (inputRef.current) inputRef.current.value = '';
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Errore durante il caricamento';
      onError?.(msg);
    } finally {
      setUploading(false);
    }
  }, [disabled, onError, onUpload, uploading]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`border-2 border-dashed rounded-2xl p-5 text-center transition-colors ${
        dragging
          ? 'border-blue-400 bg-blue-50'
          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
      } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-col items-center gap-3">
        {uploading ? (
          <Loader2 size={32} className="text-blue-600 animate-spin" />
        ) : (
          <CloudUpload size={32} className="text-slate-400" />
        )}
        <div>
          <p className="font-bold text-slate-800">
            {uploading ? 'Caricamento in corso...' : 'Trascina qui i documenti'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            PDF, JPG o PNG — fino a 50 file (compatibile Windows)
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
        >
          <FileUp size={16} />
          Scegli file
        </button>
      </div>
    </div>
  );
};
