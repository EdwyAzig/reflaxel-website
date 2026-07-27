import { useCallback, useEffect, useState } from 'react';
import { api } from '@cms/services/api';
import { MaterialCategory } from '@cms/types';
import { FALLBACK_MATERIAL_CATEGORIES } from '@cms/utils/materialCategories';

export function useMaterialCategories() {
  const [categories, setCategories] = useState<MaterialCategory[]>(FALLBACK_MATERIAL_CATEGORIES);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const rows = await api.getMaterialCategories();
      if (rows.length > 0) setCategories(rows);
    } catch (e) {
      console.error('Failed to load material categories', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createCategory = useCallback(async (payload: { label: string; shortLabel?: string; usesSqm?: boolean }) => {
    const created = await api.createMaterialCategory(payload);
    setCategories((prev) => [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder));
    return created;
  }, []);

  const updateCategory = useCallback(async (
    id: string,
    payload: Partial<Pick<MaterialCategory, 'label' | 'shortLabel' | 'sortOrder' | 'usesSqm'>>,
  ) => {
    const updated = await api.updateMaterialCategory(id, payload);
    setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)).sort((a, b) => a.sortOrder - b.sortOrder));
    return updated;
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    await api.deleteMaterialCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const defaultSlug = categories[0]?.slug || 'GRES';

  return {
    categories,
    loading,
    refresh,
    createCategory,
    updateCategory,
    deleteCategory,
    defaultSlug,
  };
}
