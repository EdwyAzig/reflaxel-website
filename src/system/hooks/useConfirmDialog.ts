import { useCallback, useState } from 'react';
import type { MapEditorConfirmOptions } from '@cms/components/warehouseMap/MapEditorConfirmDialog';

type PendingConfirm = MapEditorConfirmOptions & { resolve: (value: boolean) => void };

export function useConfirmDialog() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const confirm = useCallback((options: MapEditorConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve });
    });
  }, []);

  const close = useCallback((result: boolean) => {
    setPending((current) => {
      current?.resolve(result);
      return null;
    });
  }, []);

  return {
    confirm,
    pending,
    confirmPending: () => close(true),
    cancelPending: () => close(false),
  };
}
