import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import {
  CalculatorApplyPayload,
  computeLinearSaleTotals,
  computePerimeter,
} from '@cms/utils/showroomCalculators';
import { MobileQuantityStepper } from '@cms/components/mobile/MobileQuantityStepper';
import { CalculatorField, PresetChips } from './CalculatorField';
import { CalculatorFooterState } from './CalculatorResultsFooter';

interface LinearMeterCalculatorPanelProps {
  defaultVat: number;
  defaultWastePercent: number;
  onFooterChange: (state: CalculatorFooterState, payload?: CalculatorApplyPayload) => void;
  onApplyReady?: (payload: CalculatorApplyPayload) => void;
}

type InputMode = 'direct' | 'perimeter';
type PackageProfile = 'longBar' | 'ceramicPiece';

interface LinearRoomEntry {
  id: string;
  name: string;
  lengthM: number;
  widthM: number;
  doorWidths: number[];
}

const LONG_BAR_PRESETS = [
  { value: 4, label: '4 m' },
  { value: 4.5, label: '4.5 m' },
  { value: 5, label: '5 m' },
  { value: 6, label: '6 m' },
  { value: 8, label: '8 m' },
  { value: 10, label: '10 m' },
];

const CERAMIC_PIECE_PRESETS = [
  { value: 0.6, label: '60 cm' },
  { value: 1.0, label: '100 cm' },
  { value: 1.2, label: '120 cm' },
];

const DOOR_WIDTH_PRESETS = [
  { value: 0.7, label: '70 cm' },
  { value: 0.8, label: '80 cm' },
  { value: 0.9, label: '90 cm' },
  { value: 1.0, label: '100 cm' },
];

const WASTE_PRESETS = [
  { value: 8, label: 'Min 8%' },
  { value: 10, label: 'Battiscopa 10%' },
  { value: 15, label: 'Angoli 15%' },
];

const VAT_OPTIONS = [22, 10, 4, 0];

function newRoom(): LinearRoomEntry {
  return { id: crypto.randomUUID(), name: '', lengthM: 0, widthM: 0, doorWidths: [0.9] };
}

function roomPerimeter(room: LinearRoomEntry): number {
  return computePerimeter(room.lengthM, room.widthM, room.doorWidths);
}

export const LinearMeterCalculatorPanel: React.FC<LinearMeterCalculatorPanelProps> = ({
  defaultVat,
  defaultWastePercent,
  onFooterChange,
  onApplyReady,
}) => {
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  const [inputMode, setInputMode] = useState<InputMode>('direct');
  const [appliedPerimeter, setAppliedPerimeter] = useState<number | null>(null);
  const [roomsOpen, setRoomsOpen] = useState(isMobile);
  const [rooms, setRooms] = useState<LinearRoomEntry[]>([newRoom()]);

  const [mlRequired, setMlRequired] = useState<number>(0);
  const [packageProfile, setPackageProfile] = useState<PackageProfile>('longBar');
  const [pieceLengthM, setPieceLengthM] = useState<number>(4.5);
  const [wastePercent, setWastePercent] = useState<number>(defaultWastePercent);
  const [spareBarPerRoom, setSpareBarPerRoom] = useState<boolean>(true);
  const [pricePerMl, setPricePerMl] = useState<number>(0);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [vatRate, setVatRate] = useState<number>(defaultVat);

  const activeRooms = useMemo(
    () => rooms.filter((r) => roomPerimeter(r) > 0),
    [rooms],
  );

  const roomsTotalMl = useMemo(
    () => Number(activeRooms.reduce((sum, r) => sum + roomPerimeter(r), 0).toFixed(2)),
    [activeRooms],
  );

  const roomCount = activeRooms.length;

  const pieceLengthPresets =
    packageProfile === 'longBar' ? LONG_BAR_PRESETS : CERAMIC_PIECE_PRESETS;

  const results = useMemo(
    () =>
      computeLinearSaleTotals({
        ml: mlRequired,
        pieceLengthM,
        pricePerMl,
        discountPercent,
        vatRate,
        wastePercent,
        roomCount: spareBarPerRoom ? roomCount : 0,
        spareBarPerRoom,
      }),
    [
      mlRequired,
      pieceLengthM,
      pricePerMl,
      discountPercent,
      vatRate,
      wastePercent,
      roomCount,
      spareBarPerRoom,
    ],
  );

  const applyPayload: CalculatorApplyPayload = useMemo(
    () => ({
      mode: 'linear',
      billingMl: results.ml,
      actualMl: results.actualMl,
      piecesNeeded: results.piecesNeeded,
      unitPrice: pricePerMl,
    }),
    [results, pricePerMl],
  );

  useEffect(() => {
    onFooterChange(
      { mode: 'linear', linear: results, vatRate, discountPercent },
      applyPayload,
    );
    onApplyReady?.(applyPayload);
  }, [results, vatRate, discountPercent, applyPayload, onFooterChange, onApplyReady]);

  const updateRoom = (id: string, patch: Partial<LinearRoomEntry>) => {
    setRooms((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const updateRoomDoor = (roomId: string, doorIndex: number, value: number) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const doorWidths = [...r.doorWidths];
        doorWidths[doorIndex] = value;
        return { ...r, doorWidths };
      }),
    );
  };

  const addRoomDoor = (roomId: string) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId ? { ...r, doorWidths: [...r.doorWidths, 0.9] } : r,
      ),
    );
  };

  const removeRoomDoor = (roomId: string, doorIndex: number) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId || r.doorWidths.length <= 1) return r;
        return { ...r, doorWidths: r.doorWidths.filter((_, i) => i !== doorIndex) };
      }),
    );
  };

  const handlePackageProfileChange = (profile: PackageProfile) => {
    setPackageProfile(profile);
    setPieceLengthM(profile === 'longBar' ? 4.5 : 0.6);
  };

  return (
    <div className="space-y-5 pb-2">
      <div className="flex rounded-xl bg-slate-100 p-1 gap-1">
        <button
          type="button"
          onClick={() => setInputMode('direct')}
          className={`flex-1 py-3 px-3 rounded-lg text-sm font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
            inputMode === 'direct' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          Diretto
        </button>
        <button
          type="button"
          onClick={() => setInputMode('perimeter')}
          className={`flex-1 py-3 px-3 rounded-lg text-sm font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
            inputMode === 'perimeter' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          Stanze
        </button>
      </div>

      {appliedPerimeter !== null && inputMode === 'direct' && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-emerald-800">
            Perimetro applicato: {appliedPerimeter.toFixed(2)} ml
            {roomCount > 0 && spareBarPerRoom && (
              <span className="text-emerald-600 font-medium"> · {roomCount} stanze</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => setAppliedPerimeter(null)}
            className="text-xs font-bold text-emerald-600 min-h-[44px] px-2"
          >
            ✕
          </button>
        </div>
      )}

      {inputMode === 'perimeter' ? (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setRoomsOpen((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 bg-slate-50 hover:bg-slate-100 transition-colors text-left min-h-[52px]"
          >
            <span className="text-sm font-bold text-slate-700">
              Perimetro stanze
              {roomsTotalMl > 0 && (
                <span className="ml-2 text-emerald-600 font-extrabold">
                  {roomCount} stanze · {roomsTotalMl.toFixed(2)} ml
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

                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Porte</p>
                    {room.doorWidths.map((width, doorIdx) => (
                      <div key={doorIdx} className="space-y-2">
                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <CalculatorField
                              label={`Porta ${doorIdx + 1} (m)`}
                              value={width}
                              onChange={(v) => updateRoomDoor(room.id, doorIdx, v)}
                              placeholder="0.90"
                            />
                          </div>
                          {room.doorWidths.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeRoomDoor(room.id, doorIdx)}
                              className="p-2 text-red-400 hover:text-red-600 rounded-lg min-h-[52px] min-w-[44px] flex items-center justify-center"
                              aria-label="Rimuovi porta"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                        <PresetChips
                          options={DOOR_WIDTH_PRESETS}
                          selected={width}
                          onSelect={(v) => updateRoomDoor(room.id, doorIdx, v)}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addRoomDoor(room.id)}
                      className="flex items-center gap-2 text-sm font-bold text-emerald-600 min-h-[44px] active:scale-[0.98]"
                    >
                      <Plus size={16} /> Aggiungi porta
                    </button>
                  </div>

                  {roomPerimeter(room) > 0 && (
                    <p className="text-xs text-slate-500">
                      Perimetro netto: <strong>{roomPerimeter(room).toFixed(2)} ml</strong>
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
                  disabled={roomsTotalMl <= 0}
                  onClick={() => {
                    setMlRequired(roomsTotalMl);
                    setAppliedPerimeter(roomsTotalMl);
                    setInputMode('direct');
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 min-h-[48px] active:scale-[0.98]"
                >
                  Usa totale {roomsTotalMl > 0 ? `${roomsTotalMl.toFixed(2)} ml` : ''}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <MobileQuantityStepper
          label="ML Richiesti"
          value={mlRequired || ''}
          onChange={(v) => setMlRequired(parseFloat(v) || 0)}
          onDecrement={() => setMlRequired((v) => Math.max(0, Number((v - 0.5).toFixed(2))))}
          onIncrement={() => setMlRequired((v) => Number((v + 0.5).toFixed(2)))}
        />
      )}

      <div className="space-y-2">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tipo confezione</p>
        <div className="flex rounded-xl bg-slate-100 p-1 gap-1">
          <button
            type="button"
            onClick={() => handlePackageProfileChange('longBar')}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
              packageProfile === 'longBar' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
            }`}
          >
            Barra lunga (4–10 m)
          </button>
          <button
            type="button"
            onClick={() => handlePackageProfileChange('ceramicPiece')}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
              packageProfile === 'ceramicPiece' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'
            }`}
          >
            Pezzo ceramica
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <CalculatorField
            label="Lunghezza pezzo / barra (m)"
            value={pieceLengthM}
            onChange={setPieceLengthM}
            placeholder={packageProfile === 'longBar' ? '4.50' : '0.60'}
          />
          <PresetChips
            options={pieceLengthPresets}
            selected={pieceLengthM}
            onSelect={setPieceLengthM}
          />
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

      <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 min-h-[52px] cursor-pointer active:scale-[0.99]">
        <input
          type="checkbox"
          checked={spareBarPerRoom}
          onChange={(e) => setSpareBarPerRoom(e.target.checked)}
          className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <div>
          <p className="text-sm font-bold text-slate-800">Scorta +1 asta per stanza</p>
          <p className="text-xs text-slate-500">
            Metodo PaviPro: aggiunge un pezzo extra per ogni stanza misurata
            {roomCount > 0 ? ` (${roomCount} stanze)` : ''}
          </p>
        </div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <CalculatorField
          label="Prezzo listino / ml"
          value={pricePerMl}
          onChange={setPricePerMl}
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
