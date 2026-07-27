import React from 'react';
import { MapPin } from 'lucide-react';

interface WarehouseMapHighlightBannerProps {
  code: string;
  visible: boolean;
  label?: string;
}

export const WarehouseMapHighlightBanner: React.FC<WarehouseMapHighlightBannerProps> = ({
  code,
  visible,
  label,
}) => {
  if (!visible || (!code && !label)) return null;
  const text = label || code.replace(/^LOC:/i, '');
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 animate-in fade-in slide-in-from-top-2 duration-300 pointer-events-none">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500 text-white shadow-lg font-bold text-sm">
        <MapPin size={16} />
        {label ? `Trovato: ${text}` : `Sei qui: ${text}`}
      </div>
    </div>
  );
};
