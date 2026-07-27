import { useCallback } from 'react';
import type { Product, Shipment } from '@cms/types';
import { api } from '@cms/services/api';

type ShipmentMutationResult = {
  shipment?: Shipment;
  products?: Product[];
  ok?: boolean;
};

interface UseInventoryMutationsOptions {
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setShipments: React.Dispatch<React.SetStateAction<Shipment[]>>;
  setSelectedShipment?: React.Dispatch<React.SetStateAction<Shipment | null>>;
  onRefreshData?: () => Promise<void>;
}

export function useInventoryMutations({
  setProducts,
  setShipments,
  setSelectedShipment,
  onRefreshData,
}: UseInventoryMutationsOptions) {
  const applyShipmentMutationResult = useCallback(
    async (
      res: ShipmentMutationResult,
      options?: { removeShipmentId?: string; clearSelection?: boolean },
    ) => {
      if (res.shipment) {
        setShipments((prev) => {
          const exists = prev.some((s) => s.id === res.shipment!.id);
          if (exists) {
            return prev.map((s) => (s.id === res.shipment!.id ? res.shipment! : s));
          }
          return [res.shipment!, ...prev];
        });
        if (options?.clearSelection) {
          setSelectedShipment?.(null);
        } else {
          setSelectedShipment?.(res.shipment);
        }
      }

      if (options?.removeShipmentId) {
        setShipments((prev) => prev.filter((s) => s.id !== options.removeShipmentId));
        setSelectedShipment?.(null);
      }

      try {
        const products = res.products?.length ? res.products : await api.getProducts();
        setProducts(products);
      } catch {
        if (res.products?.length) setProducts(res.products);
        else if (onRefreshData) await onRefreshData();
      }
    },
    [setProducts, setShipments, setSelectedShipment, onRefreshData],
  );

  const deleteShipment = useCallback(
    async (id: string, confirmMessage: string) => {
      if (!window.confirm(confirmMessage)) return false;
      try {
        const res = await api.deleteShipment(id);
        await applyShipmentMutationResult(res, { removeShipmentId: id });
        return true;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Errore eliminazione DDT';
        alert(message);
        return false;
      }
    },
    [applyShipmentMutationResult],
  );

  const cancelShipment = useCallback(
    async (id: string, confirmMessage: string) => {
      if (!window.confirm(confirmMessage)) return false;
      try {
        const res = await api.cancelShipment(id);
        await applyShipmentMutationResult(res);
        return true;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Errore annullamento DDT';
        alert(message);
        return false;
      }
    },
    [applyShipmentMutationResult],
  );

  const confirmShipment = useCallback(
    async (id: string) => {
      try {
        const res = await api.updateShipment(id, { status: 'CONFIRMED' });
        await applyShipmentMutationResult(res, { clearSelection: true });
        return true;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Errore conferma DDT';
        alert(message);
        return false;
      }
    },
    [applyShipmentMutationResult],
  );

  const saveShipment = useCallback(
    async (id: string | null, payload: Record<string, unknown>) => {
      if (id) {
        const res = await api.updateShipment(id, payload as Partial<Shipment>);
        await applyShipmentMutationResult(res);
        return res;
      }
      const res = await api.createShipment(payload as Parameters<typeof api.createShipment>[0]);
      await applyShipmentMutationResult(res);
      return res;
    },
    [applyShipmentMutationResult],
  );

  return {
    applyShipmentMutationResult,
    deleteShipment,
    cancelShipment,
    confirmShipment,
    saveShipment,
  };
}
