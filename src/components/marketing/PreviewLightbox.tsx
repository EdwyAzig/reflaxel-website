// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function PreviewLightbox({
  title,
  onClose,
  variant = 'image',
  children,
}: {
  title: string;
  onClose: () => void;
  variant?: 'image' | 'pdf';
  children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const isPdf = variant === 'pdf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 lg:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
        onClick={onClose}
        aria-label={tr("Chiudi anteprima")}
      />

      <div
        className={[
          'relative flex w-full flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl',
          isPdf ? 'max-h-[94vh] max-w-5xl overflow-hidden' : 'max-h-[94vh] max-w-7xl',
        ].join(' ')}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 bg-white px-4 py-3 sm:px-6">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label={tr("Chiudi")}
          >
            <X size={18} />
          </button>
        </div>

        <div
          className={
            isPdf
              ? 'min-h-0 flex-1 overflow-hidden p-3 sm:p-4'
              : 'overflow-auto p-3 sm:p-4 md:p-5'
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
