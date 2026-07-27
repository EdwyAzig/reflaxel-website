import React, { useEffect, useState } from 'react';
import { Search, MapPin, Package, Box, Grid3x3, Layers, Loader2 } from 'lucide-react';
import { api } from '@cms/services/api';
import type { MapSearchResult } from '@cms/types/warehouseMap';
import { OCCUPANCY_COLORS } from '@cms/types/warehouseMap';
import { searchResultTypeLabel } from '@cms/utils/warehouseMapSearch';

interface WarehouseMapSearchPanelProps {
  onSelectResult: (result: MapSearchResult) => void;
  className?: string;
  placeholder?: string;
}

export const WarehouseMapSearchPanel: React.FC<WarehouseMapSearchPanelProps> = ({
  onSelectResult,
  className = '',
  placeholder = 'Cerca prodotto, bancale, slot, rack, zona…',
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MapSearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.searchWarehouseMap(query.trim());
        setResults(res.results || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(t);
  }, [query]);

  const iconFor = (type: MapSearchResult['type']) => {
    if (type === 'zone') return Layers;
    if (type === 'rack') return Grid3x3;
    if (type === 'location') return MapPin;
    if (type === 'pallet') return Box;
    return Package;
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5c6478]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#2d3548] bg-[#13161f] text-sm text-[#e8ebf2] placeholder:text-[#5c6478] focus:ring-2 focus:ring-[#3b6fd9]/20 focus:border-[#3b6fd9]/60 outline-none"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#5c6478]" />
        )}
      </div>
      {!loading && query.length >= 2 && results.length === 0 && (
        <p className="text-xs text-[#5c6478] px-1">Nessun risultato</p>
      )}
      <ul className="space-y-1 max-h-56 overflow-y-auto">
        {results.map((r, i) => {
          const Icon = iconFor(r.type);
          const occLevel = r.occupancy?.level;
          return (
            <li key={`${r.type}-${r.id}-${i}`}>
              <button
                type="button"
                onClick={() => onSelectResult(r)}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#222836] border border-transparent hover:border-[#2d3548] transition-colors"
              >
                <div className="flex items-start gap-2">
                  <Icon size={14} className="mt-0.5 shrink-0 text-[#6b9df5]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate text-[#e8ebf2]">{r.label}</span>
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#222836] text-[#8b93a7]">
                        {searchResultTypeLabel(r.type)}
                      </span>
                      {occLevel && occLevel !== 'empty' && (
                        <span
                          className="shrink-0 w-2 h-2 rounded-full"
                          style={{ background: OCCUPANCY_COLORS[occLevel] }}
                          title={occLevel}
                        />
                      )}
                    </div>
                    {(r.subtitle || r.code) && (
                      <div className="text-xs text-[#8b93a7] truncate mt-0.5">
                        {r.subtitle || r.code}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
