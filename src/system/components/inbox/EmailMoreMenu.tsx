import React, { useState, useRef, useEffect } from 'react';
import {
  MoreHorizontal, Briefcase, Users, FileText, ShoppingCart, Truck,
  CreditCard, AlertTriangle, Archive, RefreshCw, Tag, ListTodo, Sparkles, EyeOff,
} from 'lucide-react';
import type { EmailSuggestion } from '../../types';

interface EmailMoreMenuProps {
  onLink: (type: 'supplier' | 'client' | 'order' | 'request' | 'shipment' | 'invoice') => void;
  linkedSupplierId?: string | null;
  onCreateDeadline: () => void;
  onChangeCategory: () => void;
  onArchive: () => void;
  onHide?: () => void;
  onUnhide?: () => void;
  isHidden?: boolean;
  onResyncAttachments: () => void;
  onCreateTask: () => void;
  secondarySuggestions?: EmailSuggestion[];
  onApplySuggestion?: (suggestion: EmailSuggestion) => void;
}

export function EmailMoreMenu({
  onLink,
  linkedSupplierId,
  onCreateDeadline,
  onChangeCategory,
  onArchive,
  onHide,
  onUnhide,
  isHidden = false,
  onResyncAttachments,
  onCreateTask,
  secondarySuggestions = [],
  onApplySuggestion,
}: EmailMoreMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const manualItems = [
    { icon: Briefcase, label: linkedSupplierId ? 'Cambia fornitore' : 'Collega a fornitore', action: () => onLink('supplier') },
    { icon: Users, label: 'Collega a cliente', action: () => onLink('client') },
    { icon: FileText, label: 'Collega a richiesta', action: () => onLink('request') },
    { icon: ShoppingCart, label: 'Collega a ordine', action: () => onLink('order') },
    { icon: Truck, label: 'Collega a DDT', action: () => onLink('shipment') },
    { icon: CreditCard, label: 'Collega a fattura', action: () => onLink('invoice') },
    { icon: ListTodo, label: 'Crea task', action: onCreateTask },
    { icon: AlertTriangle, label: 'Crea scadenza', action: onCreateDeadline },
    { icon: Tag, label: 'Cambia categoria', action: onChangeCategory },
    ...(isHidden && onUnhide
      ? [{ icon: EyeOff, label: 'Ripristina in inbox', action: onUnhide }]
      : onHide
        ? [{ icon: EyeOff, label: 'Nascondi dalla lista', action: onHide }]
        : []),
    { icon: Archive, label: 'Archivia', action: onArchive },
    { icon: RefreshCw, label: 'Resync allegati', action: onResyncAttachments },
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors min-h-[44px]"
      >
        <MoreHorizontal size={16} /> Altro
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1 max-h-[70vh] overflow-y-auto">
          {secondarySuggestions.length > 0 && onApplySuggestion && (
            <>
              <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Altre azioni suggerite
              </div>
              {secondarySuggestions.map((s, idx) => (
                <button
                  key={`${s.type}-${idx}`}
                  onClick={() => { onApplySuggestion(s); setOpen(false); }}
                  className="w-full flex items-start gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 text-left"
                >
                  <Sparkles size={14} className="text-blue-400 shrink-0 mt-0.5" />
                  <span>
                    <span className="font-semibold block">{s.label}</span>
                    <span className="text-[11px] text-slate-500">{s.reason}</span>
                  </span>
                </button>
              ))}
              <div className="border-t border-slate-100 my-1" />
            </>
          )}
          <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Azioni manuali
          </div>
          {manualItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => { item.action(); setOpen(false); }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 text-left"
              >
                <Icon size={15} className="text-slate-400 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
