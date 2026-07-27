
import React, { useState, useEffect } from 'react';
import { Order, DeliveryInfo } from '@cms/types';
import {
  Truck, MapPin, Calendar, Edit2, CheckCircle, PackageCheck, Phone,
  MessageCircle, AlertTriangle, Building2, ChevronRight,
} from 'lucide-react';
import { getOrderFulfillment, formatDisplayDate, isPickupOverdue } from '@cms/utils/orderUtils';
import { buildWhatsAppMessage, openWhatsAppChat, type WhatsAppTemplateId } from '@cms/utils/whatsappUtils';
import { MobileAppBar, MobileScreen, scrollAppToTop } from '@cms/components/mobile/mobileAppShell';
import {
  MobileFilterChips, MobileCard, MobileEmptyState, MobilePrimaryButton,
} from '@cms/components/mobile/mobileOrderUi';

interface MobileLogisticsProps {
  orders: Order[];
  onUpdateOrder: (order: Order) => void;
}

type FilterKey = 'ALL' | 'TO_DELIVER' | 'DELIVERED';

const FILTER_OPTIONS: { value: FilterKey; label: string }[] = [
  { value: 'TO_DELIVER', label: 'Da fare' },
  { value: 'DELIVERED', label: 'Completati' },
  { value: 'ALL', label: 'Tutti' },
];

const mobileFieldClass =
  'w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-900 bg-white min-h-[48px] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';

export const MobileLogistics: React.FC<MobileLogisticsProps> = ({ orders, onUpdateOrder }) => {
  const [filter, setFilter] = useState<FilterKey>('TO_DELIVER');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editDeliveryData, setEditDeliveryData] = useState<DeliveryInfo>({
    method: 'DELIVERY', address: '', city: '', zip: '', province: '', date: '',
  });

  useEffect(() => {
    scrollAppToTop();
  }, [filter]);

  const logisticOrders = orders.filter((o) => o.status !== 'PENDING');
  const toDeliverCount = logisticOrders.filter((o) => o.status !== 'DELIVERED').length;
  const deliveredCount = logisticOrders.filter((o) => o.status === 'DELIVERED').length;

  const filteredOrders = logisticOrders
    .filter((o) => {
      const isCompleted = o.status === 'DELIVERED';
      if (filter === 'TO_DELIVER') return !isCompleted;
      if (filter === 'DELIVERED') return isCompleted;
      return true;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const openWhatsApp = (order: Order, kind: WhatsAppTemplateId) => {
    if (!openWhatsAppChat(order.clientPhone || '', buildWhatsAppMessage(kind, {
      clientName: order.clientName,
      orderNumber: order.orderNumber,
      companyName: 'Aldem',
    }))) {
      alert('Numero telefono cliente non presente.');
    }
  };

  const handleEditClick = (order: Order) => {
    setEditingOrderId(order.id);
    setEditDeliveryData({ ...order.delivery, method: 'DELIVERY' });
  };

  const handleSaveDelivery = (originalOrder: Order) => {
    onUpdateOrder({
      ...originalOrder,
      delivery: { ...editDeliveryData, method: 'DELIVERY' },
    });
    setEditingOrderId(null);
  };

  const markAsDelivered = (order: Order) => {
    if (window.confirm(`Confermi la consegna dell'ordine ${order.orderNumber}?`)) {
      onUpdateOrder({ ...order, status: 'DELIVERED' });
    }
  };

  return (
    <MobileScreen
      appBar={
        <MobileAppBar
          title="Consegne"
          subtitle={`${toDeliverCount} da fare · ${deliveredCount} completate`}
        />
      }
    >
      <div className="grid grid-cols-3 gap-2 mb-4">
        {([
          { key: 'TO_DELIVER' as const, count: toDeliverCount, label: 'Da fare', active: 'bg-indigo-600 text-white border-indigo-600' },
          { key: 'DELIVERED' as const, count: deliveredCount, label: 'Fatte', active: 'text-white border-[var(--brand-primary)] bg-[var(--brand-primary)]' },
          { key: 'ALL' as const, count: logisticOrders.length, label: 'Totali', active: 'bg-slate-900 text-white border-slate-900' },
        ]).map((stat) => (
          <button
            key={stat.key}
            type="button"
            onClick={() => setFilter(stat.key)}
            className={`rounded-2xl border p-3 text-left transition-colors min-h-[72px] ${
              filter === stat.key ? stat.active : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <div className="text-2xl font-black leading-none">{stat.count}</div>
            <div className="text-[11px] font-bold uppercase opacity-80 mt-1">{stat.label}</div>
          </button>
        ))}
      </div>

      <div className="mb-4">
        <MobileFilterChips<FilterKey> options={FILTER_OPTIONS} value={filter} onChange={setFilter} />
      </div>

      {filteredOrders.length === 0 ? (
        <MobileEmptyState
          icon={<Truck size={28} />}
          title="Nessuna consegna"
          subtitle="Non ci sono ordini con i filtri selezionati"
        />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isEditing = editingOrderId === order.id;
            const isPickup = order.delivery.method === 'PICKUP';
            const isDelivered = order.status === 'DELIVERED';
            const fulfillment = getOrderFulfillment(order.items);

            return (
              <MobileCard key={order.id} className={isEditing ? 'ring-2 ring-indigo-500 border-indigo-200' : ''}>
                <div className="p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-black text-lg text-slate-900 leading-tight">{order.orderNumber}</p>
                      <p className="text-sm text-slate-500 mt-0.5">{order.date}</p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                        isDelivered ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {isDelivered ? 'Consegnato' : 'In attesa'}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Cliente</p>
                    <p className="font-bold text-slate-900 text-base leading-snug">{order.clientName}</p>
                    {order.clientPhone && (
                      <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                        <Phone size={14} /> {order.clientPhone}
                      </p>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <p className="text-sm font-bold text-indigo-700 flex items-center gap-2">
                        <Edit2 size={16} /> Modifica consegna
                      </p>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Indirizzo</label>
                        <input
                          className={mobileFieldClass}
                          value={editDeliveryData.address || ''}
                          onChange={(e) => setEditDeliveryData({ ...editDeliveryData, address: e.target.value })}
                          placeholder="Via..."
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Città</label>
                        <input
                          className={mobileFieldClass}
                          value={editDeliveryData.city || ''}
                          onChange={(e) => setEditDeliveryData({ ...editDeliveryData, city: e.target.value })}
                          placeholder="Città"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-500 uppercase">CAP</label>
                          <input
                            className={mobileFieldClass}
                            value={editDeliveryData.zip || ''}
                            onChange={(e) => setEditDeliveryData({ ...editDeliveryData, zip: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-500 uppercase">Prov.</label>
                          <input
                            className={mobileFieldClass}
                            value={editDeliveryData.province || ''}
                            onChange={(e) => setEditDeliveryData({ ...editDeliveryData, province: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase">Data prevista</label>
                        <input
                          type="date"
                          className={mobileFieldClass}
                          value={editDeliveryData.date || ''}
                          onChange={(e) => setEditDeliveryData({ ...editDeliveryData, date: e.target.value })}
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingOrderId(null)}
                          className="flex-1 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 min-h-[48px]"
                        >
                          Annulla
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveDelivery(order)}
                          className="flex-1 py-3 rounded-xl font-bold text-white bg-indigo-600 min-h-[48px]"
                        >
                          Salva
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Destinazione</p>
                        {isPickup ? (
                          <div className="space-y-2">
                            <p className="text-amber-700 font-bold text-sm flex items-center gap-2">
                              <Building2 size={16} /> Ritiro in sede
                            </p>
                            {order.delivery.date && (
                              <p
                                className={`text-sm flex items-center gap-1.5 font-medium ${
                                  isPickupOverdue(order.delivery.date) ? 'text-red-600' : 'text-slate-600'
                                }`}
                              >
                                <Calendar size={14} />
                                Entro {formatDisplayDate(order.delivery.date)}
                                {isPickupOverdue(order.delivery.date) && <AlertTriangle size={14} />}
                              </p>
                            )}
                            {fulfillment.isPartial && (
                              <p className="text-sm font-bold text-indigo-700">
                                {fulfillment.deliveredBoxes} ritirati · {fulfillment.remainingBoxes} rimanenti
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <p className="font-semibold text-slate-800 text-sm leading-relaxed flex items-start gap-2">
                              <MapPin size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                              {[order.delivery.address, order.delivery.city].filter(Boolean).join(', ') || 'Indirizzo da completare'}
                            </p>
                            {order.delivery.date && (
                              <p className="text-sm text-slate-500 mt-2 flex items-center gap-1.5 pl-6">
                                <Calendar size={14} /> {formatDisplayDate(order.delivery.date)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Articoli</p>
                        <div className="flex flex-wrap gap-2">
                          {order.items.slice(0, 4).map((item, index) => (
                            <span
                              key={`${item.productId}-${index}`}
                              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700"
                            >
                              {item.quantityBoxes}x {item.productCode}
                            </span>
                          ))}
                          {order.items.length > 4 && (
                            <span className="bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-500">
                              +{order.items.length - 4}
                            </span>
                          )}
                        </div>
                      </div>

                      {!isDelivered ? (
                        <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => handleEditClick(order)}
                            className="w-full py-3 rounded-xl font-bold text-sm text-slate-700 bg-white border border-slate-200 min-h-[48px] flex items-center justify-center gap-2"
                          >
                            <Edit2 size={16} />
                            {isPickup ? 'Aggiungi consegna' : 'Modifica indirizzo'}
                            <ChevronRight size={16} className="ml-auto text-slate-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openWhatsApp(order, isPickup ? 'pickup_ready' : 'delivery_started')}
                            className="w-full py-3 rounded-xl font-bold text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 min-h-[48px] flex items-center justify-center gap-2"
                          >
                            <MessageCircle size={16} /> WhatsApp cliente
                          </button>
                          <MobilePrimaryButton onClick={() => markAsDelivered(order)} className="!min-h-[48px]">
                            <PackageCheck size={18} /> Segna consegnato
                          </MobilePrimaryButton>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-3 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-2 text-emerald-600">
                            <CheckCircle size={22} />
                            <span className="text-sm font-bold">Completato</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openWhatsApp(order, 'delivered')}
                            className="w-full py-3 rounded-xl font-bold text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 min-h-[48px] flex items-center justify-center gap-2"
                          >
                            <MessageCircle size={16} /> Avvisa cliente
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </MobileCard>
            );
          })}
        </div>
      )}
    </MobileScreen>
  );
};
