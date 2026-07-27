import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { Product } from '@cms/types';
import { FALLBACK_MATERIAL_CATEGORIES } from '@cms/utils/materialCategories';
import {
  CalculatorApplyPayload,
  computeRoomArea,
  computeSqmSaleTotals,
} from '@cms/utils/showroomCalculators';
import { MobileQuantityStepper } from '@cms/components/mobile/MobileQuantityStepper';
import { CalculatorField, PresetChips } from './CalculatorField';
import { CalculatorFooterState } from './CalculatorResultsFooter';
import { ProductPickerField } from './ProductPickerField';

interface RoomEntry {
  id: string;
  name: string;
  lengthM: number;
  widthM: number;
}

interface SqmCalculatorPanelProps {
  defaultVat: number;
  defaultWastePercent: number;
  initialProduct?: Product | null;
  onFooterChange: (state: CalculatorFooterState, payload?: CalculatorApplyPayload) => void;
  onApplyReady?: (payload: CalculatorApplyPayload) => void;
}

const WASTE_PRESETS = [
  { value: 5, label: 'Dritta 5%' },
  { value: 10, label: 'Pavimento 10%' },
  { value: 15, label: 'Diagonale 15%' },
  { value: 20, label: 'Spina 20%' },
];

const VAT_OPTIONS = [22, 10, 4, 0];

function newRoom(): RoomEntry {
  return { id: crypto.randomUUID(), name: '', lengthM: 0, widthM: 0 };
}

export const SqmCalculatorPanel: React.FC<SqmCalculatorPanelProps> = ({
  defaultVat,
  defaultWastePercent,
  initialProduct,
  onFooterChange,
  onApplyReady,
}) => {
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const [rooms, setRooms] = useState<RoomEntry[]>([newRoom()]);
  const [roomsOpen, setRoomsOpen] = useState(isMobile);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(initialProduct ?? null);
  const [piecesPerBox, setPiecesPerBox] = useState<number>(0);

  const [priceSqM, setPriceSqM] = useState<number>(initialProduct?.priceGross ?? 0);
  const [sqm, setSqm] = useState<number>(0);
  const [m2PerBox, setM2PerBox] = useState<number>(
    initialProduct?.m2PerBox && initialProduct.m2PerBox > 0 ? initialProduct.m2PerBox : 1.44,
  );
  const [wastePercent, setWastePercent] = useState<number>(defaultWastePercent);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [vatRate, setVatRate] = useState<number>(defaultVat);

  useEffect(() => {
    if (initialProduct) {
      setSelectedProduct(initialProduct);
      if (initialProduct.priceGross > 0) setPriceSqM(initialProduct.priceGross);
      if (initialProduct.m2PerBox > 0) setM2PerBox(initialProduct.m2PerBox);
    }
  }, [initialProduct]);

  const roomsTotal = useMemo(
    () =>
      Number(
        rooms
          .reduce((sum, r) => sum + computeRoomArea(r.lengthM, r.widthM), 0)
          .toFixed(2),
      ),
    [rooms],
  );

  const results = useMemo(
    () =>
      computeSqmSaleTotals({
        sqm,
        m2PerBox,
        pricePerSqm: priceSqM,
        discountPercent,
        vatRate,
        wastePercent,
      }),
    [sqm, m2PerBox, priceSqM, discountPercent, vatRate, wastePercent],
  );

  const applyPayload: CalculatorApplyPayload = useMemo(
    () => ({
      mode: 'sqm',
      billingSqm: results.requestedSqm,
      quantitySqm: results.actualSqm,
      quantityBoxes: results.totalBoxes,
      unitPrice: priceSqM,
      productId: selectedProduct?.id,
      productCode: selectedProduct?.code,
    }),
    [results, priceSqM, selectedProduct],
  );

  useEffect(() => {
    onFooterChange(
      { mode: 'sqm', sqm: results, vatRate, discountPercent },
      applyPayload,
    );
    onApplyReady?.(applyPayload);
  }, [results, vatRate, discountPercent, applyPayload, onFooterChange, onApplyReady]);

  const updateRoom = (id: string, patch: Partial<RoomEntry>) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    if (product.priceGross > 0) setPriceSqM(product.priceGross);
    if (product.m2PerBox > 0) setM2PerBox(product.m2PerBox);
  };

  return (
    <div className="space-y-5 pb-2">
      <ProductPickerField
        categories={FALLBACK_MATERIAL_CATEGORIES}
        selectedProduct={selectedProduct}
        onSelect={handleProductSelect}
        onClear={() => setSelectedProduct(null)}
        piecesPerBox={piecesPerBox}
        onSuggestSqmPerBox={setM2PerBox}
      />

      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setRoomsOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3.5 bg-slate-50 hover:bg-slate-100 transition-colors text-left min-h-[52px]"
        >
          <span className="text-sm font-bold text-slate-700">
            Aree stanze
            {roomsTotal > 0 && (
              <span className="ml-2 text-emerald-600 font-extrabold">
                {rooms.filter((r) => computeRoomArea(r.lengthM, r.widthM) > 0).length} stanze · {roomsTotal.toFixed(2)} m²
              </span>
            )}
          </span>
          <span className="text-xs text-slate-400">{roomsOpen ? '▲' : '▼'}</span>
        </button>
        {roomsOpen && (
          <div className="p-4 space-y-4 border-t border-slate-200">
            {rooms.map((room, idx) => (
              <div key={room.id} className="rounded-xl border border-slate-100 bg-white p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    placeholder={`Stanza ${idx + 1}`}
                    className="flex-1 text-sm font-bold text-slate-700 bg-transparent outline-none border-b border-slate-200 pb-1 min-h-[40px]"
                    value={room.name}
                    onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                  />
                  {rooms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRooms((prev) => prev.filter((r) => r.id !== room.id))}
                      className="p-2 text-red-400 hover:text-red-600 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                      aria-label="Rimuovi stanza"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CalculatorField
                    label="Lunghezza (m)"
                    value={room.lengthM}
                    onChange={(v) => updateRoom(room.id, { lengthM: v })}
                    placeholder="0.00"
                  />
                  <CalculatorField
                    label="Larghezza (m)"
                    value={room.widthM}
                    onChange={(v) => updateRoom(room.id, { widthM: v })}
                    placeholder="0.00"
                  />
                </div>
                {computeRoomArea(room.lengthM, room.widthM) > 0 && (
                  <p className="text-xs text-slate-500">
                    Area: <strong>{computeRoomArea(room.lengthM, room.widthM).toFixed(2)} m²</strong>
                  </p>
                )}
              </div>
            ))}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setRooms((prev) => [...prev, newRoom()])}
                className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold rounded-xl border-2 border-dashed border-slate-200 text-slate-600 min-h-[48px] active:scale-[0.98]"
              >
                <Plus size={16} /> Aggiungi stanza
              </button>
              <button
                type="button"
                disabled={roomsTotal <= 0}
                onClick={() => setSqm(roomsTotal)}
                className="flex-1 px-4 py-3 text-sm font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 min-h-[48px] active:scale-[0.98]"
              >
                Usa totale {roomsTotal > 0 ? `${roomsTotal.toFixed(2)} m²` : ''}
              </button>
            </div>
          </div>
        )}
      </div>

      <MobileQuantityStepper
        label="MQ Richiesti"
        value={sqm || ''}
        onChange={(v) => setSqm(parseFloat(v) || 0)}
        onDecrement={() => setSqm((v) => Math.max(0, Number((v - 0.5).toFixed(2))))}
        onIncrement={() => setSqm((v) => Number((v + 0.5).toFixed(2)))}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CalculatorField
          label="Prezzo listino m²"
          value={priceSqM}
          onChange={setPriceSqM}
          placeholder="0.00"
          suffix="€"
        />
        <CalculatorField
          label="Sconto"
          value={discountPercent}
          onChange={setDiscountPercent}
          placeholder="0"
          max={100}
          step={1}
          suffix="%"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <CalculatorField
            label="MQ per collo"
            value={m2PerBox}
            onChange={setM2PerBox}
            placeholder="1.44"
            icon={Layers}
          />
          {selectedProduct?.format && (
            <div className="mt-2">
              <CalculatorField
                label="Pezzi per scatola (per suggerimento)"
                value={piecesPerBox}
                onChange={setPiecesPerBox}
                placeholder="es. 4"
                step={1}
              />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <CalculatorField
            label="Sfrido %"
            value={wastePercent}
            onChange={setWastePercent}
            placeholder="10"
            max={100}
            step={1}
            suffix="%"
          />
          <PresetChips
            options={WASTE_PRESETS}
            selected={wastePercent}
            onSelect={setWastePercent}
          />
        </div>
      </div>

      <div>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">IVA</p>
        <div className="flex flex-wrap gap-2">
          {VAT_OPTIONS.map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setVatRate(rate)}
              className={`px-4 py-2.5 text-sm font-bold rounded-xl border min-h-[44px] active:scale-[0.98] ${
                vatRate === rate
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {rate}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
