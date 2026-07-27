import React from 'react';
import type { AvailabilityStatus, CatalogProductPricing } from '../../types/catalog';
import { AVAILABILITY_LABELS } from '../../types/catalog';
import { AvailabilityBadge } from './ProductAvailabilityPanel';

function deriveAvailabilityStatus(
  soldInShowroom: boolean,
  inventoryProduct?: { boxesInStock?: number } | null,
  pricing?: CatalogProductPricing | null,
): AvailabilityStatus {
  if (!soldInShowroom) return 'ON_ORDER';
  if (inventoryProduct && (inventoryProduct.boxesInStock ?? 0) > 0) return 'IN_STOCK';
  return (pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN';
}

interface Props {
  soldInShowroom: boolean;
  onDisplay: boolean;
  availabilityStatus: AvailabilityStatus;
  deliveryLeadDays?: number | null;
  deliveryNote?: string | null;
  inventoryProduct?: { boxesInStock?: number } | null;
  onChange: (patch: {
    soldInShowroom?: boolean;
    onDisplay?: boolean;
    availabilityStatus?: AvailabilityStatus;
    deliveryLeadDays?: number | null;
    deliveryNote?: string | null;
  }) => void;
}

const STATUS_OPTIONS: AvailabilityStatus[] = ['IN_STOCK', 'ON_ORDER', 'MADE_TO_ORDER', 'UNKNOWN'];

export function ProductAvailabilityEditor({
  soldInShowroom,
  onDisplay,
  availabilityStatus,
  deliveryLeadDays,
  deliveryNote,
  inventoryProduct,
  onChange,
}: Props) {
  const preview = deriveAvailabilityStatus(soldInShowroom, inventoryProduct, {
    availabilityStatus,
  } as CatalogProductPricing);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Disponibilità</h3>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          Anteprima: <AvailabilityBadge status={preview} />
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer">
        <div>
          <div className="text-sm font-medium text-slate-900">Venduto in sede</div>
          <div className="text-xs text-slate-500">Se disattivato, il prodotto risulta su ordinazione</div>
        </div>
        <input
          type="checkbox"
          checked={soldInShowroom}
          onChange={(e) => onChange({ soldInShowroom: e.target.checked })}
          className="rounded border-slate-300"
        />
      </label>

      <label className="flex items-center justify-between gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer">
        <div>
          <div className="text-sm font-medium text-slate-900">Esposto in showroom</div>
          <div className="text-xs text-slate-500">Visibile come prodotto esposto fisicamente</div>
        </div>
        <input
          type="checkbox"
          checked={onDisplay}
          onChange={(e) => onChange({ onDisplay: e.target.checked })}
          className="rounded border-slate-300"
        />
      </label>

      <div>
        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
          Disponibilità manuale
        </label>
        <select
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
          value={availabilityStatus}
          onChange={(e) => onChange({ availabilityStatus: e.target.value as AvailabilityStatus })}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{AVAILABILITY_LABELS[s]}</option>
          ))}
        </select>
        <p className="text-xs text-slate-400 mt-1">
          Se collegato a inventario con stock, prevale &quot;In magazzino&quot;.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
            Giorni consegna
          </label>
          <input
            type="number"
            min={0}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            value={deliveryLeadDays ?? ''}
            onChange={(e) => onChange({
              deliveryLeadDays: e.target.value === '' ? null : Number(e.target.value),
            })}
          />
        </div>
        <div>
          <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
            Nota consegna
          </label>
          <input
            type="text"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            value={deliveryNote || ''}
            onChange={(e) => onChange({ deliveryNote: e.target.value || null })}
          />
        </div>
      </div>
    </div>
  );
}
