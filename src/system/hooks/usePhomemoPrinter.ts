import { useCallback, useEffect, useState } from 'react';
import {
  getWebBluetoothUnsupportedReason,
  phomemoBleClient,
  type PhomemoBleState,
  type PhomemoConnectOptions,
} from '../services/phomemoBle';
import type { PhomemoPrintOptions } from '../utils/phomemoM110';
import type { PalletLabelData } from '@cms/types';
import type { QrLabelTemplate } from '@cms/types/qrStudio';

export function usePhomemoPrinter() {
  const [state, setState] = useState<PhomemoBleState>(() => phomemoBleClient.getState());
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    return phomemoBleClient.subscribe(setState);
  }, []);

  const unsupportedReason = getWebBluetoothUnsupportedReason();

  const connect = useCallback(async (options?: PhomemoConnectOptions) => {
    await phomemoBleClient.connect(options);
  }, []);

  const reconnect = useCallback(async () => {
    return phomemoBleClient.reconnect();
  }, []);

  const disconnect = useCallback(async () => {
    await phomemoBleClient.disconnect();
  }, []);

  const printLabels = useCallback(async (
    labels: PalletLabelData[],
    qrImages: Record<string, string>,
    options?: PhomemoPrintOptions & { template?: QrLabelTemplate },
  ) => {
    setProgress({ current: 0, total: labels.length });
    try {
      await phomemoBleClient.printLabels(labels, qrImages, {
        ...options,
        onProgress: (current, total) => setProgress({ current, total }),
      });
    } finally {
      setProgress(null);
    }
  }, []);

  const printTestPattern = useCallback(async (options?: PhomemoPrintOptions) => {
    setProgress({ current: 1, total: 1 });
    try {
      await phomemoBleClient.printTestPattern(options);
    } finally {
      setProgress(null);
    }
  }, []);

  return {
    ...state,
    unsupportedReason,
    progress,
    connect,
    reconnect,
    disconnect,
    printLabels,
    printTestPattern,
  };
}
