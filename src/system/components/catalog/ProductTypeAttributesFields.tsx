import React from 'react';
import type { CollectionType } from '../../types/catalog';
import { getFieldsForType } from '../../utils/collectionTypeFields';

interface Props {
  collectionType: CollectionType;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}

export function ProductTypeAttributesFields({ collectionType, values, onChange }: Props) {
  const fields = getFieldsForType(collectionType);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {fields.map((field) => {
        const raw = values[field.key];
        const id = `attr-${field.key}`;

        if (field.kind === 'boolean') {
          return (
            <label key={field.key} htmlFor={id} className="flex items-center gap-2 p-3 border border-slate-200 rounded-xl cursor-pointer">
              <input
                id={id}
                type="checkbox"
                checked={Boolean(raw)}
                onChange={(e) => onChange(field.key, e.target.checked)}
                className="rounded border-slate-300"
              />
              <span className="text-sm text-slate-800">{field.label}</span>
            </label>
          );
        }

        if (field.kind === 'select') {
          return (
            <div key={field.key}>
              <label htmlFor={id} className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
                {field.label}
              </label>
              <select
                id={id}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
                value={raw != null ? String(raw) : ''}
                onChange={(e) => onChange(field.key, e.target.value || null)}
              >
                <option value="">—</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          );
        }

        if (field.kind === 'multiselect') {
          const arr = Array.isArray(raw) ? raw : (raw ? String(raw).split(',').map((s) => s.trim()) : []);
          return (
            <div key={field.key}>
              <label htmlFor={id} className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
                {field.label}
              </label>
              <input
                id={id}
                type="text"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder={field.placeholder || 'Valori separati da virgola'}
                value={arr.join(', ')}
                onChange={(e) => {
                  const parts = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                  onChange(field.key, parts);
                }}
              />
            </div>
          );
        }

        return (
          <div key={field.key}>
            <label htmlFor={id} className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
              {field.label}
            </label>
            <input
              id={id}
              type={field.kind === 'number' ? 'number' : 'text'}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder={field.placeholder}
              value={raw != null ? String(raw) : ''}
              onChange={(e) => onChange(
                field.key,
                field.kind === 'number'
                  ? (e.target.value === '' ? null : Number(e.target.value))
                  : e.target.value,
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
