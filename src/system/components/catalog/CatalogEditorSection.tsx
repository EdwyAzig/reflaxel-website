import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  step?: number;
}

export function CatalogEditorSection({ icon: Icon, title, description, children, step }: Props) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex gap-4 items-start">
        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
          {step != null ? (
            <span className="text-sm font-bold">{step}</span>
          ) : (
            <Icon size={18} />
          )}
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
