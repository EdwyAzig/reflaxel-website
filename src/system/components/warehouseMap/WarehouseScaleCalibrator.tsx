import React, { useEffect, useState } from 'react';
import { Ruler } from 'lucide-react';
import type { Point } from '@cms/utils/mapEditor';
import { distanceBetweenPoints, metersPerUnitFromCalibration } from '@cms/utils/mapEditor';

interface WarehouseScaleCalibratorProps {
  metersPerUnit?: number | null;
  calibrationPoints: Point[];
  calibrating: boolean;
  onStartCalibration: () => void;
  onCancelCalibration: () => void;
  onApplyCalibration: (metersPerUnit: number, realMeters: number) => Promise<void>;
}

export const WarehouseScaleCalibrator: React.FC<WarehouseScaleCalibratorProps> = ({
  calibrationPoints,
  calibrating,
  onCancelCalibration,
  onApplyCalibration,
}) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [realMeters, setRealMeters] = useState('5');
  const [busy, setBusy] = useState(false);

  const unitDistance =
    calibrationPoints.length >= 2
      ? distanceBetweenPoints(calibrationPoints[0], calibrationPoints[1])
      : null;

  useEffect(() => {
    if (calibrating && calibrationPoints.length >= 2) {
      setDialogOpen(true);
    }
  }, [calibrating, calibrationPoints.length]);

  const handleApply = async () => {
    if (calibrationPoints.length < 2) return;
    const m = Number(realMeters);
    const mpu = metersPerUnitFromCalibration(calibrationPoints[0], calibrationPoints[1], m);
    if (!mpu) return;
    setBusy(true);
    try {
      await onApplyCalibration(mpu, m);
      setDialogOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    setDialogOpen(false);
    onCancelCalibration();
  };

  if (dialogOpen && calibrationPoints.length >= 2) {
    const previewMpu = metersPerUnitFromCalibration(
      calibrationPoints[0],
      calibrationPoints[1],
      Number(realMeters) || 0,
    );
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="w-full max-w-sm rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] p-5 space-y-4 shadow-2xl">
          <h3 className="font-black flex items-center gap-2 text-slate-900">
            <Ruler size={18} className="text-sky-600" /> Calibra scala
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Hai selezionato due punti sulla planimetria ({Math.round(unitDistance ?? 0)} unità mappa).
            Inserisci la distanza reale tra essi.
          </p>
          <label className="block text-xs font-bold text-slate-500">
            Distanza reale (metri)
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={realMeters}
              onChange={(e) => setRealMeters(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              autoFocus
            />
          </label>
          {previewMpu != null && Number(realMeters) > 0 && (
            <p className="text-xs font-mono text-indigo-600 bg-indigo-50 rounded-lg px-3 py-2">
              Scala: {(previewMpu * 1000).toFixed(2)} mm/unità · 1 unità = {previewMpu.toFixed(3)} m
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={handleCancel} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-sm">
              Annulla
            </button>
            <button
              type="button"
              disabled={busy || !previewMpu}
              onClick={handleApply}
              className="flex-1 py-2.5 rounded-xl bg-sky-600 text-white font-bold text-sm disabled:opacity-50"
            >
              Applica scala
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (calibrating) {
    return (
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-sky-900/95 text-white text-xs px-4 py-2.5 shadow-lg">
        Clicca <strong>2 punti</strong> sulla distanza nota · Esc per annullare
        {calibrationPoints.length === 1 ? ' · punto 1 impostato' : ''}
      </div>
    );
  }

  return null;
};
