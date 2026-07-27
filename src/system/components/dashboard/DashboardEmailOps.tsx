import React from 'react';
import { ChevronRight, FileText, Mail } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';

interface Props {
  email: DashboardStats['email'];
  onNavigate: (tab: string) => void;
}

export function DashboardEmailOps({ email, onNavigate }: Props) {
  const items = [
    { label: 'Da lavorare', count: email.toWork, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Documenti', count: email.documents, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Da classificare', count: email.unclassified, color: 'text-fuchsia-600', bg: 'bg-fuchsia-50' },
    { label: 'Solleciti fornitore', count: email.supplierFollowUps, color: 'text-rose-600', bg: 'bg-rose-50' },
  ];

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Mail size={18} className="text-purple-500" />
          <h3 className="font-bold text-slate-800 text-base">Email & documenti</h3>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('inbox')}
          className="flex items-center gap-1 text-purple-600 hover:text-purple-700 text-xs font-bold transition-colors"
        >
          Inbox <ChevronRight size={13} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate('inbox')}
            className={`${item.bg} rounded-xl p-3 text-left hover:opacity-90 transition-opacity`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              {item.label.includes('Documenti') ? (
                <FileText size={13} className={item.color} />
              ) : (
                <Mail size={13} className={item.color} />
              )}
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{item.label}</span>
            </div>
            <p className={`text-2xl font-black ${item.count > 0 ? item.color : 'text-slate-400'}`}>{item.count}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
