import React from 'react';
import { AlertTriangle, MapPinOff, PackageX } from 'lucide-react';
import type { OrphanPallet } from '@cms/types/warehouseMap';

interface WarehouseMapOpsBannerProps {
  orphanPallets?: OrphanPallet[];
  unregisteredCodes?: string[];
  unplacedCount?: number;
  onFocusInspector?: () => void;
}

export const WarehouseMapOpsBanner: React.FC<WarehouseMapOpsBannerProps> = ({
  orphanPallets = [],
  unregisteredCodes = [],
  unplacedCount = 0,
  onFocusInspector,
}) => {
  const orphanCount = orphanPallets.length + unregisteredCodes.length;
  if (orphanCount === 0 && unplacedCount === 0) return null;

  const parts: string[] = [];
  if (unregisteredCodes.length > 0) parts.push(`${unregisteredCodes.length} codici non registrati`);
  if (orphanPallets.length > 0) parts.push(`${orphanPallets.length} bancali fuori mappa`);
  if (unplacedCount > 0) parts.push(`${unplacedCount} slot da posizionare`);

  return (
    <div className="absolute top-3 left-3 right-3 z-30 pointer-events-none flex justify-center">
      <button
        type="button"
        onClick={onFocusInspector}
        className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 shadow-lg text-xs font-semibold hover:bg-amber-100 max-w-lg"
      >
        <AlertTriangle size={14} className="shrink-0 text-amber-600" />
        <span>{parts.join(' · ')}</span>
        {unplacedCount > 0 && <MapPinOff size={13} className="shrink-0 opacity-70" />}
        {orphanCount > 0 && <PackageX size={13} className="shrink-0 opacity-70" />}
      </button>
    </div>
  );
};
