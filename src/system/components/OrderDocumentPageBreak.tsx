import React from 'react';

/** Separatore visibile in anteprima tra pagina 1 (DDT) e pagina 2 (clausole). Nascosto in stampa/PDF. */
export const OrderDocumentPageBreak: React.FC = () => (
  <div
    className="print:hidden flex items-center gap-3 py-1 shrink-0"
    aria-hidden="true"
  >
    <div className="flex-1 h-px bg-slate-500" />
    <span className="text-xs font-bold uppercase tracking-wide text-white whitespace-nowrap px-2 py-1 rounded bg-slate-600">
      Pagina 2 — Condizioni generali
    </span>
    <div className="flex-1 h-px bg-slate-500" />
  </div>
);
