import React, { useRef, useState } from 'react';
import { Loader2, Upload, X, FileText } from 'lucide-react';
import { api } from '../../services/api';

interface Props {
  label: string;
  value?: string | null;
  onChange: (url: string) => void;
  kind?: 'image' | 'pdf';
  accept?: string;
}

export function CatalogFileUpload({
  label,
  value,
  onChange,
  kind = 'image',
  accept,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultAccept = kind === 'pdf' ? 'application/pdf,.pdf' : 'image/*';

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const { url } = await api.uploadCatalogAsset(file, kind);
      onChange(url);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore upload');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-2">
      <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">{label}</label>

      {value ? (
        <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl bg-slate-50">
          {kind === 'image' ? (
            <img src={value} alt="" className="w-16 h-16 object-cover rounded-lg bg-white" />
          ) : (
            <div className="w-16 h-16 flex items-center justify-center bg-white rounded-lg text-slate-500">
              <FileText size={24} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-700 truncate">{value.split('/').pop()}</p>
            {kind === 'pdf' && (
              <a href={value} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                Apri PDF
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
            aria-label="Rimuovi"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-colors"
        >
          {uploading ? (
            <Loader2 className="animate-spin mx-auto text-slate-400" size={24} />
          ) : (
            <>
              <Upload className="mx-auto text-slate-400 mb-2" size={24} />
              <p className="text-sm text-slate-600">
                Trascina {kind === 'pdf' ? 'un PDF' : "un'immagine"} o clicca per caricare
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept || defaultAccept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />

      <input
        type="text"
        className="w-full border-b border-slate-200 p-2 pl-0 bg-transparent focus:border-slate-900 focus:ring-0 text-xs text-slate-400"
        placeholder="O incolla URL..."
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
