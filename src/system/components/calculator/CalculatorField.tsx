import React from 'react';
import { LucideIcon } from 'lucide-react';

interface CalculatorFieldProps {
  label: string;
  value: number | string;
  onChange: (value: number) => void;
  placeholder?: string;
  icon?: LucideIcon;
  highlight?: boolean;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}

const baseInput =
  'w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all min-h-[52px] text-base';

const highlightInput =
  'w-full bg-emerald-50 border-2 border-emerald-200 rounded-xl py-3 px-4 font-extrabold text-emerald-800 outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all min-h-[52px] text-base';

export const CalculatorField: React.FC<CalculatorFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  icon: Icon,
  highlight,
  min = 0,
  max,
  step = 0.01,
  suffix,
}) => (
  <div>
    <label
      className={`text-[10px] font-bold uppercase tracking-wider mb-2 block ${
        highlight ? 'text-emerald-700' : 'text-slate-500'
      }`}
    >
      {label}
    </label>
    <div className="relative">
      {Icon && (
        <Icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      )}
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        className={`${highlight ? highlightInput : baseInput} ${Icon ? 'pl-11' : ''} ${suffix ? 'pr-12' : ''}`}
        value={value === 0 ? '' : value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        onFocus={(e) => e.target.select()}
        placeholder={placeholder}
      />
      {suffix && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  </div>
);

interface PresetChipsProps {
  label?: string;
  options: { value: number; label: string }[];
  selected: number;
  onSelect: (value: number) => void;
}

export const PresetChips: React.FC<PresetChipsProps> = ({ label, options, selected, onSelect }) => (
  <div>
    {label && (
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{label}</p>
    )}
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onSelect(opt.value)}
          className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all min-h-[40px] active:scale-[0.98] ${
            selected === opt.value
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  </div>
);
