
import React, { useState, useEffect, useMemo } from 'react';
import { getOrderFulfillment, formatDisplayDate } from '@cms/utils/orderUtils';
import { Order, Client } from '@cms/types'; // Added Client import
import { Search, ChevronRight, CheckCircle2, Download, Filter, FileText, Receipt, Zap, Trash2, Edit2, X } from 'lucide-react';
import { Invoices } from './Invoices'; // Import the Modal Component
import { MobileCardList } from '@cms/components/MobileCardList';
import { DataTable } from '@cms/components/DataTable';
import { FormField, FieldInput } from '@cms/components/FormField';
import { matchesOrderSearch } from '@cms/utils/entitySearch';
import { isDemoXmlInvoicingEnabled } from '@cms/demo/demoPlanTiers';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';

interface OrdersProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onNewOrder: () => void;
  onDeleteOrder?: (orderId: string) => void;
  onUpdateOrderNumber?: (orderId: string, newOrderNumber: string) => void;
  onGenerateTestOrder?: () => void;
  clients?: Client[]; // Add clients prop to pass to Invoices
}

export const Orders: React.FC<OrdersProps> = ({ orders, onSelectOrder, onNewOrder, onDeleteOrder, onUpdateOrderNumber, onGenerateTestOrder, clients = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED'>('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // State for Invoice Modal
  const [showInvoices, setShowInvoices] = useState(false);
  const demoPlanRevision = useDemoPlanRevision();
  const xmlInvoicingEnabled = useMemo(() => isDemoXmlInvoicingEnabled(), [demoPlanRevision]);

  useEffect(() => {
    if (!xmlInvoicingEnabled) setShowInvoices(false);
  }, [xmlInvoicingEnabled]);

  // State for Delete & Edit Modals
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<Order | null>(null);
  const [editNumberOrder, setEditNumberOrder] = useState<Order | null>(null);
  const [newOrderNumber, setNewOrderNumber] = useState('');

  const handleDeleteOrder = (order: Order) => {
    if (onDeleteOrder) {
      onDeleteOrder(order.id);
      setDeleteConfirmOrder(null);
    }
  };

  const handleUpdateOrderNumber = () => {
    if (editNumberOrder && onUpdateOrderNumber && newOrderNumber.trim()) {
      onUpdateOrderNumber(editNumberOrder.id, newOrderNumber);
      setEditNumberOrder(null);
      setNewOrderNumber('');
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = !searchTerm.trim() || matchesOrderSearch(order, searchTerm);

    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;

    // Date filter: if dateFilter is set, check if order.date matches
    // Note: order.date is DD/MM/YYYY string, input is YYYY-MM-DD
    let matchesDate = true;
    if (dateFilter) {
      const [y, m, d] = dateFilter.split('-');
      const formattedInput = `${d}/${m}/${y}`;
      matchesDate = order.date === formattedInput;
    }

    return matchesSearch && matchesStatus && matchesDate;
  }).sort((a, b) => {
    // Extract number from orderNumber (e.g., "#2026-0001" -> "2026" and "0001")
    const aMatch = a.orderNumber.match(/#(\d+)-(\d+)/);
    const bMatch = b.orderNumber.match(/#(\d+)-(\d+)/);

    if (!aMatch || !bMatch) return 0;

    const aYear = parseInt(aMatch[1], 10);
    const aNum = parseInt(aMatch[2], 10);
    const bYear = parseInt(bMatch[1], 10);
    const bNum = parseInt(bMatch[2], 10);

    // First sort by year (descending), then by number (descending) - Most recent first
    if (aYear !== bYear) return bYear - aYear;
    return bNum - aNum;
  });

  const exportCSV = () => {
    const headers = ["Order N.", "Data", "Cliente", "Totale", "Stato", "Metodo Pagamento", "Note"];
    const rows = filteredOrders.map(o => [
      o.orderNumber,
      o.date,
      o.clientName,
      o.payment.totalAmount.toFixed(2),
      o.status,
      o.payment.method,
      `"${(o.delivery.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `export_ordini_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-container space-y-4 page-enter">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 md:gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Ordini</h2>
          <p className="text-slate-400 text-sm mt-0.5">Gestione vendite e storico ordini.</p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {xmlInvoicingEnabled && (
          <button
            onClick={() => setShowInvoices(true)}
            className="inline-flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-xl font-bold text-xs md:text-sm text-white transition-all active:scale-95"
            style={{ background: 'linear-gradient(135deg,#f97316,#ea580c)', boxShadow: '0 4px 12px rgba(249,115,22,0.35)' }}
          >
            <Receipt size={15} /> <span className="hidden sm:inline">Fatturazione XML</span><span className="sm:hidden">XML</span>
          </button>
          )}
          <button
            onClick={exportCSV}
            className="btn-secondary text-xs md:text-sm"
            disabled={filteredOrders.length === 0}
          >
            <Download size={15} /> <span className="hidden sm:inline">Esporta CSV</span><span className="sm:hidden">CSV</span>
          </button>
          <button
            onClick={onNewOrder}
            className="btn-primary text-xs md:text-sm"
          >
            <Zap size={15} /> <span className="hidden sm:inline">Nuovo Ordine</span><span className="sm:hidden">+ Ordine</span>
          </button>
        </div>
      </div>

      {/* FILTERS TOOLBAR */}
      <div className="card-static p-3 md:p-4 flex flex-col gap-3">
        <FormField icon={Search} className="search-field flex-1 w-full">
          <FieldInput
            hasIconLeft
            placeholder="Cerca cliente, città, telefono, prodotto, n° ordine..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </FormField>
        <div className="flex gap-2 md:gap-4 flex-wrap items-center">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter('DRAFT')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                statusFilter === 'DRAFT'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
              }`}
            >
              Solo preventivi
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                statusFilter === 'ALL'
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              Tutti
            </button>
          </div>
          <div className="flex-1 md:flex-none min-w-[140px]">
            <FieldInput
              type="date"
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
            />
          </div>
          <div className="flex-1 md:flex-none min-w-[160px]">
            <FormField icon={Filter}>
              <select
                className="field-input field-input--icon-left appearance-none cursor-pointer text-slate-600"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
              >
              <option value="ALL">Tutti gli stati</option>
              <option value="DRAFT">Preventivi / Bozze</option>
              <option value="PENDING">In Lavorazione</option>
              <option value="CONFIRMED">Confermato</option>
              <option value="DELIVERED">Consegnato</option>
              </select>
            </FormField>
          </div>
        </div>
      </div>

      <div className="card card-table">
        {filteredOrders.length === 0 ? (
          <div className="p-6 md:p-12 text-center text-slate-400">
            <div className="mx-auto w-10 md:w-12 h-10 md:h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
              <FileText className="opacity-30 md:w-6 md:h-6" size={20} />
            </div>
            <p className="text-base md:text-lg">Nessun ordine trovato.</p>
            <p className="text-xs md:text-sm">Prova a modificare i filtri di ricerca.</p>
          </div>
        ) : (
          <>
            {/* MOBILE CARD VIEW */}
            <div className="md:hidden p-2">
              <MobileCardList
                items={filteredOrders.map((order) => {
                  const totalPaid = order.payment.history?.reduce((acc, t) => acc + t.amount, 0) ?? order.payment.deposit ?? 0;
                  const balance = Math.max(0, order.payment.totalAmount - totalPaid);
                  const isPaid = balance <= 0.05;
                  const fulfillment = getOrderFulfillment(order.items);
                  const ritiroInfo = order.delivery.method === 'PICKUP' && order.delivery.date
                    ? `Entro ${formatDisplayDate(order.delivery.date)}`
                    : fulfillment.isPartial
                      ? `${fulfillment.deliveredBoxes} ritirati, ${fulfillment.remainingBoxes} rimasti`
                      : undefined;

                  let statusLabel = "CREATO";
                  let badgeColor = "bg-slate-100 text-slate-600";

                  if (order.status === 'DRAFT') {
                    statusLabel = "PREVENTIVO";
                    badgeColor = "bg-slate-200 text-slate-700 font-extrabold";
                  } else if (order.status === 'PENDING') {
                    statusLabel = "CREATO";
                    badgeColor = "bg-yellow-100 text-yellow-700";
                  } else if (order.status === 'CONFIRMED') {
                    statusLabel = isPaid ? "SALDATO" : "CONFERMATO";
                    badgeColor = isPaid ? "bg-indigo-100 text-indigo-700" : "bg-blue-100 text-blue-700";
                  } else if (order.status === 'DELIVERED') {
                    statusLabel = "CONSEGNATO";
                    badgeColor = "bg-green-100 text-green-700";
                  }

                  return {
                    id: order.id,
                    primary: order.orderNumber,
                    secondary: order.clientName,
                    tertiary: statusLabel,
                    badgeColor,
                    meta: {
                      'Data': order.date,
                      'Totale': `€ ${order.payment.totalAmount.toFixed(2)}`,
                      'Pagamento': isPaid ? '✓ SALDATO' : `€ ${balance.toFixed(2)} DUE`,
                      ...(ritiroInfo ? { 'Ritiro': ritiroInfo } : {}),
                      'Stato': statusLabel
                    },
                    onClick: () => onSelectOrder(order)
                  };
                })}
              />
            </div>

            {/* DESKTOP TABLE VIEW */}
            <div className="hidden md:block">
              <DataTable flat>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    <th className="px-3 md:px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ordine</th>
                    <th className="px-3 md:px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden md:table-cell">Data</th>
                    <th className="px-3 md:px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Cliente</th>
                    <th className="px-3 md:px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Stato</th>
                    <th className="px-3 md:px-5 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Pagamento</th>
                    <th className="px-3 md:px-5 py-3 text-right text-[10px] font-bold text-slate-400 uppercase tracking-wider">Totale</th>
                    <th className="px-3 md:px-5 py-3 text-right text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Dovuto</th>
                    <th className="px-3 md:px-5 py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">Azioni</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {filteredOrders.map(order => {
                    const totalPaid = order.payment.history?.reduce((acc, t) => acc + t.amount, 0) ?? order.payment.deposit ?? 0;
                    const balance = Math.max(0, order.payment.totalAmount - totalPaid);
                    const isPaid = balance <= 0.05;
                    const fulfillment = getOrderFulfillment(order.items);

                    let statusColor = "bg-slate-100 text-slate-600";
                    let statusLabel = "CREATO";

                    if (order.status === 'DRAFT') {
                      statusColor = "bg-slate-200 text-slate-700 font-extrabold";
                      statusLabel = "PREVENTIVO";
                    } else if (order.status === 'PENDING') {
                      statusColor = "bg-yellow-100 text-yellow-700";
                      statusLabel = "CREATO";
                    } else if (order.status === 'CONFIRMED') {
                      if (isPaid) {
                        statusColor = "bg-indigo-100 text-indigo-700";
                        statusLabel = "SALDATO";
                      } else {
                        statusColor = "bg-blue-100 text-blue-700";
                        statusLabel = "CONFERMATO";
                      }
                    } else if (order.status === 'DELIVERED') {
                      statusColor = "bg-green-100 text-green-700";
                      statusLabel = "CONSEGNATO";
                    }

                    return (
                      <tr key={order.id} className="table-row-hover border-b border-slate-50 last:border-0 cursor-pointer" onClick={() => onSelectOrder(order)}>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap text-xs md:text-sm">
                          <div className="font-bold text-slate-800">{order.orderNumber}</div>
                          {order.delivery.method === 'PICKUP' && order.delivery.date && (
                            <div className="text-[10px] text-amber-600 font-medium mt-0.5">Entro {formatDisplayDate(order.delivery.date)}</div>
                          )}
                          {fulfillment.isPartial && (
                            <div className="text-[10px] text-indigo-600 font-bold mt-0.5">{fulfillment.deliveredBoxes} ritirati, {fulfillment.remainingBoxes} rimasti</div>
                          )}
                        </td>
                        <td className="px-2 md:px-6 py-2 md:py-4 text-xs md:text-sm text-slate-500 hidden md:table-cell">{order.date}</td>
                        <td className="px-2 md:px-6 py-2 md:py-4 text-xs md:text-sm font-medium text-slate-800 hidden lg:table-cell col-wrap">{order.clientName}</td>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-1.5 md:px-2.5 py-0.5 rounded-full text-[8px] md:text-[10px] uppercase font-bold tracking-wide ${statusColor}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap hidden sm:table-cell">
                          <span className={`inline-flex items-center px-1.5 md:px-2.5 py-0.5 rounded-full text-[8px] md:text-[10px] font-bold ${balance <= 0.01 ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-amber-50 text-amber-600 border border-amber-200'}`}>
                            {balance <= 0.01 ? 'SALDATO' : 'DA SALDARE'}
                          </span>
                        </td>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap text-xs md:text-sm text-right font-bold text-slate-800">€ {order.payment.totalAmount.toFixed(2)}</td>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap text-xs md:text-sm text-right hidden sm:table-cell">
                          {balance > 0.01 ? (
                            <span className="text-red-600 font-bold">€ {balance.toFixed(2)}</span>
                          ) : (
                            <span className="text-green-600 flex justify-end items-center gap-1"><CheckCircle2 size={14} /></span>
                          )}
                        </td>
                        <td className="px-2 md:px-6 py-2 md:py-4 whitespace-nowrap text-right">
                          <div className="flex justify-center gap-1 md:gap-2" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => setEditNumberOrder(order)}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-600 p-1 md:p-2 rounded-lg transition-colors border border-blue-200"
                              title="Modifica numero documento"
                            >
                              <Edit2 size={14} className="md:w-4 md:h-4" />
                            </button>
                            {['DRAFT', 'PENDING'].includes(order.status) && (
                              <button
                                onClick={() => setDeleteConfirmOrder(order)}
                                className="bg-red-50 hover:bg-red-100 text-red-600 p-1 md:p-2 rounded-lg transition-colors border border-red-200"
                                title="Elimina ordine"
                              >
                                <Trash2 size={14} className="md:w-4 md:h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            </div>
          </>
        )}
      </div>

      {/* INVOICE MODAL */}
      {xmlInvoicingEnabled && showInvoices && (
        <Invoices
          orders={orders}
          clients={clients}
          onClose={() => setShowInvoices(false)}
        />
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmOrder && (
        <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4">
          <div className="modal-panel bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-4">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Elimina Ordine?</h3>
              <p className="text-slate-600 mb-6">
                Stai per eliminare l'ordine <strong>{deleteConfirmOrder.orderNumber}</strong> del cliente <strong>{deleteConfirmOrder.clientName}</strong>. Questa azione non può essere annullata.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirmOrder(null)}
                  className="btn-secondary flex-1 justify-center"
                >
                  Annulla
                </button>
                <button
                  onClick={() => handleDeleteOrder(deleteConfirmOrder)}
                  className="btn-danger flex-1 justify-center"
                >
                  Elimina
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ORDER NUMBER MODAL */}
      {editNumberOrder && (
        <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4">
          <div className="modal-panel bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-4">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Modifica Numero Documento</h3>
              <p className="text-slate-600 mb-4">
                Ordine: <strong>{editNumberOrder.clientName}</strong>
              </p>
              <div className="mb-6">
                <label className="block text-sm font-bold text-slate-700 mb-2">Nuovo Numero Documento</label>
                <input
                  type="text"
                  value={newOrderNumber}
                  onChange={e => setNewOrderNumber(e.target.value)}
                  placeholder={editNumberOrder.orderNumber}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 px-4 text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setEditNumberOrder(null);
                    setNewOrderNumber('');
                  }}
                  className="btn-secondary flex-1 justify-center"
                >
                  Annulla
                </button>
                <button
                  onClick={handleUpdateOrderNumber}
                  disabled={!newOrderNumber.trim()}
                  className="btn-primary flex-1 justify-center disabled:opacity-40 disabled:pointer-events-none"
                >
                  Salva
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
