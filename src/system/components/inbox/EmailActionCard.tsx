import React from 'react';
import { Sparkles } from 'lucide-react';
import type { PrimaryEmailAction } from '../../inbox/primaryAction';

interface EmailActionCardProps {
  primaryAction: PrimaryEmailAction | null;
  reason?: string;
  isLoading?: boolean;
}

/** Shows only the single recommended action — Reply/Mark handled/More live in the action bar */
export function EmailActionCard({ primaryAction, reason, isLoading }: EmailActionCardProps) {
  if (isLoading) {
    return (
      <div className="mb-5 p-4 bg-blue-50 border border-blue-100 rounded-xl">
        <p className="text-sm text-slate-500">Analisi azione consigliata...</p>
      </div>
    );
  }

  if (!primaryAction) return null;

  return (
    <div className="mb-5 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles size={15} className="text-blue-600" />
        <h4 className="text-sm font-bold text-blue-900">Azione consigliata</h4>
      </div>
      <p className="text-sm font-semibold text-slate-800">{primaryAction.label}</p>
      <p className="text-xs text-slate-600 mt-0.5">{reason || primaryAction.reason}</p>
    </div>
  );
}
