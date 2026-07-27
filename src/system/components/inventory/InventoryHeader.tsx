import React from 'react';
import { ArrowDownToLine, FileBarChart, Layers, AlertTriangle, FileText, Package, Truck } from 'lucide-react';

interface InventoryHeaderProps {
  viewMode: 'STOCK' | 'DDT' | 'DOCUMENTS';
  onViewModeChange: (mode: 'STOCK' | 'DDT' | 'DOCUMENTS') => void;
  onOpenCategories: () => void;
  onOpenReport: () => void;
  onNewDdt: () => void;
  onCreateSet?: () => void;
  stockOnly?: boolean;
  showDocumentsTab?: boolean;
  kpis: {
    provisionalDdt: number;
    lowStock: number;
    belowMin: number;
    pendingPalletDdts: number;
  };
}

export const InventoryHeader: React.FC<InventoryHeaderProps> = ({
  viewMode,
  onViewModeChange,
  onOpenCategories,
  onOpenReport,
  onNewDdt,
  onCreateSet,
  stockOnly = false,
  showDocumentsTab = true,
  kpis,
}) => (
  <div className="space-y-3">
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
      <div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Inventario</h2>
        {!stockOnly && (
        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm font-medium">
          <button
            onClick={() => onViewModeChange('STOCK')}
            className={`pb-1 border-b-2 transition-colors ${viewMode === 'STOCK' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            Magazzino (Stock)
          </button>
          <button
            onClick={() => onViewModeChange('DDT')}
            className={`pb-1 border-b-2 transition-colors ${viewMode === 'DDT' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            Storico DDT (Carichi)
          </button>
          {showDocumentsTab && (
          <button
            onClick={() => onViewModeChange('DOCUMENTS')}
            className={`pb-1 border-b-2 transition-colors ${viewMode === 'DOCUMENTS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            Documenti
          </button>
          )}
        </div>
        )}
        {stockOnly && (
          <p className="text-sm text-slate-500 mt-1 font-medium">Stock interno magazzino</p>
        )}
      </div>
      {!stockOnly && (
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onOpenCategories}
          className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all font-bold text-sm whitespace-nowrap"
        >
          <Layers size={18} />
          Categorie
        </button>
        <button
          onClick={onOpenReport}
          className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all font-bold text-sm whitespace-nowrap"
        >
          <FileBarChart size={18} />
          Report PDF
        </button>
        {onCreateSet && (
          <button
            onClick={onCreateSet}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition-all font-bold text-sm whitespace-nowrap"
          >
            <Layers size={18} />
            Crea set
          </button>
        )}
        <button
          onClick={onNewDdt}
          className="bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg transition-all font-bold text-sm whitespace-nowrap"
        >
          <ArrowDownToLine size={18} />
          + Nuovo Carico
        </button>
      </div>
      )}
    </div>

    {!stockOnly && (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <div className="bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
        <FileText size={16} className="text-amber-600 shrink-0" />
        <div>
          <p className="text-[10px] font-bold uppercase text-amber-700">DDT provvisori</p>
          <p className="text-lg font-extrabold text-amber-900">{kpis.provisionalDdt}</p>
        </div>
      </div>
      <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
        <AlertTriangle size={16} className="text-red-500 shrink-0" />
        <div>
          <p className="text-[10px] font-bold uppercase text-red-700">Sotto scorta</p>
          <p className="text-lg font-extrabold text-red-900">{kpis.belowMin || kpis.lowStock}</p>
        </div>
      </div>
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
        <Truck size={16} className="text-indigo-600 shrink-0" />
        <div>
          <p className="text-[10px] font-bold uppercase text-indigo-700">Carichi attivi</p>
          <p className="text-lg font-extrabold text-indigo-900">{kpis.pendingPalletDdts}</p>
        </div>
      </div>
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 flex items-center gap-2">
        <Package size={16} className="text-blue-600 shrink-0" />
        <div>
          <p className="text-[10px] font-bold uppercase text-blue-700">Alert stock basso</p>
          <p className="text-lg font-extrabold text-blue-900">{kpis.lowStock}</p>
        </div>
      </div>
    </div>
    )}
  </div>
);
