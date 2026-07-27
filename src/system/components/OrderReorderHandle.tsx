import React from 'react';
import { GripVertical } from 'lucide-react';

interface OrderReorderHandleProps extends React.HTMLAttributes<HTMLButtonElement> {
  label?: string;
}

export const OrderReorderHandle: React.FC<OrderReorderHandleProps> = ({
  label = 'Trascina per riordinare',
  className = '',
  ...props
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`p-1.5 text-slate-300 hover:text-slate-500 hover:bg-slate-100 rounded-lg cursor-grab active:cursor-grabbing touch-none shrink-0 ${className}`}
    {...props}
  >
    <GripVertical size={16} />
  </button>
);
