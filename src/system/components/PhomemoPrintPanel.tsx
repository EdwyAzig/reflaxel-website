import React, { useEffect, useState } from 'react';
import { Bluetooth, BluetoothOff, Loader2, Printer, AlertCircle, Search, FlaskConical } from 'lucide-react';
import { usePhomemoPrinter } from '../hooks/usePhomemoPrinter';
import type { PalletLabelData } from '@cms/types';
import type { QrLabelTemplate } from '@cms/types/qrStudio';
import type { PhomemoPaperType, PhomemoPrintProtocol } from '../utils/phomemoM110';

interface PhomemoPrintPanelProps {
  labels: PalletLabelData[];
  qrImages: Record<string, string>;
  template?: QrLabelTemplate;
  disabled?: boolean;
  compact?: boolean;
}

const PROTOCOL_STORAGE_KEY = 'phomemo-print-protocol';

function suggestProtocol(serviceUuid: string | null): PhomemoPrintProtocol {
  const saved = localStorage.getItem(PROTOCOL_STORAGE_KEY) as PhomemoPrintProtocol | null;
  if (saved === 'm110' || saved === 'm110-blocks' || saved === 'm02' || saved === 'm-series') {
    return saved;
  }
  const svc = String(serviceUuid || '').toLowerCase();
  if (svc.includes('ff00')) return 'm02';
  return 'm110';
}

export const PhomemoPrintPanel: React.FC<PhomemoPrintPanelProps> = ({
  labels,
  qrImages,
  template,
  disabled = false,
  compact = false,
}) => {
  const {
    supported,
    connected,
    deviceName,
    serviceUuid,
    connecting,
    printing,
    lastError,
    unsupportedReason,
    progress,
    connect,
    disconnect,
    printLabels,
    printTestPattern,
  } = usePhomemoPrinter();

  const [density, setDensity] = useState(10);
  const [paperType, setPaperType] = useState<PhomemoPaperType>('gap');
  const [protocol, setProtocol] = useState<PhomemoPrintProtocol>(() => {
    const saved = localStorage.getItem(PROTOCOL_STORAGE_KEY) as PhomemoPrintProtocol | null;
    return saved === 'm110' || saved === 'm110-blocks' || saved === 'm02' || saved === 'm-series'
      ? saved
      : 'm110';
  });
  const [printError, setPrintError] = useState<string | null>(null);

  useEffect(() => {
    if (connected && serviceUuid) {
      setProtocol(suggestProtocol(serviceUuid));
    }
  }, [connected, serviceUuid]);

  const printOptions = {
    density: Math.min(15, Math.max(1, density)),
    paperType,
    protocol,
  };

  const canPrint = supported && connected && labels.length > 0 && !disabled && !printing;
  const canTest = supported && connected && !printing;

  const handleConnect = async (showAllDevices = false) => {
    setPrintError(null);
    try {
      await connect({ showAllDevices });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Connessione fallita';
      if (!msg.includes('cancelled') && !msg.includes('canceled')) {
        setPrintError(msg);
      }
    }
  };

  const handlePrint = async () => {
    if (!canPrint) return;
    setPrintError(null);
    try {
      await printLabels(labels, qrImages, { ...printOptions, template });
    } catch (e: unknown) {
      setPrintError(e instanceof Error ? e.message : 'Stampa fallita');
    }
  };

  const handleTestPrint = async () => {
    if (!canTest) return;
    setPrintError(null);
    try {
      await printTestPattern(printOptions);
    } catch (e: unknown) {
      setPrintError(e instanceof Error ? e.message : 'Test stampa fallito');
    }
  };

  if (!supported) {
    return (
      <div className={`rounded-xl border border-amber-200 bg-amber-50 text-amber-900 ${compact ? 'p-3' : 'p-4'}`}>
        <div className="flex items-start gap-2 text-sm">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Stampa Bluetooth non disponibile</p>
            <p className="text-xs mt-1 opacity-90">{unsupportedReason}</p>
            <p className="text-xs mt-1 opacity-80">Usa Scarica PDF e l&apos;app Phomemo come alternativa.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-3 space-y-2' : 'p-4 space-y-3'}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className={`font-black text-slate-800 flex items-center gap-2 ${compact ? 'text-sm' : ''}`}>
          {connected ? (
            <Bluetooth size={compact ? 16 : 18} className="text-indigo-600" />
          ) : (
            <BluetoothOff size={compact ? 16 : 18} className="text-slate-400" />
          )}
          Phomemo BLE
        </h3>
        {connected && (
          <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            Connessa
          </span>
        )}
      </div>

      {deviceName && (
        <p className="text-xs text-slate-600">
          Stampante: <span className="font-bold">{deviceName}</span>
          {serviceUuid && (
            <span className="block text-[10px] text-slate-400 mt-0.5 font-mono truncate">BLE: {serviceUuid}</span>
          )}
        </p>
      )}

      <label className={`flex flex-col gap-1 font-medium text-slate-600 text-xs ${compact ? '' : ''}`}>
        Protocollo
        <select
          className="border rounded-lg py-1.5 px-2 text-sm"
          value={protocol}
          onChange={e => {
            const next = e.target.value as PhomemoPrintProtocol;
            setProtocol(next);
            localStorage.setItem(PROTOCOL_STORAGE_KEY, next);
          }}
        >
          <option value="m110">M110 stream 48 byte (consigliato)</option>
          <option value="m110-blocks">M110 blocchi 43 byte</option>
          <option value="m02">M02 prefix (servizio FF00)</option>
          <option value="m-series">ESC/POS generico</option>
        </select>
      </label>

      {!compact && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="flex flex-col gap-1 font-medium text-slate-600">
            Densità
            <input
              type="range"
              min={1}
              max={15}
              value={density}
              onChange={e => setDensity(Number(e.target.value))}
              className="accent-indigo-600"
            />
          </label>
          <label className="flex flex-col gap-1 font-medium text-slate-600">
            Carta
            <select
              className="border rounded-lg py-1.5 px-2 text-sm"
              value={paperType}
              onChange={e => setPaperType(e.target.value as PhomemoPaperType)}
            >
              <option value="gap">Etichette con gap</option>
              <option value="continuous">Continua</option>
              <option value="marks">Con marche</option>
            </select>
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!connected ? (
          <>
            <button
              type="button"
              onClick={() => handleConnect(false)}
              disabled={connecting}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-3 py-2 rounded-lg font-bold text-sm"
            >
              {connecting ? <Loader2 size={16} className="animate-spin" /> : <Bluetooth size={16} />}
              {connecting ? 'Connessione…' : 'Connetti Phomemo'}
            </button>
            <button
              type="button"
              onClick={() => handleConnect(true)}
              disabled={connecting}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg font-bold text-sm border border-slate-200"
            >
              <Search size={16} />
              Cerca tutti
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleTestPrint}
              disabled={!canTest}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white px-3 py-2 rounded-lg font-bold text-sm"
            >
              {printing ? <Loader2 size={16} className="animate-spin" /> : <FlaskConical size={16} />}
              Test
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!canPrint}
              className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:bg-slate-300 text-white px-3 py-2 rounded-lg font-bold text-sm"
            >
              {printing ? <Loader2 size={16} className="animate-spin" /> : <Printer size={16} />}
              {printing
                ? progress
                  ? `Stampa ${progress.current}/${progress.total}…`
                  : 'Stampa…'
                : `Stampa (${labels.length})`}
            </button>
            <button
              type="button"
              onClick={() => disconnect().catch(() => undefined)}
              disabled={printing}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 px-2 py-2"
            >
              Disconnetti
            </button>
          </>
        )}
      </div>

      {(printError || lastError) && (
        <p className="text-xs text-red-600 font-medium">{printError || lastError}</p>
      )}

      <div className="text-[10px] text-slate-400 leading-relaxed space-y-1">
        {compact ? (
          <p>Connetti, poi <strong>Test</strong> per verificare. Se il test funziona, usa Stampa etichetta.</p>
        ) : (
          <>
            <p>Dopo la connessione premi <strong>Test</strong>: deve uscire una striscia nera con scritta TEST PHOMEMO.</p>
            <p>Se il test non stampa, cambia protocollo (prova tutti e 4). Chiudi l&apos;app Phomemo ufficiale prima.</p>
          </>
        )}
      </div>
    </div>
  );
};
