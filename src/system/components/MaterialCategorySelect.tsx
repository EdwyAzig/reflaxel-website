import React from 'react';
import { MaterialCategory } from '@cms/types';
import { getCategoryShortLabel } from '@cms/utils/materialCategories';

interface MaterialCategorySelectProps {
  categories: MaterialCategory[];
  value: string;
  onChange: (slug: string) => void;
  className?: string;
  compact?: boolean;
}

export const MaterialCategorySelect: React.FC<MaterialCategorySelectProps> = ({
  categories,
  value,
  onChange,
  className = '',
  compact = false,
}) => (
  <select
    className={className}
    value={value}
    onChange={(e) => onChange(e.target.value)}
  >
    {categories.map((cat) => (
      <option key={cat.id} value={cat.slug}>
        {compact ? getCategoryShortLabel(cat.slug, categories) : cat.label}
      </option>
    ))}
  </select>
);
