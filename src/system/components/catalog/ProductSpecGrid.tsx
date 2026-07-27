import React from 'react';
import type { CatalogProduct, CollectionType, PublicCatalogProduct } from '../../types/catalog';
import { getFieldsForType } from '../../utils/collectionTypeFields';

type ProductLike = CatalogProduct | PublicCatalogProduct;

interface Props {
  product: ProductLike;
  collectionType?: CollectionType | null;
  emphasizedKeys?: string[];
  columns?: 2 | 3;
}

function formatValue(val: unknown): string | null {
  if (val == null || val === '') return null;
  if (typeof val === 'boolean') return val ? 'Sì' : 'No';
  if (Array.isArray(val)) return val.length ? val.join(', ') : null;
  return String(val);
}

export function ProductSpecGrid({
  product,
  collectionType,
  emphasizedKeys = [],
  columns = 2,
}: Props) {
  const type = collectionType
    || ('collectionRef' in product ? product.collectionRef?.type : product.collection?.type)
    || null;
  if (!type) return null;

  const fields = getFieldsForType(type);
  const attrs = ('typeAttributes' in product ? product.typeAttributes : {}) || {};
  const coreMap: Record<string, unknown> = {
    format: product.format,
    color: product.color,
    surface: product.surface,
    thickness: product.thickness,
    material: product.material,
  };

  const rows = fields
    .map((field) => {
      const val = attrs[field.key] ?? coreMap[field.key];
      const display = formatValue(val);
      if (!display) return null;
      return {
        key: field.key,
        label: field.label,
        display,
        emphasized: emphasizedKeys.includes(field.key),
      };
    })
    .filter(Boolean) as Array<{ key: string; label: string; display: string; emphasized: boolean }>;

  if (!rows.length) return null;

  const gridClass = columns === 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-2';

  return (
    <div className={`grid ${gridClass} gap-4 bg-white border border-slate-100 rounded-2xl p-6 text-sm`}>
      {rows.map((row) => (
        <div key={row.key} className={row.emphasized ? 'sm:col-span-2' : ''}>
          <div className="text-slate-400 text-xs uppercase tracking-wider">{row.label}</div>
          <div className={`font-medium text-slate-800 ${row.emphasized ? 'text-base' : ''}`}>{row.display}</div>
        </div>
      ))}
    </div>
  );
}

export function ProductSpecPills({ values }: { values: Array<string | null | undefined> }) {
  const pills = values.filter(Boolean) as string[];
  if (!pills.length) return null;
  return (
    <div className="flex flex-wrap justify-center gap-3 text-sm">
      {pills.map((v) => (
        <span key={v} className="px-3 py-1 bg-slate-100 rounded-full">{v}</span>
      ))}
    </div>
  );
}
