
import React, { useState, useMemo, useEffect } from 'react';
import { Order, Client } from '@cms/types';
import { Search, Download, Plus, Receipt, X, Smartphone, MoreHorizontal } from 'lucide-react';
import { Invoices } from '../Invoices';
import { MobileOrderCard } from '@cms/components/mobile/MobileOrderCard';
import {
  MobileAppBar,
  MobileScreen,
  MobileBottomDock,
  MobileIconButton,
  scrollAppToTop,
} from '@cms/components/mobile/mobileAppShell';
import {
  MobileFilterChips,
  MobilePrimaryButton,
  MobileEmptyState,
  getOrderBalance,
} from '@cms/components/mobile/mobileOrderUi';
import { matchesOrderSearch } from '@cms/utils/entitySearch';
import { isDemoXmlInvoicingEnabled } from '@cms/demo/demoPlanTiers';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';

interface MobileOrdersProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onNewOrder: () => void;
  onDeleteOrder?: (orderId: string) => void;
  onUpdateOrderNumber?: (orderId: string, newOrderNumber: string) => void;
  onGenerateTestOrder?: () => void;
  clients?: Client[];
}

const STATUS_OPTIONS = [
  { value: 'ALL' as const, label: 'Tutti' },
  { value: 'DRAFT' as const, label: 'Preventivi' },
  { value: 'PENDING' as const, label: 'Creati' },
  { value: 'CONFIRMED' as const, label: 'Confermati' },
  { value: 'DELIVERED' as const, label: 'Consegnati' },
];

export const MobileOrders: React.FC<MobileOrdersProps> = ({
  orders,
  onSelectOrder,
  onNewOrder,
  onDeleteOrder,
  onUpdateOrderNumber,
  clients = [],
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED'>('ALL');
  const [showInvoices, setShowInvoices] = useState(false);
  const demoPlanRevision = useDemoPlanRevision();
  const xmlInvoicingEnabled = useMemo(() => isDemoXmlInvoicingEnabled(), [demoPlanRevision]);
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<Order | null>(null);
  const [editNumberOrder, setEditNumberOrder] = useState<Order | null>(null);
  const [newOrderNumber, setNewOrderNumber] = useState('');
  const [showTools, setShowTools] = useState(false);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => {
        const matchesSearch = !searchTerm.trim() || matchesOrderSearch(order, searchTerm);
        const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const aMatch = a.orderNumber.match(/#(\d+)-(\d+)/);
        const bMatch = b.orderNumber.match(/#(\d+)-(\d+)/);
        if (!aMatch || !bMatch) return 0;
        const aYear = parseInt(aMatch[1], 10);
        const aNum = parseInt(aMatch[2], 10);
        const bYear = parseInt(bMatch[1], 10);
        const bNum = parseInt(bMatch[2], 10);
        if (aYear !== bYear) return bYear - aYear;
        return bNum - aNum;
      });
  }, [orders, searchTerm, statusFilter]);

  useEffect(() => {
    scrollAppToTop();
  }, [statusFilter]);

  useEffect(() => {
    if (!xmlInvoicingEnabled) setShowInvoices(false);
  }, [xmlInvoicingEnabled]);

  const stats = useMemo(() => {
    const open = orders.filter((o) => ['DRAFT', 'PENDING', 'CONFIRMED'].includes(o.status)).length;
    const due = orders.filter((o) => {
      const { isPaid } = getOrderBalance(o);
      return !isPaid && o.status !== 'CANCELLED' && o.status !== 'DRAFT';
    }).length;
    return { total: orders.length, open, due };
  }, [orders]);

  const exportCSV = () => {
    const headers = ['Order N.', 'Data', 'Cliente', 'Totale', 'Stato', 'Metodo Pagamento', 'Note'];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.date,
      o.clientName,
      o.payment.totalAmount.toFixed(2),
      o.status,
      o.payment.method,
      `"${(o.delivery.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + headers.join(',') + '\n' + rows.map((e) => e.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `export_ordini_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowTools(false);
  };

  return (
    <>
      <MobileScreen
        appBar={
          <MobileAppBar
            title="Ordini"
            subtitle={`${stats.open} aperti · ${stats.due} da saldare`}
            rightSlot={
              <MobileIconButton label="Strumenti" onClick={() => setShowTools((v) => !v)}>
                <MoreHorizontal size={20} />
              </MobileIconButton>
            }
          />
        }
        bottom={
          <MobileBottomDock>
            <MobilePrimaryButton onClick={onNewOrder}>
              <Plus size={20} /> Nuovo ordine
            </MobilePrimaryButton>
          </MobileBottomDock>
        }
      >
        {showTools && (
          <div className={`flex gap-2 mb-3${xmlInvoicingEnabled ? '' : ' max-w-xs'}`}>
            {xmlInvoicingEnabled && (
            <button
              type="button"
              onClick={() => { setShowInvoices(true); setShowTools(false); }}
              className="flex-1 flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold py-3 rounded-xl min-h-[44px] active:bg-slate-50"
            >
              <Receipt size={16} /> Fattura XML
            </button>
            )}
            <button
              type="button"
              onClick={exportCSV}
              disabled={filteredOrders.length === 0}
              className="flex-1 flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold py-3 rounded-xl min-h-[44px] active:bg-slate-50 disabled:opacity-40"
            >
              <Download size={16} /> Esporta CSV
            </button>
          </div>
        )}

        <div className="relative mb-3">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
          <input
            className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-3.5 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 text-base font-medium text-slate-800 shadow-sm min-h-[48px]"
            placeholder="Cerca cliente, città, telefono, prodotto, n° ordine..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            type="search"
            autoComplete="off"
          />
        </div>

        <div className="mb-4">
          <MobileFilterChips
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
          />
        </div>

        {filteredOrders.length === 0 ? (
          <MobileEmptyState
            icon={<Smartphone size={28} />}
            title="Nessun ordine"
            subtitle={searchTerm || statusFilter !== 'ALL' ? 'Prova a cambiare i filtri di ricerca' : 'Crea il tuo primo ordine dal pulsante in basso'}
          />
        ) : (
          <div className="space-y-3 pb-2">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              {filteredOrders.length} risultat{filteredOrders.length === 1 ? 'o' : 'i'}
            </p>
            {filteredOrders.map((order) => (
              <MobileOrderCard
                key={order.id}
                order={order}
                onClick={() => onSelectOrder(order)}
                onEdit={() => {
                  setEditNumberOrder(order);
                  setNewOrderNumber('');
                }}
                onDelete={() => setDeleteConfirmOrder(order)}
              />
            ))}
          </div>
        )}
      </MobileScreen>

      {xmlInvoicingEnabled && showInvoices && (
        <Invoices orders={orders} clients={clients} onClose={() => setShowInvoices(false)} />
      )}

      {deleteConfirmOrder && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-end z-50 p-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <div className="bg-white rounded-3xl w-full p-6 shadow-2xl">
            <h3 className="text-xl font-extrabold text-slate-900 mb-2">Elimina ordine?</h3>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              Stai per eliminare <strong>{deleteConfirmOrder.orderNumber}</strong> di <strong>{deleteConfirmOrder.clientName}</strong>. Azione irreversibile.
            </p>
            <div className="flex gap-3">
              <MobilePrimaryButton variant="ghost" onClick={() => setDeleteConfirmOrder(null)} className="flex-1">
                Annulla
              </MobilePrimaryButton>
              <MobilePrimaryButton
                variant="danger"
                className="flex-1"
                onClick={() => {
                  onDeleteOrder?.(deleteConfirmOrder.id);
                  setDeleteConfirmOrder(null);
                }}
              >
                Elimina
              </MobilePrimaryButton>
            </div>
          </div>
        </div>
      )}

      {editNumberOrder && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-end z-50 p-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <div className="bg-white rounded-3xl w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">Modifica numero</h3>
              <button type="button" onClick={() => setEditNumberOrder(null)} className="p-2 text-slate-400">
                <X size={20} />
              </button>
            </div>
            <input
              className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-800 mb-4 min-h-[48px]"
              placeholder={editNumberOrder.orderNumber}
              value={newOrderNumber}
              onChange={(e) => setNewOrderNumber(e.target.value)}
            />
            <MobilePrimaryButton
              onClick={() => {
                if (newOrderNumber.trim()) {
                  onUpdateOrderNumber?.(editNumberOrder.id, newOrderNumber.trim());
                }
                setEditNumberOrder(null);
              }}
            >
              Salva
            </MobilePrimaryButton>
          </div>
        </div>
      )}
    </>
  );
};
