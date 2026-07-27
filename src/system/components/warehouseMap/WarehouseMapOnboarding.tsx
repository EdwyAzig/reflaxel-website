import React, { useState } from 'react';
import { X, ChevronRight, Upload, Grid3x3, QrCode } from 'lucide-react';
import { MAP_ONBOARDING_KEY } from '@cms/types/warehouseMap';

interface WarehouseMapOnboardingProps {
  onUpload: () => void;
  onOpenRackWizard: () => void;
  onDismiss: () => void;
}

const STEPS = [
  { icon: Upload, title: 'Carica planimetria', desc: 'Upload dell\'immagine del magazzino come sfondo.' },
  { icon: Grid3x3, title: 'Libreria elementi', desc: 'Trascina scaffalature, piazzali esterni e dock dalla libreria.' },
  { icon: QrCode, title: 'Stampa QR', desc: 'Vai in QR Studio per stampare etichette LOC: per ogni slot.' },
];

export const WarehouseMapOnboarding: React.FC<WarehouseMapOnboardingProps> = ({
  onUpload,
  onOpenRackWizard,
  onDismiss,
}) => {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  const finish = () => {
    localStorage.setItem(MAP_ONBOARDING_KEY, '1');
    onDismiss();
  };

  const next = () => {
    if (step === 0) onUpload();
    if (step === 1) onOpenRackWizard();
    if (step >= STEPS.length - 1) {
      finish();
      return;
    }
    setStep((s) => s + 1);
  };

  const Icon = current.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
      <div className="w-full max-w-md rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-[var(--border)]">
          <span className="text-xs font-bold text-[var(--text-muted)]">Guida · {step + 1}/{STEPS.length}</span>
          <button type="button" onClick={finish} className="p-1"><X size={16} /></button>
        </div>
        <div className="p-6 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--accent)]/15 flex items-center justify-center text-[var(--accent)]">
            <Icon size={28} />
          </div>
          <h3 className="text-lg font-black">{current.title}</h3>
          <p className="text-sm text-[var(--text-muted)]">{current.desc}</p>
        </div>
        <div className="flex gap-2 p-4 border-t border-[var(--border)]">
          <button type="button" onClick={finish} className="px-4 py-2 text-sm font-bold text-[var(--text-muted)]">Salta</button>
          <button type="button" onClick={next} className="flex-1 flex items-center justify-center gap-1 py-2.5 rounded-xl bg-[var(--accent)] text-white font-bold text-sm">
            {step < STEPS.length - 1 ? 'Avanti' : 'Fine'} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export function shouldShowMapOnboarding(): boolean {
  return typeof localStorage !== 'undefined' && !localStorage.getItem(MAP_ONBOARDING_KEY);
}
