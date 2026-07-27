import React, { useState } from 'react';
import { Order, Client } from '@cms/types';
import { Search, Receipt, Download, FileText, X, User, Calendar, CreditCard, AlertCircle } from 'lucide-react';
import { generateInvoiceXML } from '@cms/utils/invoiceGenerator';
import { getCompanyForDocuments } from '@cms/utils/orgSettings';
import { getBillingSqm } from '@cms/utils/orderUtils';
import { DataTable } from '@cms/components/DataTable';
import { matchesOrderSearch } from '@cms/utils/entitySearch';

interface InvoicesProps {
    orders: Order[];
    clients: Client[];
    onClose: () => void;
}

export const Invoices: React.FC<InvoicesProps> = ({ orders, clients, onClose }) => {
    const companyName = getCompanyForDocuments().Name;
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    // Helper for date sorting (DD/MM/YYYY)
    const parseDate = (dateStr: string) => {
        if (!dateStr) return new Date(0);
        const parts = dateStr.split('/');
        if (parts.length === 3) {
            return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
        }
        return new Date(0);
    };

    // Only show orders that are meaningful to invoice (confirmed or delivered)
    const invoiceableOrders = orders.filter(o =>
        o.status !== 'PENDING' &&
        (!searchTerm.trim() || matchesOrderSearch(o, searchTerm))
    ).sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime());

    const handleDownloadXML = () => {
        if (!selectedOrder) return;

        const client = clients.find(c => c.id === selectedOrder.clientId);
        if (!client) {
            alert("Errore: Dati cliente non trovati.");
            return;
        }

        try {
            const xmlContent = generateInvoiceXML(selectedOrder, client);
            const blob = new Blob([xmlContent], { type: 'application/xml' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            // Format filename: IT[PIVA]_[OrderNum].xml
            const cleanOrderNum = selectedOrder.orderNumber.replace(/[^a-zA-Z0-9]/g, '');
            link.download = `IT${client.vatNumber || client.taxId || '00000000000'}_${cleanOrderNum}.xml`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (e) {
            console.error(e);
            alert("Errore nella generazione dell'XML.");
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] h-[90vh] flex flex-col overflow-hidden ring-1 ring-slate-900/5">

                {/* HEADER */}
                <div className="bg-white px-6 py-4 border-b border-slate-200 flex justify-between items-center z-20 shadow-sm shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="bg-orange-100 p-2.5 rounded-xl">
                            <Receipt className="text-orange-600" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900">
                                Fatturazione Elettronica
                            </h2>
                            <p className="text-slate-500 text-sm font-medium">Generazione XML per SDI / Aruba</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-700 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="grid grid-cols-12 h-full overflow-hidden bg-slate-50">

                    {/* LEFT: LIST (3 cols) */}
                    <div className="col-span-12 md:col-span-4 lg:col-span-3 border-r border-slate-200 flex flex-col bg-white overflow-hidden">
                        <div className="p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" size={18} />
                                <input
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:bg-white transition-all placeholder:text-slate-400"
                                    placeholder="Cerca ordine, cliente, città, prodotto..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="overflow-y-auto flex-1 p-3 space-y-2 custom-scrollbar">
                            {invoiceableOrders.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm font-medium">
                                    <FileText size={32} className="mb-2 opacity-20" />
                                    Nessun ordine trovato.
                                </div>
                            ) : (
                                invoiceableOrders.map(order => {
                                    const isSelected = selectedOrder?.id === order.id;
                                    return (
                                        <div
                                            key={order.id}
                                            onClick={() => setSelectedOrder(order)}
                                            className={`p-4 rounded-xl border cursor-pointer transition-all relative ${isSelected ? 'bg-orange-50 border-orange-200 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50'}`}
                                        >
                                            {isSelected && <div className="absolute left-0 top-4 bottom-4 w-1 bg-orange-500 rounded-r-full"></div>}
                                            <div className="flex justify-between items-start mb-2">
                                                <span className={`font-bold text-sm ${isSelected ? 'text-orange-700' : 'text-slate-900'}`}>{order.orderNumber}</span>
                                                <span className="text-xs font-medium text-slate-400">{order.date}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <User size={14} className={isSelected ? 'text-orange-400' : 'text-slate-400'} />
                                                <div className="text-sm font-semibold text-slate-700 truncate">{order.clientName}</div>
                                            </div>
                                            <div className="flex justify-between items-end">
                                                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider border ${order.status === 'DELIVERED' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-blue-50 text-blue-700 border-blue-100'}`}>
                                                    {order.status === 'DELIVERED' ? 'Consegnato' : 'Confermato'}
                                                </span>
                                                <span className="font-bold text-slate-800 text-sm">€ {order.payment.totalAmount.toFixed(2)}</span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                        {selectedOrder && (
                            <div className="md:hidden border-t border-slate-200 bg-white p-4 space-y-4 shrink-0" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
                                <div>
                                    <p className="font-bold text-slate-900">{selectedOrder.orderNumber}</p>
                                    <p className="text-sm text-slate-600">{selectedOrder.clientName}</p>
                                    <p className="text-lg font-extrabold text-orange-600 mt-2">€ {selectedOrder.payment.totalAmount.toFixed(2)}</p>
                                    <p className="text-xs text-slate-500 mt-1">{selectedOrder.items.length} righe · {selectedOrder.date}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleDownloadXML}
                                    className="w-full bg-orange-600 hover:bg-orange-700 text-white px-6 py-3.5 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 min-h-[52px]"
                                >
                                    <Download size={18} /> Scarica XML
                                </button>
                            </div>
                        )}
                    </div>

                    {/* RIGHT: PREVIEW (9 cols) */}
                    <div className="hidden md:flex md:col-span-8 lg:col-span-9 flex-col h-full overflow-hidden relative bg-slate-100/50">
                        {selectedOrder ? (
                            <div className="flex flex-col h-full">
                                {/* Action Bar */}
                                <div className="px-4 py-2 bg-white border-b border-slate-200 flex justify-between items-center shadow-sm shrink-0">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                            Dettagli Fattura
                                        </h3>
                                        <div className="flex items-center gap-4 text-sm text-slate-500">
                                            <span className="flex items-center gap-1"><FileText size={14} /> {selectedOrder.orderNumber}</span>
                                            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                            <span className="flex items-center gap-1"><Calendar size={14} /> {new Date().toLocaleDateString('it-IT')}</span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleDownloadXML}
                                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-orange-200 flex items-center gap-2 transition-all active:scale-95 transform hover:-translate-y-0.5"
                                    >
                                        <Download size={18} /> Scarica XML
                                    </button>
                                </div>

                                {/* Scrollable Document Area */}
                                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                                    <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-sm min-h-[800px] flex flex-col relative border border-slate-200">
                                        {/* Invoice Header */}
                                        <div className="p-10 border-b-2 border-slate-100">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-1">FATTURA</h1>
                                                    <p className="text-slate-400 font-medium uppercase tracking-widest text-xs">Elettronica (Anteprima Dati)</p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-2xl font-bold text-orange-600">{companyName}</div>
                                                    <div className="text-sm text-slate-500 mt-1">
                                                        Via Lonna 70<br />
                                                        10040 Leini (TO)<br />
                                                        P.IVA 12345678901
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-12">
                                                <div>
                                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Destinatario (Cliente)</p>
                                                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                                                        <p className="font-bold text-slate-900 text-lg mb-1">{selectedOrder.clientName}</p>
                                                        <div className="text-sm text-slate-600 leading-relaxed">
                                                            {selectedOrder.clientAddress}<br />
                                                            {selectedOrder.clientZip} {selectedOrder.clientCity} ({selectedOrder.clientProvince})
                                                        </div>
                                                        <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-2 text-sm">
                                                            <span className="font-bold text-slate-500 text-xs uppercase">CF/PIVA</span>
                                                            <span className="font-mono font-bold text-slate-800">{selectedOrder.clientTaxId}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="space-y-4">
                                                    <div className="flex justify-between border-b border-slate-100 pb-2">
                                                        <span className="text-slate-500 font-medium">Numero Documento</span>
                                                        <span className="font-bold text-slate-900">{selectedOrder.orderNumber.replace('#', '')}</span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-100 pb-2">
                                                        <span className="text-slate-500 font-medium">Data Emissione</span>
                                                        <span className="font-bold text-slate-900">{new Date().toLocaleDateString('it-IT')}</span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-100 pb-2">
                                                        <span className="text-slate-500 font-medium">Codice Destinatario</span>
                                                        <span className="font-mono font-bold text-slate-900">0000000</span>
                                                    </div>
                                                    <div className="flex justify-between border-b border-slate-100 pb-2">
                                                        <span className="text-slate-500 font-medium">Divisa</span>
                                                        <span className="font-bold text-slate-900">EUR</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Invoice Body */}
                                        <div className="p-10 flex-1">
                                            <DataTable flat>
                                                <thead>
                                                    <tr className="border-b-2 border-slate-100">
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider w-12">#</th>
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Descrizione Beni / Servizi</th>
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right w-24">Q.tà</th>
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right w-32">Prezzo Unit.</th>
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right w-20">IVA</th>
                                                        <th className="py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right w-32">Importo</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-50">
                                                    {selectedOrder.items.map((item, i) => (
                                                        <tr key={i}>
                                                            <td className="py-4 text-sm text-slate-400 font-mono">{i + 1}</td>
                                                            <td className="py-4 text-sm font-bold text-slate-700">
                                                                {item.productCode}
                                                                <div className="text-xs font-medium text-slate-500 font-normal mt-0.5">{item.description}</div>
                                                            </td>
                                                            <td className="py-4 text-sm text-slate-600 text-right font-medium">{getBillingSqm(item).toFixed(2)}</td>
                                                            <td className="py-4 text-sm text-slate-600 text-right font-medium">€ {typeof item.unitPrice === 'number' ? item.unitPrice.toFixed(2) : String(item.unitPrice || '0')}</td>
                                                            <td className="py-4 text-sm text-slate-400 text-right">{selectedOrder.payment.vatRate || 22}%</td>
                                                            <td className="py-4 text-sm text-slate-900 text-right font-bold">€ {(getBillingSqm(item) * (typeof item.unitPrice === 'number' ? item.unitPrice : 0)).toFixed(2)}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </DataTable>
                                        </div>

                                        {/* Invoice Footer */}
                                        <div className="bg-slate-50 p-10 border-t border-slate-100">
                                            <div className="flex justify-end">
                                                <div className="w-full md:w-1/2 space-y-3">
                                                    <div className="flex justify-between text-slate-500 text-sm">
                                                        <span>Totale Imponibile</span>
                                                        <span className="font-medium">€ {selectedOrder.payment.taxableAmount.toFixed(2)}</span>
                                                    </div>
                                                    <div className="flex justify-between text-slate-500 text-sm">
                                                        <span>Totale Imposta (IVA {selectedOrder.payment.vatRate || 22}%)</span>
                                                        <span className="font-medium">€ {selectedOrder.payment.vatAmount.toFixed(2)}</span>
                                                    </div>
                                                    <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                                                        <span className="font-bold text-slate-900 text-lg">Totale Fattura</span>
                                                        <span className="font-bold text-2xl text-orange-600">€ {selectedOrder.payment.totalAmount.toFixed(2)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div className="flex items-start gap-3">
                                                    <CreditCard className="text-slate-400 mt-1" size={18} />
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-500 uppercase">Dati Pagamento</p>
                                                        <p className="text-sm font-medium text-slate-700 mt-1">Bonifico Bancario</p>
                                                        <p className="text-sm text-slate-500">IBAN: IT00 X 00000 00000 000000000000</p>
                                                        <p className="text-sm text-slate-500">Scadenza: {new Date().toLocaleDateString('it-IT')}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-slate-400">Esigibilità IVA: <span className="font-bold text-slate-600">Immediata</span></p>
                                                    <p className="text-xs text-slate-400 mt-1">Note: Contributo CONAI assolto ove dovuto.</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Info Box */}
                                    <div className="max-w-4xl mx-auto mt-3 flex gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-blue-800 text-xs">
                                        <AlertCircle size={20} className="shrink-0 text-blue-600" />
                                        <p>
                                            <strong>Nota Bene:</strong> Questo documento è un'anteprima dei dati che verranno inseriti nel file XML.
                                            La rappresentazione grafica non ha valore fiscale. Il file XML generato deve essere inviato allo SDI tramite il portale Aruba o intermediario.
                                        </p>
                                    </div>
                                    <div className="h-12"></div>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400 bg-slate-100/50">
                                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-sm mb-6">
                                    <FileText size={48} className="text-slate-200" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-700 mb-2">Seleziona un Ordine</h3>
                                <p className="max-w-xs text-center text-slate-500">
                                    Scegli un ordine dalla lista a sinistra per visualizzare l'anteprima e generare la fattura elettronica.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
