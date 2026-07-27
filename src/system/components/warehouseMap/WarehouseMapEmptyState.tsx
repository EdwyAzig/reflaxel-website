import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Grid3x3, Plus, Sparkles, Upload } from 'lucide-react';

interface WarehouseMapEmptyStateProps {
  onUploadPlanimetry?: () => void;
  onAddZone?: () => void;
  onOpenRackWizard?: () => void;
  onApplyTemplate?: () => void;
}

export const WarehouseMapEmptyState: React.FC<WarehouseMapEmptyStateProps> = ({
  onUploadPlanimetry,
  onAddZone,
  onOpenRackWizard,
  onApplyTemplate,
}) => (
  <div className="absolute inset-0 flex items-center justify-center z-10 p-6 pointer-events-none">
    <div className="pointer-events-auto text-center max-w-md px-6 py-8 rounded-2xl bg-white border border-[#c8cdd6] shadow-[0_16px_48px_rgba(15,23,42,0.12)] space-y-4">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-[#eef2f8] flex items-center justify-center text-[#3b6fd9]">
        <Sparkles size={24} />
      </div>
      <div>
        <p className="text-base font-bold text-slate-900">Inizia il layout del magazzino</p>
        <p className="text-xs text-slate-500 leading-relaxed mt-1">
          Carica una planimetria, disegna le aree o genera i primi rack. Puoi sempre modificare in seguito.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
        {onUploadPlanimetry && (
          <ActionButton icon={Upload} label="Carica planimetria" hint="Sfondo scala reale" onClick={onUploadPlanimetry} primary />
        )}
        {onOpenRackWizard && (
          <ActionButton icon={Grid3x3} label="Genera rack" hint="Slot A-01, A-02…" onClick={onOpenRackWizard} />
        )}
        {onAddZone && (
          <ActionButton icon={Plus} label="Aggiungi zona" hint="Area o corsia" onClick={onAddZone} />
        )}
        {onApplyTemplate && (
          <ActionButton icon={Sparkles} label="Template showroom" hint="Layout Aldem demo" onClick={onApplyTemplate} />
        )}
      </div>
      <p className="text-[10px] text-slate-400">
        Suggerimento: premi <kbd className="px-1 py-0.5 rounded border border-slate-200 bg-slate-50 font-semibold">?</kbd> per le scorciatoie
      </p>
    </div>
  </div>
);

function ActionButton({
  icon: Icon,
  label,
  hint,
  onClick,
  primary,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
        primary
          ? 'border-[#3b6fd9]/30 bg-[#eef4ff] hover:bg-[#e4edfc]'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      <Icon size={16} className={primary ? 'text-[#3b6fd9] mt-0.5' : 'text-slate-500 mt-0.5'} />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        <span className="block text-[10px] text-slate-500 mt-0.5">{hint}</span>
      </span>
    </button>
  );
}
