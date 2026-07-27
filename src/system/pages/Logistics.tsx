
import React, { useState } from 'react';
import { Order, DeliveryInfo } from '@cms/types';
import { Truck, MapPin, Calendar, Edit2, CheckCircle, PackageCheck, Phone, Navigation, MessageCircle, AlertTriangle } from 'lucide-react';
import { getOrderFulfillment, formatDisplayDate, isPickupOverdue } from '@cms/utils/orderUtils';
import { buildWhatsAppMessage, openWhatsAppChat, type WhatsAppTemplateId } from '@cms/utils/whatsappUtils';

interface LogisticsProps {
    orders: Order[];
    onUpdateOrder: (order: Order) => void;
}

export const Logistics: React.FC<LogisticsProps> = ({ orders, onUpdateOrder }) => {
    const [filter, setFilter] = useState<'ALL' | 'TO_DELIVER' | 'DELIVERED'>('TO_DELIVER');
    const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
    const [editDeliveryData, setEditDeliveryData] = useState<DeliveryInfo>({
        method: 'DELIVERY', address: '', city: '', zip: '', province: '', date: ''
    });

    const filteredOrders = orders.filter(o => {
        // Show Confirmed orders. Delivery can be pending (PICKUP that needs switch) or existing DELIVERY
        if (o.status === 'PENDING') return false;

        const isDelivery = o.delivery.method === 'DELIVERY';
        const isCompleted = o.status === 'DELIVERED';

        if (filter === 'TO_DELIVER') return !isCompleted;
        if (filter === 'DELIVERED') return isCompleted;
        return true;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const logisticOrders = orders.filter(o => o.status !== 'PENDING');
    const toDeliverCount = logisticOrders.filter(o => o.status !== 'DELIVERED').length;
    const deliveredCount = logisticOrders.filter(o => o.status === 'DELIVERED').length;

    const handleEditClick = (order: Order) => {
        setEditingOrderId(order.id);
        setEditDeliveryData({ ...order.delivery, method: 'DELIVERY' }); // Force switch to delivery mode on edit
    };

    const handleSaveDelivery = (originalOrder: Order) => {
        const updated: Order = {
            ...originalOrder,
            delivery: {
                ...editDeliveryData,
                method: 'DELIVERY' // Ensure it's marked as delivery
            }
        };
        onUpdateOrder(updated);
        setEditingOrderId(null);
    };

    const markAsDelivered = (order: Order) => {
        if (window.confirm(`Confermi la consegna dell'ordine ${order.orderNumber}?`)) {
            onUpdateOrder({ ...order, status: 'DELIVERED' });
        }
    };

    const openWhatsApp = (order: Order, kind: WhatsAppTemplateId) => {
        const phone = order.clientPhone;
        if (!openWhatsAppChat(phone || '', buildWhatsAppMessage(kind, {
            clientName: order.clientName,
            orderNumber: order.orderNumber,
            companyName: 'Aldem',
        }))) {
            alert('Numero telefono cliente non presente.');
        }
    };

    return (
        <div className="page-container space-y-4 min-h-full page-enter">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">Logistica & Consegne</h2>
                    <p className="text-slate-500 text-sm md:text-base max-w-sm">Gestione spedizioni e pianificazione tecnica.</p>
                </div>

                <div className="w-full md:w-auto bg-white p-1 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-1">
                    <button onClick={() => setFilter('TO_DELIVER')} className={`min-h-[44px] px-2 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold leading-tight text-center transition-colors ${filter === 'TO_DELIVER' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>Da Consegnare</button>
                    <button onClick={() => setFilter('DELIVERED')} className={`min-h-[44px] px-2 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold leading-tight text-center transition-colors ${filter === 'DELIVERED' ? 'bg-green-100 text-green-700' : 'text-slate-500 hover:text-slate-700'}`}>Completati</button>
                    <button onClick={() => setFilter('ALL')} className={`min-h-[44px] px-2 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold leading-tight text-center transition-colors ${filter === 'ALL' ? 'bg-slate-100 text-slate-700' : 'text-slate-500 hover:text-slate-700'}`}>Tutti</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <button onClick={() => setFilter('TO_DELIVER')} className={`rounded-xl border p-3 text-left transition-colors ${filter === 'TO_DELIVER' ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' : 'bg-white text-slate-700 border-slate-200'}`}>
                    <div className="text-2xl font-black leading-none">{toDeliverCount}</div>
                    <div className="text-[10px] font-bold uppercase opacity-80 mt-1">Da fare</div>
                </button>
                <button onClick={() => setFilter('DELIVERED')} className={`rounded-xl border p-3 text-left transition-colors ${filter === 'DELIVERED' ? 'bg-green-600 text-white border-green-600 shadow-sm' : 'bg-white text-slate-700 border-slate-200'}`}>
                    <div className="text-2xl font-black leading-none">{deliveredCount}</div>
                    <div className="text-[10px] font-bold uppercase opacity-80 mt-1">Fatte</div>
                </button>
                <button onClick={() => setFilter('ALL')} className={`rounded-xl border p-3 text-left transition-colors ${filter === 'ALL' ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-700 border-slate-200'}`}>
                    <div className="text-2xl font-black leading-none">{logisticOrders.length}</div>
                    <div className="text-[10px] font-bold uppercase opacity-80 mt-1">Totali</div>
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {filteredOrders.map(order => {
                    const isEditing = editingOrderId === order.id;
                    const isPickup = order.delivery.method === 'PICKUP';

                    return (
                        <div key={order.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all ${isEditing ? 'ring-2 ring-indigo-500 border-indigo-500' : 'border-slate-200 hover:shadow-md'}`}>
                            <div className="p-4 md:p-6 flex flex-col md:flex-row gap-4 md:gap-6">

                                {/* LEFT: STATUS & ID */}
                                <div className="md:w-52 flex-shrink-0 border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-4">
                                    <div className="flex items-start justify-between gap-3 md:block">
                                        <div>
                                            <span className="font-black text-xl text-slate-900 block leading-tight">{order.orderNumber}</span>
                                            <span className="text-xs text-slate-500 block mt-1">{order.date}</span>
                                        </div>
                                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase ${order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' : 'bg-indigo-50 text-indigo-700'}`}>
                                            {order.status === 'DELIVERED' ? 'Consegnato' : 'In Attesa'}
                                        </div>
                                    </div>

                                    {!isEditing && isPickup && order.status !== 'DELIVERED' && (
                                        <div className="mt-4 space-y-2">
                                            <div className="bg-amber-50 p-2.5 rounded-xl text-[10px] text-amber-700 font-bold text-center border border-amber-100">
                                                RITIRO IN SEDE
                                            </div>
                                            {order.delivery.date && (
                                                <div className={`p-2 rounded-xl text-[10px] font-bold text-center border ${isPickupOverdue(order.delivery.date) ? 'bg-red-50 text-red-700 border-red-100' : 'bg-white text-slate-600 border-slate-100'}`}>
                                                    <Calendar size={10} className="inline mr-1" />
                                                    Entro: {formatDisplayDate(order.delivery.date)}
                                                </div>
                                            )}
                                            {(() => {
                                                const f = getOrderFulfillment(order.items);
                                                if (f.isPartial) return (
                                                    <div className="bg-indigo-50 p-2 rounded-xl text-[10px] text-indigo-700 font-bold text-center border border-indigo-100">
                                                        {f.deliveredBoxes} ritirati — {f.remainingBoxes} rimanenti
                                                    </div>
                                                );
                                                return null;
                                            })()}
                                        </div>
                                    )}
                                </div>

                                {/* CENTER: DETAILS OR EDIT FORM */}
                                <div className="flex-1">
                                    {isEditing ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
                                            <div className="col-span-2 flex items-center gap-2 mb-2 text-indigo-700 font-bold">
                                                <Edit2 size={16} /> Modifica Dati Consegna
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-slate-400 uppercase">Indirizzo</label>
                                                <input
                                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                                                    value={editDeliveryData.address || ''}
                                                    onChange={e => setEditDeliveryData({ ...editDeliveryData, address: e.target.value })}
                                                    placeholder="Via..."
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-slate-400 uppercase">Città</label>
                                                <input
                                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                                                    value={editDeliveryData.city || ''}
                                                    onChange={e => setEditDeliveryData({ ...editDeliveryData, city: e.target.value })}
                                                    placeholder="Città"
                                                />
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase">CAP</label>
                                                    <input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editDeliveryData.zip || ''} onChange={e => setEditDeliveryData({ ...editDeliveryData, zip: e.target.value })} />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase">Prov</label>
                                                    <input className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" value={editDeliveryData.province || ''} onChange={e => setEditDeliveryData({ ...editDeliveryData, province: e.target.value })} />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-slate-400 uppercase">Data Prevista</label>
                                                <input
                                                    type="date"
                                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                                                    value={editDeliveryData.date || ''}
                                                    onChange={e => setEditDeliveryData({ ...editDeliveryData, date: e.target.value })}
                                                />
                                            </div>
                                            <div className="col-span-2 flex gap-2 justify-end mt-2">
                                                <button onClick={() => setEditingOrderId(null)} className="text-slate-500 font-bold text-sm px-4 py-2">Annulla</button>
                                                <button onClick={() => handleSaveDelivery(order)} className="bg-indigo-600 text-white font-bold text-sm px-4 py-2 rounded-lg hover:bg-indigo-700">Salva Modifiche</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                                            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Cliente</p>
                                                <p className="font-black text-slate-900 text-lg leading-tight">{order.clientName}</p>
                                                <div className="flex items-center gap-2 mt-1 text-slate-500 text-xs">
                                                    <Phone size={12} /> {order.clientPhone || 'Non spec.'}
                                                </div>
                                            </div>
                                            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Destinazione</p>
                                                {isPickup ? (
                                                    <div>
                                                        <p className="text-amber-600 font-bold text-sm">Cliente ha scelto RITIRO IN SEDE</p>
                                                        {order.delivery.date && (
                                                            <p className={`text-xs mt-1 flex items-center gap-1 font-bold ${isPickupOverdue(order.delivery.date) ? 'text-red-600' : 'text-slate-600'}`}>
                                                                <Calendar size={12} />
                                                                Da ritirare entro: {formatDisplayDate(order.delivery.date)}
                                                                {isPickupOverdue(order.delivery.date) && <AlertTriangle size={12} />}
                                                            </p>
                                                        )}
                                                        {(() => {
                                                            const f = getOrderFulfillment(order.items);
                                                            if (f.isPartial) return (
                                                                <p className="text-xs mt-1 font-bold text-indigo-700">
                                                                    Ha preso {f.deliveredBoxes} colli — {f.remainingBoxes} rimanenti
                                                                </p>
                                                            );
                                                            return null;
                                                        })()}
                                                    </div>
                                                ) : (
                                                    <>
                                                        <p className="font-bold text-slate-800 flex items-start gap-2">
                                                            <MapPin size={16} className="text-indigo-500 mt-0.5 shrink-0" />
                                                            {order.delivery.address || 'Indirizzo non inserito'}, {order.delivery.city || 'citta non inserita'}
                                                        </p>
                                                        <p className="text-xs text-slate-500 pl-6 mt-1 flex flex-wrap gap-3">
                                                            <span className="flex items-center gap-1"><Calendar size={12} /> {order.delivery.date || 'Data non fissata'}</span>
                                                        </p>
                                                    </>
                                                )}
                                            </div>

                                            <div className="md:col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-100 mt-2">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Articoli</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {order.items.slice(0, 4).map((item, index) => (
                                                        <span key={`${item.productId}-${index}`} className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700">
                                                            {item.quantityBoxes}x {item.productCode}
                                                        </span>
                                                    ))}
                                                    {order.items.length > 4 && (
                                                        <span className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-500">
                                                            +{order.items.length - 4}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* RIGHT: ACTIONS */}
                                {!isEditing && order.status !== 'DELIVERED' && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 md:flex md:flex-col gap-2 justify-center md:w-40 md:pl-4 md:border-l border-slate-100">
                                        <button
                                            onClick={() => handleEditClick(order)}
                                            className="w-full py-2 bg-white border border-slate-300 rounded-lg text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <Edit2 size={14} /> {isPickup ? 'Aggiungi Consegna' : 'Modifica'}
                                        </button>

                                        <button
                                            onClick={() => openWhatsApp(order, isPickup ? 'pickup_ready' : 'delivery_started')}
                                            className="w-full py-2 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <MessageCircle size={14} /> WhatsApp
                                        </button>

                                        <button
                                            onClick={() => markAsDelivered(order)}
                                            className="w-full py-2 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            <PackageCheck size={14} /> CONSEGNATO
                                        </button>
                                    </div>
                                )}
                                {order.status === 'DELIVERED' && (
                                    <div className="flex flex-col justify-center items-center md:w-40 md:pl-4 md:border-l border-slate-100 text-green-600">
                                        <CheckCircle size={32} />
                                        <span className="text-xs font-bold mt-1">Completato</span>
                                        <button
                                            onClick={() => openWhatsApp(order, 'delivered')}
                                            className="mt-3 w-full py-2 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <MessageCircle size={14} /> Avvisa
                                        </button>
                                    </div>
                                )}

                            </div>
                        </div>
                    );
                })}

                {filteredOrders.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                        <Truck size={48} className="mx-auto mb-4 opacity-20" />
                        <p>Nessuna consegna trovata con i filtri attuali.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
