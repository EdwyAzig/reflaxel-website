import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Camera, Check, QrCode, X } from 'lucide-react';
import type { Html5Qrcode } from 'html5-qrcode';
import { getOptimalScannerConfig } from '@cms/utils/cameraUtils';

interface WarehouseScannerProps {
  onScan: (code: string) => void;
  placeholder?: string;
  autoStartCamera?: boolean;
}

export const WarehouseScanner: React.FC<WarehouseScannerProps> = ({
  onScan,
  placeholder = 'Scansiona o digita codice...',
  autoStartCamera = false,
}) => {
  const readerId = useId().replace(/:/g, '');
  const [manualCode, setManualCode] = useState('');
  const [showCamera, setShowCamera] = useState(autoStartCamera);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState(false);
  const qrcodeInstanceRef = useRef<Html5Qrcode | null>(null);
  const readerHostRef = useRef<HTMLDivElement | null>(null);
  const lastScanRef = useRef<{ code: string; time: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let isMounted = true;
    let readerHost: HTMLDivElement | null = null;

    const stopScanner = async () => {
      const instance = qrcodeInstanceRef.current;
      qrcodeInstanceRef.current = null;
      if (!instance) return;
      try {
        await instance.stop();
      } catch { /* ignore */ }
      try {
        instance.clear();
      } catch { /* ignore */ }
    };

    const startScanner = async () => {
      setCameraLoading(true);
      setCameraError(null);
      setScanSuccess(false);

      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        if (isMounted) {
          setCameraError('Serve HTTPS per la fotocamera. Usa il campo manuale.');
          setCameraLoading(false);
        }
        return;
      }

      const mount = readerHostRef.current;
      if (!mount) {
        if (isMounted) {
          setCameraError('Errore avvio scanner. Riprova o usa il codice manuale.');
          setCameraLoading(false);
        }
        return;
      }

      await stopScanner();

      readerHost = document.createElement('div');
      readerHost.id = readerId;
      readerHost.className = 'w-full min-h-[280px]';
      mount.replaceChildren(readerHost);

      await new Promise(r => setTimeout(r, 50));
      if (!isMounted) return;

      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        const html5QrCode = new Html5Qrcode(readerId);
        qrcodeInstanceRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          getOptimalScannerConfig(),
          (decodedText) => {
            if (!isMounted) return;
            const now = Date.now();
            if (lastScanRef.current && lastScanRef.current.code === decodedText && now - lastScanRef.current.time < 2000) {
              return;
            }
            lastScanRef.current = { code: decodedText, time: now };
            setScanSuccess(true);
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

            setTimeout(async () => {
              if (!isMounted) return;
              await stopScanner();
              onScanRef.current(decodedText);
              setShowCamera(false);
              setScanSuccess(false);
            }, 400);
          },
          () => {}
        );

        if (isMounted) setCameraLoading(false);
      } catch (err) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('NotAllowed') || msg.includes('Permission')) {
            setCameraError('Permesso fotocamera negato. Abilita la camera nelle impostazioni del browser.');
          } else if (msg.includes('NotFound')) {
            setCameraError('Nessuna fotocamera trovata su questo dispositivo.');
          } else if (msg) {
            setCameraError(`Fotocamera non disponibile: ${msg}`);
          } else {
            setCameraError('Fotocamera non disponibile. Usa il codice manuale.');
          }
          setCameraLoading(false);
        }
      }
    };

    if (showCamera) {
      startScanner();
    } else {
      stopScanner();
      readerHostRef.current?.replaceChildren();
    }

    return () => {
      isMounted = false;
      stopScanner();
      readerHost?.remove();
      readerHostRef.current?.replaceChildren();
    };
  }, [showCamera, readerId]);

  const submitManual = (raw?: string) => {
    const code = (raw ?? inputRef.current?.value ?? manualCode).trim();
    if (!code) return;
    onScanRef.current(code);
    setManualCode('');
  };

  return (
    <div className="space-y-3">
      {showCamera && (
        <div className="relative overflow-hidden rounded-2xl bg-black shadow-lg mb-3">
          {cameraLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
              <div className="animate-spin w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full" />
            </div>
          )}
          {cameraError && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-30 p-4 text-center">
              <div>
                <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
                <p className="text-white text-sm">{cameraError}</p>
                <button onClick={() => setShowCamera(false)} className="mt-3 text-slate-300 text-sm underline">Chiudi</button>
              </div>
            </div>
          )}
          {scanSuccess && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 pointer-events-none">
              <div className="bg-green-500 rounded-full p-6 text-white"><Check size={48} strokeWidth={4} /></div>
            </div>
          )}
          <div ref={readerHostRef} className="w-full min-h-[280px]" />
          <div className="absolute bottom-4 left-0 right-0 flex justify-center z-50">
            <button
              onClick={() => setShowCamera(false)}
              className="bg-white/90 text-slate-900 px-5 py-2 rounded-full font-bold text-sm flex items-center gap-2"
            >
              <X size={16} /> Chiudi
            </button>
          </div>
        </div>
      )}

      <form
        className="flex gap-2"
        onSubmit={e => {
          e.preventDefault();
          submitManual();
        }}
      >
        <button
          type="button"
          onClick={() => setShowCamera(!showCamera)}
          className={`px-4 rounded-xl border-2 flex items-center justify-center ${showCamera ? 'bg-red-50 border-red-200 text-red-600' : 'bg-indigo-50 border-indigo-100 text-indigo-600'}`}
        >
          <Camera size={22} />
        </button>
        <div className="relative flex-1">
          <QrCode className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            ref={inputRef}
            className="w-full pl-10 pr-3 py-4 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold uppercase text-lg"
            placeholder={placeholder}
            value={manualCode}
            onChange={e => setManualCode(e.target.value.toUpperCase())}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitManual((e.currentTarget as HTMLInputElement).value);
              }
            }}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <button type="submit" className="px-5 bg-slate-900 text-white rounded-xl font-black">OK</button>
      </form>
    </div>
  );
};
