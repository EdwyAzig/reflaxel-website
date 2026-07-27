import React, { useEffect, useMemo, useState } from 'react';
import { Search, X, ShoppingCart, Users, Package, QrCode, Mail } from 'lucide-react';
import { Client, Order, Product, Pallet } from '@cms/types';
import { api } from '@cms/services/api';
import {
  matchesClientSearch,
  matchesOrderSearch,
  matchesProductSearch,
  matchesPalletSearch,
  clientSearchSubtitle,
  orderSearchSubtitle,
} from '@cms/utils/entitySearch';

export interface EmailComposePrefill {
  to: string;
  subject: string;
  body?: string;
  orderId?: string;
}

export interface SearchNavigateAction {
  tab: string;
  view?: 'LIST' | 'NEW_ORDER' | 'ORDER_DETAILS';
  orderId?: string;
  emailId?: string;
  compose?: EmailComposePrefill;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  clients: Client[];
  products: Product[];
  pallets: Pallet[];
  onNavigate: (action: SearchNavigateAction) => void;
}

type ResultType = 'order' | 'client' | 'product' | 'pallet' | 'email';

interface SearchResult {
  id: string;
  type: ResultType;
  title: string;
  subtitle: string;
  tab: string;
  view?: 'LIST' | 'ORDER_DETAILS';
  orderId?: string;
  emailId?: string;
}

const TYPE_ICONS: Record<ResultType, React.ElementType> = {
  order: ShoppingCart,
  client: Users,
  product: Package,
  pallet: QrCode,
  email: Mail,
};

const TYPE_LABELS: Record<ResultType, string> = {
  order: 'Ordine',
  client: 'Cliente',
  product: 'Prodotto',
  pallet: 'Bancale',
  email: 'Email',
};

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  orders,
  clients,
  products,
  pallets,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [emails, setEmails] = useState<any[]>([]);
  const [loadingExtras, setLoadingExtras] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIdx(0);
      return;
    }
    setLoadingExtras(true);
    api.getEmails().then((r) => Array.isArray(r) ? r : r.emails).catch(() => [])
      .then(setEmails)
      .finally(() => setLoadingExtras(false));
  }, [isOpen]);

  const results = useMemo((): SearchResult[] => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];

    const out: SearchResult[] = [];

    orders.forEach(o => {
      if (matchesOrderSearch(o, q)) {
        out.push({
          id: o.id!,
          type: 'order',
          title: o.orderNumber,
          subtitle: orderSearchSubtitle(o),
          tab: 'orders',
          view: 'ORDER_DETAILS',
          orderId: o.id,
        });
      }
    });

    clients.forEach(c => {
      if (matchesClientSearch(c, q)) {
        out.push({
          id: c.id,
          type: 'client',
          title: c.type === 'COMPANY' ? c.name : `${c.name} ${c.surname || ''}`.trim(),
          subtitle: clientSearchSubtitle(c),
          tab: 'clients',
        });
      }
    });

    products.forEach(p => {
      if (matchesProductSearch(p, q)) {
        out.push({
          id: p.id,
          type: 'product',
          title: p.code,
          subtitle: p.description,
          tab: 'inventory',
        });
      }
    });

    pallets.forEach(p => {
      if (matchesPalletSearch(p, q, p.product ?? undefined)) {
        out.push({
          id: p.id,
          type: 'pallet',
          title: p.code,
          subtitle: p.location ? `Pos: ${p.location}` : p.product?.description || 'Bancale',
          tab: 'pallets',
        });
      }
    });

    emails.forEach(e => {
      const hay = `${e.subject || ''} ${e.from || ''} ${e.to || ''} ${e.category || ''}`.toLowerCase();
      if (hay.includes(q)) {
        out.push({
          id: e.id,
          type: 'email',
          title: e.subject || '(senza oggetto)',
          subtitle: e.from || e.to || '',
          tab: 'inbox',
          emailId: e.id,
        });
      }
    });

    return out.slice(0, 20);
  }, [query, orders, clients, products, pallets, emails]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [results]);

  const handleSelect = (result: SearchResult) => {
    onNavigate({
      tab: result.tab,
      view: result.view,
      orderId: result.orderId,
      emailId: result.emailId,
    });
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx(i => Math.min(i + 1, results.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx(i => Math.max(i - 1, 0));
    }
    if (e.key === 'Enter' && results[selectedIdx]) {
      handleSelect(results[selectedIdx]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search className="text-slate-400 shrink-0" size={20} />
          <input
            autoFocus
            className="flex-1 text-lg outline-none placeholder:text-slate-400"
            placeholder="Cerca ordini, clienti, città, prodotti, bancali, email..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[50vh] overflow-y-auto">
          {query.length < 2 ? (
            <p className="px-4 py-8 text-center text-slate-400 text-sm">
              Digita almeno 2 caratteri per cercare
            </p>
          ) : results.length === 0 ? (
            <p className="px-4 py-8 text-center text-slate-400 text-sm">
              {loadingExtras ? 'Caricamento...' : 'Nessun risultato'}
            </p>
          ) : (
            results.map((r, idx) => {
              const Icon = TYPE_ICONS[r.type];
              return (
                <button
                  key={`${r.type}-${r.id}`}
                  onClick={() => handleSelect(r)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    idx === selectedIdx ? 'bg-indigo-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-slate-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{r.title}</div>
                    <div className="text-xs text-slate-500 truncate">{r.subtitle}</div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide shrink-0">
                    {TYPE_LABELS[r.type]}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex gap-4 text-[10px] text-slate-400">
          <span><kbd className="font-mono bg-white px-1 rounded border">↑↓</kbd> naviga</span>
          <span><kbd className="font-mono bg-white px-1 rounded border">↵</kbd> apri</span>
          <span><kbd className="font-mono bg-white px-1 rounded border">esc</kbd> chiudi</span>
        </div>
      </div>
    </div>
  );
};
