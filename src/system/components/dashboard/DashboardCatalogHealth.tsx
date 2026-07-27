import React from 'react';
import { AlertTriangle, BookOpen, ChevronRight } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';

interface Props {
  catalog: DashboardStats['catalog'];
  onNavigate: (tab: string) => void;
}

export function DashboardCatalogHealth({ catalog, onNavigate }: Props) {
  const handleIssueClick = (tab: string, filter?: string) => {
    onNavigate(filter ? `${tab}?filter=${filter}` : tab);
  };

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen size={18} className="text-teal-500" />
          <h3 className="font-bold text-slate-800 text-base">Salute catalogo</h3>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog-admin')}
          className="flex items-center gap-1 text-teal-600 hover:text-teal-700 text-xs font-bold transition-colors"
        >
          Curatore catalogo <ChevronRight size={13} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-slate-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-black text-slate-900">{catalog.totalProducts}</p>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">Prodotti</p>
        </div>
        <div
          className={`rounded-xl p-3 text-center ${
            catalog.qualityIssues > 0 ? 'bg-amber-50' : 'bg-green-50'
          }`}
        >
          <p
            className={`text-2xl font-black ${
              catalog.qualityIssues > 0 ? 'text-amber-700' : 'text-green-700'
            }`}
          >
            {catalog.qualityIssues}
          </p>
          <p
            className={`text-[10px] font-semibold uppercase tracking-wider mt-0.5 ${
              catalog.qualityIssues > 0 ? 'text-amber-500' : 'text-green-500'
            }`}
          >
            Issue qualità
          </p>
        </div>
      </div>

      {catalog.topIssues.length === 0 ? (
        <p className="text-sm text-green-600 font-medium text-center py-2">Catalogo in ordine</p>
      ) : (
        <div className="space-y-2">
          {catalog.topIssues.map((issue) => (
            <button
              key={issue.label}
              type="button"
              onClick={() => handleIssueClick(issue.tab, issue.filter)}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 transition-colors text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle size={14} className="text-amber-500 shrink-0" />
                <span className="text-xs font-semibold text-slate-700 truncate">{issue.label}</span>
              </div>
              <span className="text-sm font-black text-slate-900 shrink-0 ml-2">{issue.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
