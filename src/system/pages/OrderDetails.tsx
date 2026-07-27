
import React, { useState, useRef, useLayoutEffect, useCallback, useEffect } from 'react';
import { Order, PaymentTransaction, Client, Product, DeliveryInfo } from '@cms/types';
import {
    ArrowLeft, X, User, MapPin, Download, Loader2, Printer,
    FileText, Check, Phone, Truck, StickyNote, CreditCard, MessageCircle,
    Plus, Euro, ArrowRight, Home, Settings, Box, Calendar, Edit2, Package, Trash2, Wand2, PackageCheck, AlertTriangle, Mail
} from 'lucide-react';
import { formatItalianPhoneNumber } from '@cms/utils/phoneUtils';
import { calculateOrderTotals, getOrderFulfillment, formatDisplayDate, isPickupOverdue, getBillingSqm, itemUsesSqmFulfillment, applyLinePricingChanges, recalculateItemLineTotal } from '@cms/utils/orderUtils';
import { DataTable } from '@cms/components/DataTable';
import { OrderLineQuantityFields } from '@cms/components/OrderLineQuantityFields';
import { OrderQuantityInput } from '@cms/components/OrderQuantityInput';
import { OrderReorderHandle } from '@cms/components/OrderReorderHandle';
import { useListReorder } from '@cms/hooks/useListReorder';
import { useMaterialCategories } from '@cms/hooks/useMaterialCategories';
import { categoryUsesSqm, defaultPriceTypeForCategory } from '@cms/utils/materialCategories';
import { getOrderUpdateSnippet } from '@cms/inbox/emailSnippets';
import type { EmailComposePrefill } from '@cms/components/GlobalSearchModal';
import {
    DOC_HEADER_IMG,
    DOC_HEADER_ALT,
    DOC_SIGNATURE_IMG,
    DOC_SIGNATURE_IMG_STYLE,
    DOC_SIGNATURE_BOX_CLASS,
    DOC_SIGNATURE_IMG_CLASS,
} from '@cms/utils/documentAssets';
import {
    A4_HEIGHT_PX,
    A4_PADDING_X_PX,
    A4_PADDING_Y_PX,
    A4_WIDTH_PX,
    computeA4FitScale,
    computeA4ClausesFitScale,
    downloadMultiPagePdfFromElement,
    printMultiPagePdfPreviewFromElement,
} from '@cms/utils/documentPdf';
import { SaleDeclarationClausesPage } from '@cms/components/SaleDeclarationClausesPage';
import { api } from '@cms/services/api';
import {
    buildClientPriceHistoryIndex,
    ClientPriceHistoryIndex,
    ClientPriceSuggestion,
    isSuggestablePriceType,
    lookupFromPriceHistoryIndex,
} from '@cms/utils/clientPriceHistory';
import { ClientPriceHistoryBadge } from '@cms/components/ClientPriceHistoryBadge';
import { OrderDocumentPageBreak } from '@cms/components/OrderDocumentPageBreak';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import {
    clientFormFromSources,
    clientPayloadFromForm,
    orderClientSnapshotFromForm,
    type OrderClientFormData,
} from '@cms/utils/clientSync';
import { WhatsAppComposerModal } from '@cms/components/WhatsAppComposerModal';
import type { WhatsAppTemplateId } from '@cms/utils/whatsappUtils';
import { getOrderDocumentBranding } from '@cms/utils/orderDocumentBranding';

const ORDER_DOC_PRINT_STYLE = `@media print {
  @page { size: A4; margin: 0; }
  body { background-color: white; }
  body * { visibility: hidden; }
  #printable-document-root, #printable-document-root * { visibility: visible; }
  #printable-document-root {
    position: absolute;
    left: 0;
    top: 0;
    margin: 0;
  }
  [data-pdf-page] {
    width: 210mm !important;
    height: 297mm !important;
    padding: 10mm 15mm !important;
    page-break-after: always;
    overflow: hidden;
    box-sizing: border-box;
  }
  [data-pdf-page]:last-child { page-break-after: auto; }
  .print\\:hidden { display: none !important; }
}`;

interface OrderDetailsProps {
    order: Order;
    orders?: Order[];
    clients?: Client[];
    products?: Product[];
    onBack: () => void;
    onUpdateOrder: (order: Order) => void;
    onConfirmOrder?: (orderId: string) => void;
    onCancelOrder?: (orderId: string) => void;
    onEditOrder?: (order: Order) => void;
    onSendEmail?: (compose: EmailComposePrefill) => void;
    onUpdateClient?: (id: string, payload: Partial<Client>) => Promise<Client>;
}

const TabButton = ({ active, onClick, label, badge, badgeColor }: any) => (
    <button
        onClick={onClick}
        className={`flex-1 py-4 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-2 ${active ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
    >
        {label}
        {badge && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${badgeColor}`}>{badge}</span>}
    </button>
);

export const OrderDetails: React.FC<OrderDetailsProps> = ({ order, orders = [], clients = [], products = [], onBack, onUpdateOrder, onConfirmOrder, onCancelOrder, onEditOrder, onSendEmail, onUpdateClient }) => {
    const { organization } = useOrganization();
    const docBrand = getOrderDocumentBranding(organization);
    const { categories: materialCategories } = useMaterialCategories();
    const [activeTab, setActiveTab] = useState('LINES');
    const [clientPriceHistory, setClientPriceHistory] = useState<ClientPriceHistoryIndex>({});
    const [showDocModal, setShowDocModal] = useState(false);
    const [pdfPrintWithoutPrices, setPdfPrintWithoutPrices] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showDateModal, setShowDateModal] = useState(false);
    const [showClientModal, setShowClientModal] = useState(false);
    const [showDeliveryModal, setShowDeliveryModal] = useState(false);
    const [newDate, setNewDate] = useState(order.date);
    const [editingVatRate, setEditingVatRate] = useState<boolean>(false);
    const [modifiedVatRate, setModifiedVatRate] = useState<number>(order.payment?.vatRate || 22);
    const [newPayment, setNewPayment] = useState<{ amount: number, method: string, note: string }>({
        amount: 0, method: 'BANK_TRANSFER', note: ''
    });
    const [clientFormData, setClientFormData] = useState<OrderClientFormData>(() =>
        clientFormFromSources(undefined, order),
    );
    const [isSavingClient, setIsSavingClient] = useState(false);
    const [deliveryFormData, setDeliveryFormData] = useState({
        method: order.delivery?.method || 'PICKUP',
        address: order.delivery?.address || '',
        city: order.delivery?.city || '',
        zip: order.delivery?.zip || '',
        province: order.delivery?.province || '',
        date: order.delivery?.date || '',
        notes: order.delivery?.notes || ''
    });

    const [editingLineIdx, setEditingLineIdx] = useState<number | null>(null);
    const [editedLine, setEditedLine] = useState<any>(null);
    const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
    const [whatsAppDefaultTemplate, setWhatsAppDefaultTemplate] = useState<WhatsAppTemplateId>('custom');
    const [showPickupModal, setShowPickupModal] = useState(false);
    const [pickupItemIdx, setPickupItemIdx] = useState<number | null>(null);
    const [pickupBoxesToday, setPickupBoxesToday] = useState<string>('');
    const [pickupSqmToday, setPickupSqmToday] = useState<string>('');

    // Prendi il cliente attuale dal list di clients
    const currentClient = clients.find(c => c.id === order.clientId);

    // Usa i dati del cliente attuale se disponibile, altrimenti usa i dati storici dell'ordine
    const clientName = currentClient?.name || order.clientName;
    const clientSurname = currentClient?.surname || '';
    const clientAddress = currentClient?.address || order.clientAddress;
    const clientCity = currentClient?.city || order.clientCity;
    const clientZip = currentClient?.zip || order.clientZip;
    const clientProvince = currentClient?.province || order.clientProvince;
    const clientTaxId = currentClient?.type === 'PRIVATE' ? currentClient?.taxId : currentClient?.vatNumber || order.clientTaxId;
    const clientPhone = currentClient?.phone || order.clientPhone;

    const openClientModal = () => {
        setClientFormData(clientFormFromSources(currentClient, order));
        setShowClientModal(true);
    };

    const handleSaveClient = async () => {
        setIsSavingClient(true);
        try {
            if (order.clientId && currentClient && onUpdateClient) {
                await onUpdateClient(order.clientId, clientPayloadFromForm(clientFormData, currentClient));
            }
            onUpdateOrder({
                ...order,
                ...orderClientSnapshotFromForm(clientFormData),
            });
            setShowClientModal(false);
        } catch (e: any) {
            alert(e?.message || 'Errore durante il salvataggio del cliente.');
        } finally {
            setIsSavingClient(false);
        }
    };

    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const paperRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const clausesContentRef = useRef<HTMLDivElement | null>(null);
    const clausesPageRef = useRef<HTMLDivElement | null>(null);
    const previewScrollRef = useRef<HTMLDivElement | null>(null);
    const [docScale, setDocScale] = useState(1);
    const [clausesScale, setClausesScale] = useState(1);
    const MIN_SCALE = 0.6;

    // --- Logic for destination address ---
    const isDelivery = order.delivery?.method === 'DELIVERY';
    const clientFullAddress = `${order.clientAddress || ''}, ${order.clientZip || ''} ${order.clientCity || ''} ${order.clientProvince || ''}`.trim();
    const destAddressInfo: Partial<DeliveryInfo> = order.delivery || {};
    const deliveryFullAddress = `${destAddressInfo.address || ''}, ${destAddressInfo.zip || ''} ${destAddressInfo.city || ''} ${destAddressInfo.province || ''}`.trim();
    const pickupAddress = docBrand.pickupAddress;
    const deliveryAddressCandidate = deliveryFullAddress.length > 5 ? deliveryFullAddress : '';
    const shippingAddress = isDelivery
        ? (deliveryAddressCandidate || pickupAddress)
        : pickupAddress;
    const declarationAddress = isDelivery ? shippingAddress : clientFullAddress;
    const dateStr = order.date;

    // --- Calculations for Payments ---
    const paymentsHistory = order.payment?.history || [];
    // Calculate total paid: if history exists, sum it. If not, use legacy deposit.
    const totalPaid = paymentsHistory.length > 0
        ? paymentsHistory.reduce((acc, t) => acc + t.amount, 0)
        : (order.payment?.deposit || 0);

    const remainingBalance = Math.max(0, (order.payment?.totalAmount || 0) - totalPaid);
    const isFullyPaid = remainingBalance <= 0.05;
    const fulfillment = getOrderFulfillment(order.items);
    const isPickup = order.delivery?.method === 'PICKUP';
    const pickupDeadline = order.delivery?.date;
    const pickupOverdue = isPickup && isPickupOverdue(pickupDeadline);

    const openPickupModal = (itemIdx: number) => {
        setPickupItemIdx(itemIdx);
        setPickupBoxesToday('');
        setPickupSqmToday('');
        setShowPickupModal(true);
    };

    const registerPartialPickup = () => {
        if (pickupItemIdx === null) return;
        const item = order.items[pickupItemIdx];
        const product = products.find(p => p.id === item.productId);
        const m2PerBox = Number(product?.m2PerBox) > 0 ? Number(product?.m2PerBox) : 1;
        const usesSqm = itemUsesSqmFulfillment(item);

        if (usesSqm) {
            const remainingSqm = (item.quantitySqm || 0) - (item.deliveredSqm || 0);
            const pickedSqm = parseFloat(pickupSqmToday.replace(',', '.'));
            if (!pickedSqm || pickedSqm <= 0) {
                alert('Inserisci un numero valido di mq ritirati.');
                return;
            }
            if (pickedSqm > remainingSqm + 0.01) {
                alert(`Massimo ${remainingSqm.toFixed(2)} mq rimanenti per questa riga.`);
                return;
            }
            const pickedBoxes = Math.ceil(pickedSqm / m2PerBox);
            const newItems = order.items.map((line, idx) =>
                idx === pickupItemIdx
                    ? {
                        ...line,
                        deliveredSqm: Number(((line.deliveredSqm || 0) + pickedSqm).toFixed(2)),
                        deliveredBoxes: (line.deliveredBoxes || 0) + pickedBoxes,
                    }
                    : line
            );
            const updatedFulfillment = getOrderFulfillment(newItems);
            const shouldMarkDelivered = updatedFulfillment.isComplete && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
            onUpdateOrder({
                ...order,
                items: newItems,
                status: shouldMarkDelivered ? 'DELIVERED' : order.status,
            });
            setShowPickupModal(false);
            setPickupItemIdx(null);
            if (shouldMarkDelivered) {
                alert('Tutta la merce è stata ritirata — ordine segnato come consegnato.');
            }
            return;
        }

        const remaining = (item.quantityBoxes || 0) - (item.deliveredBoxes || 0);
        const picked = parseInt(pickupBoxesToday, 10);
        if (!picked || picked <= 0) {
            alert('Inserisci un numero valido di colli ritirati.');
            return;
        }
        if (picked > remaining) {
            alert(`Massimo ${remaining} colli rimanenti per questa riga.`);
            return;
        }
        const newItems = order.items.map((line, idx) =>
            idx === pickupItemIdx
                ? { ...line, deliveredBoxes: (line.deliveredBoxes || 0) + picked }
                : line
        );
        const updatedFulfillment = getOrderFulfillment(newItems);
        const shouldMarkDelivered = updatedFulfillment.isComplete && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';
        onUpdateOrder({
            ...order,
            items: newItems,
            status: shouldMarkDelivered ? 'DELIVERED' : order.status,
        });
        setShowPickupModal(false);
        setPickupItemIdx(null);
        if (shouldMarkDelivered) {
            alert('Tutti i colli sono stati ritirati — ordine segnato come consegnato.');
        }
    };

    const openWhatsAppComposer = (template: WhatsAppTemplateId = 'custom') => {
        setWhatsAppDefaultTemplate(template);
        setShowWhatsAppModal(true);
    };

    const handleWhatsAppBeforeOpen = async (templateId: WhatsAppTemplateId) => {
        if (templateId !== 'ddt') return;
        const wasDocModalOpen = showDocModal;
        if (!wasDocModalOpen) setShowDocModal(true);
        await new Promise((resolve) => setTimeout(resolve, 800));
        if (paperRef.current) {
            await handleDownloadPdf();
        }
        if (!wasDocModalOpen) setShowDocModal(false);
    };

    // --- Status & Steps ---
    // Updated flow: Created -> Confirmed -> Paid (Saldato) -> Delivered
    const steps = [
        { label: 'Creato', completed: order.status !== 'DRAFT', active: order.status === 'DRAFT' },
        { label: 'Confermato', completed: order.status === 'CONFIRMED' || order.status === 'DELIVERED', active: order.status === 'CONFIRMED' && !isFullyPaid },
        { label: 'Saldato', completed: isFullyPaid, active: isFullyPaid && order.status !== 'DELIVERED' },
        { label: 'Consegnato', completed: order.status === 'DELIVERED', active: order.status === 'DELIVERED' }
    ];

    const advanceStatus = () => {
        let nextStatus = order.status;
        if (order.status === 'DRAFT' || order.status === 'PENDING') nextStatus = 'CONFIRMED';
        else if (order.status === 'CONFIRMED') nextStatus = 'DELIVERED';

        if (nextStatus !== order.status) {
            if (nextStatus === 'CONFIRMED' && onConfirmOrder) {
                onConfirmOrder(order.id);
            } else {
                onUpdateOrder({ ...order, status: nextStatus });
            }
        }
    };

    const handleCancelOrder = () => {
        if (onCancelOrder) {
            onCancelOrder(order.id);
        } else {
            onUpdateOrder({ ...order, status: 'CANCELLED' });
        }
        setShowCancelConfirm(false);
    };

    const handleAddPayment = () => {
        if (!newPayment.amount || newPayment.amount <= 0) return;

        const transaction: PaymentTransaction = {
            id: Math.random().toString(36).substr(2, 9),
            date: new Date().toLocaleDateString('it-IT'),
            amount: newPayment.amount,
            method: newPayment.method as any,
            note: newPayment.note
        };

        // Handle migration from legacy deposit to history if needed
        let currentHistory = [...paymentsHistory];
        if (currentHistory.length === 0 && (order.payment?.deposit || 0) > 0) {
            currentHistory.push({
                id: 'legacy-dep',
                date: order.date,
                amount: order.payment?.deposit || 0,
                method: order.payment?.method || 'BANK_TRANSFER',
                note: 'Acconto Iniziale (Legacy)'
            });
        }

        const updatedHistory = [...currentHistory, transaction];
        const newTotalPaid = updatedHistory.reduce((acc, t) => acc + t.amount, 0);
        const isPaid = ((order.payment?.totalAmount || 0) - newTotalPaid) <= 0.05;

        const updatedOrder = {
            ...order,
            payment: {
                ...order.payment,
                history: updatedHistory,
                isPaid: isPaid
            }
        };

        onUpdateOrder(updatedOrder);
        setShowPaymentModal(false);
        setNewPayment({ ...newPayment, amount: 0, note: '' });
    };

    const handleUpdateDate = () => {
        if (!newDate) return;

        const updatedOrder = {
            ...order,
            date: newDate
        };

        onUpdateOrder(updatedOrder);
        setShowDateModal(false);
    };

    const handleSaveVatRate = () => {
        if (modifiedVatRate < 0 || modifiedVatRate > 100) {
            alert('L\'aliquota IVA deve essere tra 0 e 100%');
            return;
        }

        const delivery = (order.delivery || {}) as any;
        const totals = calculateOrderTotals(order.items, {
            discountPercent: order.payment?.discountPercent ?? 0,
            discountFixed: typeof order.payment?.discountFixed === 'number' ? order.payment.discountFixed : 0,
            shippingAmount: delivery?.price,
            taxMode: order.payment?.taxMode || 'EXCLUDED',
        });

        const updatedOrder = {
            ...order,
            payment: {
                ...order.payment,
                vatRate: modifiedVatRate,
                taxableAmount: totals.taxableAmount,
                vatAmount: totals.vatAmount,
                totalAmount: totals.finalTotalAmount, // we use finalTotalAmount as the real computed total
            }
        };

        if ((updatedOrder.payment as any).manualTotalInput > 0) {
           (updatedOrder.payment as any).totalAmount = (updatedOrder.payment as any).manualTotalInput;
        }

        onUpdateOrder(updatedOrder);
        setEditingVatRate(false);
    };

    const handleAddLine = () => {
        const newLine = {
            productId: '',
            productCode: '',
            description: '',
            quantityBoxes: 0,
            quantitySqm: 0,
            unitPrice: 0,
            totalPrice: 0,
            priceType: 'MQ',
            hidePrice: false,
            inputMode: 'SQM'
        };
        setEditedLine(newLine);
        setEditingLineIdx(order.items.length); // points to the new index
    };

    const handleSaveLine = () => {
        if (!editedLine) return;
        
        let newItems = [...order.items];
        const savedLine = { ...editedLine, totalPrice: recalculateItemLineTotal(editedLine) };

        if (editingLineIdx === order.items.length) {
            newItems.push(savedLine);
        } else if (editingLineIdx !== null) {
            newItems[editingLineIdx] = savedLine;
        }

        const delivery = (order.delivery || {}) as any;
        const totals = calculateOrderTotals(newItems, {
            discountPercent: order.payment?.discountPercent ?? 0,
            discountFixed: typeof order.payment?.discountFixed === 'number' ? order.payment.discountFixed : 0,
            shippingAmount: delivery?.price,
            taxMode: order.payment?.taxMode || 'EXCLUDED',
        });

        const updatedOrder = {
            ...order,
            items: newItems,
            payment: {
                ...order.payment,
                taxableAmount: totals.taxableAmount,
                vatAmount: totals.vatAmount,
                totalAmount: (order.payment as any)?.manualTotalInput > 0 ? (order.payment as any).manualTotalInput : totals.finalTotalAmount
            }
        };

        onUpdateOrder(updatedOrder);
        setEditingLineIdx(null);
        setEditedLine(null);
    };

    const handleRemoveLine = (idx: number) => {
        if (!window.confirm("Sei sicuro di voler rimuovere questa riga?")) return;
        
        let newItems = [...order.items];
        newItems.splice(idx, 1);
        
        const delivery = (order.delivery || {}) as any;
        const totals = calculateOrderTotals(newItems, {
            discountPercent: order.payment?.discountPercent ?? 0,
            discountFixed: typeof order.payment?.discountFixed === 'number' ? order.payment.discountFixed : 0,
            shippingAmount: delivery?.price,
            taxMode: order.payment?.taxMode || 'EXCLUDED',
        });

        const updatedOrder = {
            ...order,
            items: newItems,
            payment: {
                ...order.payment,
                taxableAmount: totals.taxableAmount,
                vatAmount: totals.vatAmount,
                totalAmount: (order.payment as any)?.manualTotalInput > 0 ? (order.payment as any).manualTotalInput : totals.finalTotalAmount
            }
        };

        onUpdateOrder(updatedOrder);
        if (editingLineIdx === idx) {
            setEditingLineIdx(null);
            setEditedLine(null);
        } else if (editingLineIdx !== null && editingLineIdx > idx) {
            setEditingLineIdx(editingLineIdx - 1);
        }
    };

    const handleReorderLines = (newItems: typeof order.items) => {
        const delivery = (order.delivery || {}) as any;
        const totals = calculateOrderTotals(newItems, {
            discountPercent: order.payment?.discountPercent ?? 0,
            discountFixed: typeof order.payment?.discountFixed === 'number' ? order.payment.discountFixed : 0,
            shippingAmount: delivery?.price,
            taxMode: order.payment?.taxMode || 'EXCLUDED',
        });

        onUpdateOrder({
            ...order,
            items: newItems,
            payment: {
                ...order.payment,
                taxableAmount: totals.taxableAmount,
                vatAmount: totals.vatAmount,
                totalAmount: (order.payment as any)?.manualTotalInput > 0 ? (order.payment as any).manualTotalInput : totals.finalTotalAmount,
            },
        });
    };

    const linesReorder = useListReorder({
        items: order.items,
        onReorder: handleReorderLines,
        disabled: editingLineIdx !== null,
    });

    const getPriceSuggestion = (
        productCode: string,
        productId?: string,
        priceType?: string,
        targetSqm?: number,
        targetBoxes?: number,
    ): ClientPriceSuggestion | null => {
        const pt = priceType || 'MQ';
        if (!order.clientId || !isSuggestablePriceType(pt)) return null;
        return lookupFromPriceHistoryIndex(
            clientPriceHistory,
            productCode,
            pt,
            orders,
            {
                clientId: order.clientId,
                productId,
                targetSqm,
                targetBoxes,
                excludeOrderId: order.id,
            },
        );
    };

    useEffect(() => {
        if (!order.clientId) {
            setClientPriceHistory({});
            return;
        }

        const fallback = buildClientPriceHistoryIndex(orders, order.clientId, order.id);
        setClientPriceHistory(fallback);

        let cancelled = false;
        api.getClientPriceHistory(order.clientId)
            .then((remote) => {
                if (!cancelled) setClientPriceHistory({ ...fallback, ...remote });
            })
            .catch(() => { /* keep fallback */ });

        return () => { cancelled = true; };
    }, [order.clientId, order.id, orders]);

    // --- PDF Logic ---
    const fitToA4 = useCallback(() => {
        const content = contentRef.current;
        if (content) setDocScale(computeA4FitScale(content, MIN_SCALE));
        const clauses = clausesContentRef.current;
        if (clauses) setClausesScale(computeA4ClausesFitScale(clauses));
    }, []);

    const prepareDocumentForCapture = useCallback(async () => {
        fitToA4();
        await new Promise((r) => setTimeout(r, 200));
        await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    }, [fitToA4]);

    useLayoutEffect(() => {
        if (!showDocModal) return;
        setDocScale(1);
        setClausesScale(1);
        const rAF1 = requestAnimationFrame(() => {
            const rAF2 = requestAnimationFrame(() => fitToA4());
            return () => cancelAnimationFrame(rAF2);
        });
        const onResize = () => fitToA4();
        window.addEventListener('resize', onResize);
        return () => {
            cancelAnimationFrame(rAF1);
            window.removeEventListener('resize', onResize);
        };
    }, [showDocModal, order.items.length, fitToA4]);

    const handlePrintDocument = async () => {
        const paper = paperRef.current;
        if (!paper) return;
        const prevDocScale = docScale;
        const prevClausesScale = clausesScale;
        try {
            await prepareDocumentForCapture();
            await printMultiPagePdfPreviewFromElement(paper, {
                documentTitle: `Ordine ${order.orderNumber}`,
            });
        } catch (error) {
            console.error('Print failed', error);
            alert('Errore durante la stampa. Riprova.');
        } finally {
            setDocScale(prevDocScale);
            setClausesScale(prevClausesScale);
        }
    };

    const handleDownloadPdf = async () => {
        const paper = paperRef.current;
        if (!paper) return;
        setIsGeneratingPdf(true);
        const prevDocScale = docScale;
        const prevClausesScale = clausesScale;
        try {
            await prepareDocumentForCapture();
            await downloadMultiPagePdfFromElement(paper, {
                filename: `Ordine_${order.orderNumber.replace('#', '')}.pdf`,
            });
        } catch (error) {
            console.error('PDF Generation failed', error);
            alert('Errore PDF.');
        } finally {
            setDocScale(prevDocScale);
            setClausesScale(prevClausesScale);
            setIsGeneratingPdf(false);
        }
    };

    const scrollToClausesPage = () => {
        clausesPageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <div className="bg-slate-50 min-h-screen pb-12">
            {/* HEADER SECTION (SCREEN ONLY) */}
            <div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20 shadow-sm print:hidden">
                <div className="page-container">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-2 text-slate-500 mb-1 text-sm font-medium">
                                <button onClick={onBack} className="hover:text-blue-600 transition-colors flex items-center gap-1">
                                    <ArrowLeft size={14} /> Lista Ordini
                                </button>
                                <span>/</span>
                                <span>Dettagli</span>
                            </div>
                            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Ordine {order.orderNumber}</h1>
                            <p className="text-slate-500 text-sm mt-1">Creato il <span className="text-slate-700 font-medium">{order.date}</span></p>
                            <div className="flex flex-wrap gap-2 mt-3">
                                {isPickup && pickupDeadline && (
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${pickupOverdue ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                                        <Calendar size={14} />
                                        Da ritirare entro: {formatDisplayDate(pickupDeadline)}
                                        {pickupOverdue && <AlertTriangle size={14} />}
                                    </span>
                                )}
                                {fulfillment.isPartial && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                                        <PackageCheck size={14} />
                                        {fulfillment.deliveredBoxes} colli ritirati — {fulfillment.remainingBoxes} rimanenti
                                    </span>
                                )}
                                {fulfillment.isComplete && order.status !== 'DELIVERED' && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-green-100 text-green-800">
                                        <Check size={14} /> Tutti i colli ritirati
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <button onClick={() => onEditOrder?.(order)} className="bg-blue-600 border border-blue-600 text-white px-4 py-2.5 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center gap-2 text-sm shadow-sm">
                                <Edit2 size={16} /> Modifica
                            </button>
                            <button onClick={() => setShowDocModal(true)} className="bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg font-bold hover:bg-slate-50 transition-all flex items-center gap-2 text-sm shadow-sm">
                                <FileText size={16} /> Documenti PDF
                            </button>
                            <button onClick={() => setShowDateModal(true)} className="bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg font-bold hover:bg-slate-50 transition-all flex items-center gap-2 text-sm shadow-sm">
                                <Calendar size={16} /> Modifica Data
                            </button>
                            <button
                                onClick={() => openWhatsAppComposer('custom')}
                                className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-2.5 rounded-lg font-bold hover:bg-emerald-100 transition-all flex items-center gap-2 text-sm shadow-sm"
                            >
                                <MessageCircle size={16} /> WhatsApp
                            </button>

                            {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' ? (
                                <button onClick={advanceStatus} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-md transition-all flex items-center gap-2 text-sm">
                                    <Check size={18} />
                                    {order.status === 'DRAFT' ? 'Segna come Confermato' : order.status === 'PENDING' ? 'Segna come Confermato' : 'Segna come Consegnato'}
                                </button>
                            ) : order.status === 'CANCELLED' ? (
                                <button disabled className="bg-red-50 text-red-400 px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 text-sm border border-red-200">
                                    <X size={18} /> Ordine Annullato
                                </button>
                            ) : (
                                <button disabled className="bg-slate-100 text-slate-400 px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 text-sm border border-slate-200">
                                    <Check size={18} /> Ordine Completato
                                </button>
                            )}
                            {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && order.status !== 'CLOSED' && (
                                <button onClick={() => setShowCancelConfirm(true)} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-md transition-all flex items-center gap-2 text-sm">
                                    <X size={18} /> Annulla Ordine
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="page-container py-4 space-y-3">

                {/* STEPPER CARD */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                    <div className="flex items-center justify-between relative px-10">
                        <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 -z-0"></div>

                        {steps.map((step, idx) => (
                            <div key={idx} className="relative z-10 flex flex-col items-center gap-3 bg-white px-4">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-4 ${step.completed ? 'bg-green-500 border-green-100 text-white' : step.active ? 'bg-blue-600 border-blue-100 text-white' : 'bg-slate-50 border-slate-100 text-slate-300'}`}>
                                    {step.completed ? <Check size={24} strokeWidth={3} /> : <div className="w-3 h-3 bg-current rounded-full" />}
                                </div>
                                <span className={`text-[11px] font-bold tracking-widest uppercase ${step.active || step.completed ? 'text-slate-800' : 'text-slate-300'}`}>
                                    {step.label}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* INFO GRID */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* CLIENT CARD */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-6">
                            <h3 className="font-bold text-lg text-slate-800">Cliente</h3>
                            <button
                                onClick={openClientModal}
                                className="text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                            >
                                <Edit2 size={14} /> Modifica
                            </button>
                        </div>

                        <div className="flex items-start gap-6">
                            <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-2xl font-bold flex-shrink-0 border border-blue-100">
                                {(clientName || 'C').charAt(0)}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 w-full">
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">RAGIONE SOCIALE</p>
                                    <p className="font-bold text-slate-800 text-lg leading-tight">{clientName} {clientSurname}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">CONTATTI</p>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="text-slate-600 text-sm font-medium flex items-center gap-2"><Phone size={14} /> {clientPhone || 'Non disponibile'}</p>
                                        {clientPhone && (
                                            <button
                                                type="button"
                                                onClick={() => openWhatsAppComposer('custom')}
                                                className="text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                                            >
                                                <MessageCircle size={12} /> Scrivi
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">INDIRIZZO SPEDIZIONE</p>
                                    <p className="text-slate-800 font-medium text-sm">
                                        {order.delivery?.address || clientAddress}<br />
                                        {order.delivery?.zip || clientZip} {order.delivery?.city || clientCity} ({order.delivery?.province || clientProvince})
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">CODICE FISCALE / P.IVA</p>
                                    <p className="font-mono text-slate-800 font-medium">{clientTaxId || '-'}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SUMMARY CARD */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                        <h3 className="font-bold text-lg text-slate-800 mb-6">Riepilogo</h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-slate-500 text-sm">
                                <span className="font-medium">Imponibile</span>
                                <span>€ {(order.payment?.taxableAmount || 0).toFixed(2)}</span>
                            </div>

                            {(() => {
                                const delivery = (order.delivery || {}) as any;
                                const totals = calculateOrderTotals(order.items, {
                                    discountPercent: order.payment?.discountPercent ?? 0,
                                    discountFixed: typeof order.payment?.discountFixed === 'number' ? order.payment.discountFixed : 0,
                                    shippingAmount: delivery?.price,
                                    taxMode: order.payment?.taxMode || 'EXCLUDED',
                                });

                                const isManualTotal = (order.payment as any)?.manualTotalInput > 0;
                                const previewTotal = isManualTotal ? (order.payment as any).manualTotalInput : totals.finalTotalAmount;
                                const previewVat = totals.vatAmount;

                                return (
                                    <>
                                        {editingVatRate ? (
                                            <div className="flex gap-2 items-center">
                                                <span className="font-medium text-slate-500 text-sm">IVA</span>
                                                <input
                                                    type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                                                    min="0"
                                                    max="100"
                                                    step="0.1"
                                                    value={modifiedVatRate}
                                                    onChange={(e) => setModifiedVatRate(parseFloat(e.target.value) || 0)}
                                                    className="flex-1 px-3 py-2 border border-blue-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <span className="text-slate-500 text-sm font-medium">%</span>
                                                <button
                                                    onClick={handleSaveVatRate}
                                                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all"
                                                >
                                                    Salva
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setEditingVatRate(false);
                                                        setModifiedVatRate(order.payment?.vatRate || 22);
                                                    }}
                                                    className="bg-slate-300 hover:bg-slate-400 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold transition-all"
                                                >
                                                    Annulla
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex justify-between items-center text-slate-500 text-sm group cursor-pointer" onClick={() => setEditingVatRate(true)}>
                                                <span className="font-medium">IVA ({modifiedVatRate}%)</span>
                                                <span className="flex items-center gap-1">€ {previewVat.toFixed(2)} <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity text-blue-500">📝</span></span>
                                            </div>
                                        )}
            
                                        <div className="border-t border-slate-100 my-4"></div>
            
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-lg text-slate-800">Totale</span>
                                            <span className="font-bold text-2xl text-blue-600">
                                                € {previewTotal.toFixed(2)}
                                                {isManualTotal && <span className="text-xs ml-2 text-slate-400 font-normal">(Forzato)</span>}
                                            </span>
                                        </div>
            
                                        <div className="flex justify-between items-center text-green-600 text-sm font-medium pt-2">
                                            <span>Pagato / Acconti</span>
                                            <span>- € {totalPaid.toFixed(2)}</span>
                                        </div>
            
                                        <div className={`rounded-lg p-4 mt-4 flex justify-between items-center ${(previewTotal - totalPaid) <= 0.05 ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                                            <span className="font-bold text-sm uppercase">Da Saldare</span>
                                            <span className="font-bold text-lg">
                                                € {Math.max(0, previewTotal - totalPaid).toFixed(2)}
                                            </span>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>

                {/* TABS & CONTENT */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden min-h-[400px]">

                    {/* TABS HEADER */}
                    <div className="flex border-b border-slate-200 bg-slate-50/50">
                        <TabButton active={activeTab === 'LINES'} onClick={() => setActiveTab('LINES')} label="Righe" />
                        <TabButton active={activeTab === 'LOGISTICS'} onClick={() => setActiveTab('LOGISTICS')} label="Logistica" />
                        <TabButton active={activeTab === 'PAYMENTS'} onClick={() => setActiveTab('PAYMENTS')} label="Pagamenti" badge={remainingBalance > 0.05 ? "!" : undefined} badgeColor="bg-red-100 text-red-600" />
                        <TabButton active={activeTab === 'DOCS'} onClick={() => setActiveTab('DOCS')} label="Documenti" />
                    </div>

                    {/* TAB CONTENT */}
                    <div className="p-0">

                        {/* LINES TAB */}
                        {/* PRODUCT DATALIST */}
                    <datalist id="inventory-products">
                        {products?.filter(Boolean).map((p, idx) => (
                            <option key={`p-${p?.id || idx}`} value={p?.code}>{p?.description} ({p?.category})</option>
                        ))}
                    </datalist>

                    {activeTab === 'LINES' && (
                            <DataTable flat stickyHeader>
                                    <thead className="bg-slate-50/50 border-b border-slate-200">
                                        <tr>
                                            <th className="px-2 py-2 w-10" aria-label="Riordina" />
                                            <th className="px-4 py-2 text-[10px] font-bold text-blue-500 uppercase tracking-wider w-16">#</th>
                                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Codice / Descrizione</th>
                                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Q.tà (mq)</th>
                                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Prezzo Unit.</th>
                                            <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">IVA</th>
                                            <th className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Totale</th>
                                            <th className="px-4 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Azioni</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {order.items.map((item, idx) => {
                                            const isEditing = editingLineIdx === idx;
                                            const lineItem = isEditing ? editedLine : item;
                                            
                                            const priceSuggestion = getPriceSuggestion(
                                                lineItem?.productCode || '',
                                                lineItem?.productId,
                                                lineItem?.priceType,
                                                lineItem?.quantitySqm || 0,
                                                lineItem?.quantityBoxes,
                                            );
                                            const lineProduct = products?.find((p) => p.id === lineItem?.productId);
                                            const lineUsesSqm = lineProduct
                                                ? categoryUsesSqm(lineProduct.category, materialCategories)
                                                : true;

                                            return (
                                            <tr
                                                key={idx}
                                                className={`${isEditing ? 'bg-blue-50/30' : 'hover:bg-slate-50/50'} transition-colors ${linesReorder.isDragOver(idx) ? 'bg-blue-50 ring-2 ring-inset ring-blue-300' : ''}`}
                                                {...(!isEditing ? linesReorder.getDropTargetProps(idx) : {})}
                                            >
                                                <td className="px-2 py-2 text-center">
                                                    {!isEditing && <OrderReorderHandle {...linesReorder.getDragHandleProps(idx)} />}
                                                </td>
                                                <td className="px-4 py-2 text-blue-500 font-bold text-sm">{idx + 1}</td>
                                                
                                                <td className="px-6 py-5">
                                                    {isEditing ? (
                                                        <div className="flex flex-col gap-2">
                                                            <div className="relative group">
                                                                <input
                                                                    type="text"
                                                                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm font-bold uppercase relative z-10"
                                                                    placeholder="Cerca prodotto..."
                                                                    value={lineItem.productCode || ''}
                                                                    onChange={e => {
                                                                        setEditedLine({...lineItem, productCode: e.target.value.toUpperCase()});
                                                                    }}
                                                                />
                                                                {lineItem.productCode && lineItem.productCode.length > 1 && !lineItem.productId && (
                                                                    <div className="absolute top-8 left-0 right-0 bg-white border border-slate-200 shadow-xl rounded-lg z-50 max-h-60 overflow-y-auto">
                                                                        {(() => {
                                                                            const term = lineItem.productCode.toLowerCase();
                                                                            const results = products?.filter(p => p?.code?.toLowerCase().includes(term) || p?.description?.toLowerCase().includes(term));
                                                                            if (!results || results.length === 0) {
                                                                                return (
                                                                                    <div className="p-3 text-sm text-slate-500 flex flex-col gap-2">
                                                                                        Nessun prodotto.
                                                                                        <button onClick={() => setEditedLine({ ...lineItem, productId: '' })} className="bg-slate-100 px-3 py-1.5 rounded text-xs font-bold text-slate-700 hover:bg-slate-200">
                                                                                            Crea riga non collegata al magazzino
                                                                                        </button>
                                                                                    </div>
                                                                                );
                                                                            }
                                                                            return results.map(p => (
                                                                                <div key={p.id} className="p-2 border-b border-slate-50 hover:bg-blue-50 cursor-pointer flex justify-between items-center" onClick={() => {
                                                                                    setEditedLine(applyLinePricingChanges(lineItem, {
                                                                                        productId: p.id,
                                                                                        productCode: p.code,
                                                                                        description: p.description,
                                                                                        unitPrice: p.priceGross,
                                                                                        priceType: defaultPriceTypeForCategory(p.category, materialCategories),
                                                                                        quantityBoxes: lineItem.quantityBoxes || 1,
                                                                                        quantitySqm: lineItem.quantitySqm || (p.m2PerBox > 0 ? p.m2PerBox : 1)
                                                                                    }));
                                                                                }}>
                                                                                    <div>
                                                                                        <div className="font-bold text-sm text-slate-800">{p.code}</div>
                                                                                        <div className="text-xs text-slate-500 truncate max-w-[200px]">{p.description}</div>
                                                                                    </div>
                                                                                    <div className="text-xs font-bold text-blue-600">{p.boxesInStock} colli</div>
                                                                                </div>
                                                                            ));
                                                                        })()}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <input
                                                                type="text"
                                                                className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                                                                placeholder="Descrizione"
                                                                value={lineItem.description || ''}
                                                                onChange={e => setEditedLine({...lineItem, description: e.target.value})}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="font-bold text-slate-800 text-sm mb-0.5">{item.productCode || '-'}</div>
                                                            <div className="text-slate-500 text-sm font-medium">{item.description || '-'}</div>
                                                        </>
                                                    )}
                                                </td>
                                                
                                                <td className="px-6 py-5 text-right font-medium text-slate-700">
                                                    {isEditing ? (
                                                        <OrderLineQuantityFields
                                                            line={lineItem}
                                                            product={lineProduct}
                                                            usesSqm={lineUsesSqm}
                                                            onChange={(next) => setEditedLine(next)}
                                                        />
                                                    ) : (
                                                        <div>
                                                            <div>{typeof item.quantitySqm === 'number' ? item.quantitySqm.toFixed(2) : String(item.quantitySqm || '0')} mq</div>
                                                            <div className="text-xs text-slate-500 mt-0.5">{item.quantityBoxes} colli</div>
                                                        </div>
                                                    )}
                                                </td>
                                                
                                                <td className="px-6 py-5 text-right">
                                                    {isEditing ? (
                                                        <div className="flex flex-col gap-2">
                                                            <select
                                                                className="w-full border border-slate-300 rounded px-2 py-1 text-xs"
                                                                value={lineItem.priceType || 'MQ'}
                                                                onChange={e => setEditedLine(applyLinePricingChanges(lineItem, { priceType: e.target.value }))}
                                                            >
                                                                <option value="MQ">€/mq</option>
                                                                <option value="PZ">€/pz</option>
                                                                <option value="COLLO">€/collo</option>
                                                                <option value="MANUAL">Totale Fisso</option>
                                                                <option value="OMAGGIO">Omaggio</option>
                                                                <option value="TBD">Da Definire</option>
                                                            </select>
                                                            
                                                            {['MQ', 'PZ', 'COLLO', 'MANUAL'].includes(lineItem.priceType) && (
                                                                <OrderQuantityInput
                                                                    value={lineItem.unitPrice || 0}
                                                                    onChange={(v) => setEditedLine(applyLinePricingChanges(lineItem, { unitPrice: v }))}
                                                                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm text-right font-bold"
                                                                    fractionDigits={2}
                                                                    placeholder="Prezzo €"
                                                                />
                                                            )}
                                                            
                                                            {priceSuggestion && isSuggestablePriceType(lineItem.priceType) && (
                                                                <ClientPriceHistoryBadge
                                                                    hint={priceSuggestion}
                                                                    currentUnitPrice={lineItem.unitPrice || 0}
                                                                    priceType={lineItem.priceType}
                                                                    onApply={() => setEditedLine(applyLinePricingChanges(lineItem, { unitPrice: priceSuggestion.unitPrice }))}
                                                                />
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <div className="font-medium text-slate-700">
                                                                {item.hidePrice ? <span className="text-slate-400 italic font-normal text-xs">Nascosto (cliente)</span> : (
                                                                    item.priceType === 'OMAGGIO' ? <span className="text-green-600 font-bold text-xs uppercase">Omaggio</span> : 
                                                                    item.priceType === 'TBD' ? <span className="text-amber-600 font-bold text-xs uppercase">Da Definire</span> : 
                                                                    item.priceType === 'MANUAL' ? '-' :
                                                                    `€ ${typeof item.unitPrice === 'number' ? item.unitPrice.toFixed(2) : String(item.unitPrice || '0')} /${item.priceType === 'PZ' ? 'pz' : item.priceType === 'COLLO' ? 'collo' : 'mq'}`
                                                                )}
                                                            </div>
                                                            {priceSuggestion && Math.abs(priceSuggestion.unitPrice - (item.unitPrice || 0)) > 0.01 && (
                                                                <div className="text-[10px] text-amber-600 font-bold mt-1 bg-amber-50 px-2 py-1 rounded">
                                                                    Storico: € {priceSuggestion.unitPrice.toFixed(2)}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </td>
                                                
                                                <td className="px-6 py-5 text-center text-blue-500 font-bold text-xs">
                                                    22%
                                                </td>
                                                
                                                <td className="px-4 py-2 text-right font-bold text-slate-900">
                                                    {isEditing ? (
                                                        <div className="flex flex-col gap-2 items-end mt-1">
                                                            <input
                                                                type="number"
                                                                className="w-24 border border-slate-300 rounded px-2 py-1 text-sm text-right"
                                                                value={lineItem.totalPrice || ''}
                                                                onChange={e => setEditedLine(applyLinePricingChanges(lineItem, { totalPrice: parseFloat(e.target.value) || 0, priceType: 'MANUAL' }))}
                                                                placeholder="Totale €"
                                                                title="Forza totale (MANUAL)"
                                                            />
                                                            <label className="flex items-center gap-1 cursor-pointer">
                                                                <input type="checkbox" className="rounded" checked={lineItem.hidePrice || false} onChange={e => setEditedLine({...lineItem, hidePrice: e.target.checked})} />
                                                                <span className="text-[10px] uppercase font-bold text-slate-400">Nascondi</span>
                                                            </label>
                                                        </div>
                                                    ) : (
                                                        item.hidePrice ? '-' : `€ ${typeof item.totalPrice === 'number' ? item.totalPrice.toFixed(2) : '0.00'}`
                                                    )}
                                                </td>
                                                
                                                <td className="px-4 py-5 text-center">
                                                    <div className="flex gap-2 justify-center">
                                                        {isEditing ? (
                                                            <>
                                                                <button
                                                                    onClick={() => { setEditingLineIdx(null); setEditedLine(null); }}
                                                                    className="px-2 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold text-xs hover:bg-slate-200 flex items-center gap-1"
                                                                >
                                                                    <X size={14} /> Annulla
                                                                </button>
                                                                <button
                                                                    onClick={handleSaveLine}
                                                                    className="px-2 py-1.5 bg-green-100 text-green-600 rounded-lg font-bold text-xs hover:bg-green-200 flex items-center gap-1"
                                                                >
                                                                    <Check size={14} /> Salva Riga
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    onClick={() => { setEditingLineIdx(idx); setEditedLine(applyLinePricingChanges(item, {})); }}
                                                                    className="px-3 py-1.5 bg-blue-100 text-blue-600 rounded-lg font-bold text-xs hover:bg-blue-200 transition-colors"
                                                                    title="Modifica Riga"
                                                                >
                                                                    <Edit2 size={14} />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleRemoveLine(idx)}
                                                                    className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg font-bold text-xs hover:bg-red-200 transition-colors"
                                                                    title="Rimuovi Riga"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )})}

                                        {editingLineIdx === order.items.length && editedLine && (
                                            <tr className="bg-blue-50/30 transition-colors">
                                                <td />
                                                <td className="px-4 py-2 text-blue-500 font-bold text-sm">{order.items.length + 1}</td>
                                                <td className="px-6 py-5">
                                                    <div className="flex flex-col gap-2 relative group">
                                                        <input 
                                                            type="text" 
                                                            className="w-full border border-slate-300 rounded px-2 py-1 text-sm font-bold uppercase z-10 relative" 
                                                            placeholder="Cerca prodotto..." 
                                                            value={editedLine.productCode || ''} 
                                                            onChange={e => {
                                                                setEditedLine({ ...editedLine, productCode: e.target.value.toUpperCase() });
                                                            }} 
                                                        />
                                                        {editedLine.productCode && editedLine.productCode.length > 1 && !editedLine.productId && (
                                                            <div className="absolute top-8 left-0 right-0 bg-white border border-slate-200 shadow-xl rounded-lg z-50 max-h-60 overflow-y-auto">
                                                                {(() => {
                                                                    const term = editedLine.productCode.toLowerCase();
                                                                    const results = products?.filter(p => p.code.toLowerCase().includes(term) || p.description.toLowerCase().includes(term));
                                                                    if (!results || results.length === 0) {
                                                                        return (
                                                                            <div className="p-3 text-sm text-slate-500 flex flex-col gap-2">
                                                                                Nessun prodotto in magazzino.
                                                                                <button onClick={() => setEditedLine({ ...editedLine, productId: '' })} className="bg-slate-100 px-3 py-1.5 rounded text-xs font-bold text-slate-700 hover:bg-slate-200">
                                                                                    Crea riga non collegata al magazzino
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    }
                                                                    return results.map(p => (
                                                                        <div key={p.id} className="p-2 border-b border-slate-50 hover:bg-blue-50 cursor-pointer flex justify-between items-center" onClick={() => {
                                                                            setEditedLine(applyLinePricingChanges(editedLine, {
                                                                                productId: p.id,
                                                                                productCode: p.code,
                                                                                description: p.description,
                                                                                unitPrice: p.priceGross,
                                                                                priceType: defaultPriceTypeForCategory(p.category, materialCategories),
                                                                                quantityBoxes: 1,
                                                                                quantitySqm: p.m2PerBox > 0 ? p.m2PerBox : 1
                                                                            }));
                                                                        }}>
                                                                            <div>
                                                                                <div className="font-bold text-sm text-slate-800">{p.code}</div>
                                                                                <div className="text-xs text-slate-500 truncate max-w-[200px]">{p.description}</div>
                                                                            </div>
                                                                            <div className="text-xs font-bold text-blue-600">{p.boxesInStock} colli</div>
                                                                        </div>
                                                                    ));
                                                                })()}
                                                            </div>
                                                        )}
                                                        <input type="text" className="w-full border border-slate-300 rounded px-2 py-1 text-sm" placeholder="Descrizione" value={editedLine.description || ''} onChange={e => setEditedLine({...editedLine, description: e.target.value})} />
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-right font-medium text-slate-700">
                                                    <OrderLineQuantityFields
                                                        line={editedLine}
                                                        product={products?.find((p) => p.id === editedLine.productId)}
                                                        usesSqm={
                                                            editedLine.productId
                                                                ? categoryUsesSqm(
                                                                    products?.find((p) => p.id === editedLine.productId)?.category || '',
                                                                    materialCategories,
                                                                )
                                                                : true
                                                        }
                                                        onChange={(next) => setEditedLine(next)}
                                                    />
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <div className="flex flex-col gap-2">
                                                        <select className="w-full border border-slate-300 rounded px-2 py-1 text-xs" value={editedLine.priceType || 'MQ'} onChange={e => setEditedLine(applyLinePricingChanges(editedLine, { priceType: e.target.value }))}>
                                                            <option value="MQ">€/mq</option>
                                                            <option value="PZ">€/pz</option>
                                                            <option value="COLLO">€/collo</option>
                                                            <option value="MANUAL">Tot. Fisso</option>
                                                            <option value="OMAGGIO">Omaggio</option>
                                                            <option value="TBD">Da Definire</option>
                                                        </select>
                                                        {['MQ', 'PZ', 'COLLO', 'MANUAL'].includes(editedLine.priceType) && (
                                                            <OrderQuantityInput
                                                                value={editedLine.unitPrice || 0}
                                                                onChange={(v) => setEditedLine(applyLinePricingChanges(editedLine, { unitPrice: v }))}
                                                                className="w-full border border-slate-300 rounded px-2 py-1 text-sm text-right font-bold"
                                                                fractionDigits={2}
                                                                placeholder="Prezzo €"
                                                            />
                                                        )}
                                                        {(() => {
                                                            const sp = getPriceSuggestion(
                                                                editedLine.productCode,
                                                                editedLine.productId,
                                                                editedLine.priceType,
                                                                editedLine.quantitySqm,
                                                                editedLine.quantityBoxes,
                                                            );
                                                            if (sp && isSuggestablePriceType(editedLine.priceType)) {
                                                                return (
                                                                    <ClientPriceHistoryBadge
                                                                        hint={sp}
                                                                        currentUnitPrice={editedLine.unitPrice || 0}
                                                                        priceType={editedLine.priceType}
                                                                        onApply={() => setEditedLine(applyLinePricingChanges(editedLine, { unitPrice: sp.unitPrice }))}
                                                                    />
                                                                );
                                                            }
                                                            return null;
                                                        })()}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-center text-blue-500 font-bold text-xs">22%</td>
                                                <td className="px-4 py-2 text-right font-bold text-slate-900">
                                                    <div className="flex flex-col gap-2 items-end mt-1">
                                                        <input
                                                            type="number"
                                                            className="w-24 border border-slate-300 rounded px-2 py-1 text-sm text-right"
                                                            value={editedLine.totalPrice || ''}
                                                            onChange={e => setEditedLine(applyLinePricingChanges(editedLine, { totalPrice: parseFloat(e.target.value) || 0, priceType: 'MANUAL' }))}
                                                            placeholder="Totale €"
                                                            title="Forza totale (MANUAL)"
                                                        />
                                                        <label className="flex items-center gap-1 cursor-pointer">
                                                            <input type="checkbox" className="rounded" checked={editedLine.hidePrice || false} onChange={e => setEditedLine({...editedLine, hidePrice: e.target.checked})} />
                                                            <span className="text-[10px] uppercase font-bold text-slate-400">Nascondi</span>
                                                        </label>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-5 text-center">
                                                    <div className="flex gap-2 justify-center">
                                                        <button onClick={() => { setEditingLineIdx(null); setEditedLine(null); }} className="px-2 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold text-xs hover:bg-slate-200 flex items-center gap-1"><X size={14} /> Annulla</button>
                                                        <button onClick={handleSaveLine} className="px-2 py-1.5 bg-green-100 text-green-600 rounded-lg font-bold text-xs hover:bg-green-200 flex items-center gap-1"><Check size={14} /> Salva Riga</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}

                                        {/* FOOTER & ADD ROW */}
                                        <tr className="bg-slate-50/50">
                                            <td colSpan={4} className="px-6 py-4">
                                                {editingLineIdx !== order.items.length && (
                                                    <button onClick={handleAddLine} className="bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-bold hover:bg-slate-50 transition-all flex items-center gap-2 text-sm shadow-sm inline-flex">
                                                        <Plus size={16} /> Aggiungi riga rapida
                                                    </button>
                                                )}
                                            </td>
                                            <td colSpan={4} className="px-6 py-4">
                                                <div className="flex justify-end items-center">
                                                    <div className="text-right">
                                                        <div className="font-bold text-blue-600 text-sm mb-1">
                                                            Totale Righe
                                                        </div>
                                                        <div className="font-bold text-slate-900 text-lg">
                                                            € {(() => {
                                                                let previewItems = [...order.items];
                                                                if (editingLineIdx !== null && editedLine) {
                                                                    if (editingLineIdx === order.items.length) previewItems = [...previewItems, editedLine];
                                                                    else previewItems[editingLineIdx] = editedLine;
                                                                }
                                                                return calculateOrderTotals(previewItems).rawItemsTotal.toFixed(2);
                                                            })()}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                            </DataTable>
                        )}

                        {/* LOGISTICS TAB */}
                        {activeTab === 'LOGISTICS' && (
                            <div className="p-4 space-y-4">
                                {/* Ritiro parziale */}
                                {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
                                    <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5">
                                        <div className="flex justify-between items-start gap-4 mb-4">
                                            <div>
                                                <h4 className="font-bold text-indigo-900 flex items-center gap-2 text-lg">
                                                    <PackageCheck size={20} /> Ritiro Materiali
                                                </h4>
                                                <p className="text-sm text-indigo-700 mt-1">
                                                    Registra i colli che il cliente ritira oggi — il sistema tiene traccia di quanti ne restano.
                                                </p>
                                            </div>
                                            {fulfillment.hasStarted && (
                                                <div className="text-right shrink-0">
                                                    <div className="text-2xl font-black text-indigo-900">{fulfillment.deliveredBoxes}</div>
                                                    <div className="text-[10px] font-bold text-indigo-500 uppercase">ritirati su {fulfillment.totalBoxes}</div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            {order.items.map((item, idx) => {
                                                const delivered = item.deliveredBoxes || 0;
                                                const total = item.quantityBoxes || 0;
                                                const remaining = Math.max(0, total - delivered);
                                                return (
                                                    <div key={idx} className="bg-white rounded-xl border border-indigo-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div>
                                                            <div className="font-bold text-slate-800">{item.productCode}</div>
                                                            <div className="text-sm text-slate-500">{item.description}</div>
                                                            {delivered > 0 ? (
                                                                <div className="text-sm font-bold text-indigo-700 mt-1">
                                                                    Ha preso <span className="text-indigo-900">{delivered} colli</span> — <span className="text-amber-700">{remaining} rimanenti</span>
                                                                </div>
                                                            ) : (
                                                                <div className="text-sm text-slate-500 mt-1">{total} colli da ritirare</div>
                                                            )}
                                                        </div>
                                                        {remaining > 0 && (
                                                            <button
                                                                onClick={() => openPickupModal(idx)}
                                                                className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2"
                                                            >
                                                                <Plus size={16} /> Registra ritiro
                                                            </button>
                                                        )}
                                                        {remaining === 0 && total > 0 && (
                                                            <span className="shrink-0 text-green-600 font-bold text-sm flex items-center gap-1">
                                                                <Check size={16} /> Completo
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {fulfillment.hasStarted && order.status === 'DELIVERED' && (
                                    <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-green-800 text-sm font-medium">
                                        Ritiro completato — tutti i {fulfillment.totalBoxes} colli sono stati consegnati al cliente.
                                    </div>
                                )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <>
                                    <div>
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="font-bold text-slate-800 flex items-center gap-2"><Truck size={18} /> Dettagli Consegna</h4>
                                            <button
                                                onClick={() => {
                                                    setDeliveryFormData({
                                                        method: order.delivery.method,
                                                        address: order.delivery.address || '',
                                                        city: order.delivery.city || '',
                                                        zip: order.delivery.zip || '',
                                                        province: order.delivery.province || '',
                                                        date: order.delivery.date || '',
                                                        notes: order.delivery.notes || ''
                                                    });
                                                    setShowDeliveryModal(true);
                                                }}
                                                className="text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-bold"
                                            >
                                                <Edit2 size={14} /> Modifica
                                            </button>
                                        </div>
                                        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-4">
                                            <div className="flex justify-between border-b border-slate-200 pb-2">
                                                <span className="text-slate-500 text-sm">Metodo</span>
                                                <span className="font-bold text-slate-800">{order.delivery.method === 'PICKUP' ? 'Ritiro in Sede' : 'Spedizione'}</span>
                                            </div>
                                            <div className="flex justify-between border-b border-slate-200 pb-2">
                                                <span className="text-slate-500 text-sm">{isPickup ? 'Da ritirare entro' : 'Data Richiesta'}</span>
                                                <span className={`font-bold ${pickupOverdue ? 'text-red-600' : 'text-slate-800'}`}>
                                                    {pickupDeadline ? formatDisplayDate(pickupDeadline) : '-'}
                                                </span>
                                            </div>
                                            <div className="pt-2">
                                                <span className="text-slate-500 text-sm block mb-1">Indirizzo</span>
                                                <span className="font-bold text-slate-800 block">
                                                    {order.delivery.address}<br />
                                                    {order.delivery.zip} {order.delivery.city} ({order.delivery.province})
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><StickyNote size={18} /> Note Corriere</h4>
                                        <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-100 text-yellow-800 italic">
                                            "{order.delivery.notes || 'Nessuna nota specifica per la consegna.'}"
                                        </div>
                                    </div>
                                </>
                            </div>
                            </div>
                        )}

                        {/* PAYMENTS TAB */}
                        {activeTab === 'PAYMENTS' && (
                            <div className="p-4">
                                <div className="flex justify-between items-center mb-6">
                                    <h4 className="font-bold text-slate-800 flex items-center gap-2"><CreditCard size={18} /> Storico Pagamenti</h4>
                                    {!isFullyPaid && (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => openWhatsAppComposer('payment')}
                                                className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 text-emerald-700 px-4 py-2 rounded-lg font-bold flex items-center gap-2 text-sm"
                                            >
                                                <MessageCircle size={16} /> Sollecito
                                            </button>
                                            <button
                                                onClick={() => setShowPaymentModal(true)}
                                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold shadow-md flex items-center gap-2 text-sm"
                                            >
                                                <Plus size={16} /> Registra Pagamento
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="mb-6">
                                    <DataTable flat>
                                        <thead className="bg-slate-50 text-xs text-slate-500 font-bold uppercase">
                                            <tr>
                                                <th className="px-6 py-3">Data</th>
                                                <th className="px-6 py-3">Metodo</th>
                                                <th className="px-6 py-3">Note</th>
                                                <th className="px-6 py-3 text-right">Importo</th>
                                                <th className="px-6 py-3 text-center">Stato</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 text-sm">
                                            {paymentsHistory.length === 0 && order.payment.deposit > 0 && (
                                                <tr>
                                                    <td className="px-6 py-4">{order.date}</td>
                                                    <td className="px-6 py-4 font-medium">{order.payment.method}</td>
                                                    <td className="px-6 py-4 text-slate-500">Acconto Iniziale (Legacy)</td>
                                                    <td className="px-6 py-4 text-right font-bold text-slate-800">€ {order.payment.deposit.toFixed(2)}</td>
                                                    <td className="px-6 py-4 text-center">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">OK</span>
                                                    </td>
                                                </tr>
                                            )}

                                            {paymentsHistory.map((pay, idx) => (
                                                <tr key={pay.id || idx}>
                                                    <td className="px-6 py-4">{pay.date}</td>
                                                    <td className="px-6 py-4 font-medium">{pay.method}</td>
                                                    <td className="px-6 py-4 text-slate-500">{pay.note || '-'}</td>
                                                    <td className="px-6 py-4 text-right font-bold text-slate-800">€ {pay.amount.toFixed(2)}</td>
                                                    <td className="px-6 py-4 text-center">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">OK</span>
                                                    </td>
                                                </tr>
                                            ))}

                                            {!isFullyPaid && (
                                                <tr className="bg-red-50/50">
                                                    <td className="px-6 py-4 text-slate-400 font-medium">DA SALDARE</td>
                                                    <td className="px-6 py-4 text-slate-400">-</td>
                                                    <td className="px-6 py-4 text-slate-400 italic">Saldo mancante</td>
                                                    <td className="px-6 py-4 text-right font-bold text-red-600">€ {remainingBalance.toFixed(2)}</td>
                                                    <td className="px-6 py-4 text-center">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">ATTESA</span>
                                                    </td>
                                                </tr>
                                            )}
                                            {isFullyPaid && (
                                                <tr className="bg-green-50/50">
                                                    <td colSpan={3} className="px-6 py-4 text-green-700 font-bold text-right">TOTALE SALDATO</td>
                                                    <td className="px-6 py-4 text-right font-bold text-green-700">€ {order.payment.totalAmount.toFixed(2)}</td>
                                                    <td className="px-6 py-4"></td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </DataTable>
                                </div>
                            </div>
                        )}

                        {/* DOCS TAB */}
                        {activeTab === 'DOCS' && (
                            <div className="p-12 text-center">
                                <div className="mx-auto w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-4">
                                    <FileText size={32} />
                                </div>
                                <h3 className="text-lg font-bold text-slate-800 mb-2">Area Documentale</h3>
                                <p className="text-slate-500 mb-6">Visualizza e scarica i documenti relativi a questo ordine.</p>
                                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                                    <button onClick={() => setShowDocModal(true)} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-black transition-all inline-flex items-center gap-2">
                                        <Download size={18} /> Scarica Dichiarazione Vendita (PDF)
                                    </button>
                                    <button
                                        onClick={() => openWhatsAppComposer('ddt')}
                                        className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all inline-flex items-center gap-2"
                                    >
                                        <MessageCircle size={18} /> Invia DDT su WhatsApp
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* PARTIAL PICKUP MODAL */}
            {showPickupModal && pickupItemIdx !== null && (() => {
                const pickupItem = order.items[pickupItemIdx];
                const usesSqmPickup = itemUsesSqmFulfillment(pickupItem);
                const remainingSqm = Math.max(0, (pickupItem.quantitySqm || 0) - (pickupItem.deliveredSqm || 0));
                const remainingBoxes = Math.max(0, (pickupItem.quantityBoxes || 0) - (pickupItem.deliveredBoxes || 0));
                return (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-0 overflow-hidden animate-in fade-in zoom-in-95">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <PackageCheck size={22} className="text-indigo-600" />
                                Registra Ritiro
                            </h3>
                            <button onClick={() => setShowPickupModal(false)} className="text-slate-400 hover:text-red-500 p-1 rounded-full hover:bg-slate-50">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                                <div className="font-bold text-slate-800">{pickupItem.productCode}</div>
                                <div className="text-sm text-slate-500">{pickupItem.description}</div>
                                <div className="text-sm font-bold text-indigo-700 mt-2">
                                    Rimanenti: {usesSqmPickup
                                        ? `${remainingSqm.toFixed(2)} mq`
                                        : `${remainingBoxes} colli`}
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                    {usesSqmPickup ? 'Mq ritirati oggi' : 'Colli ritirati oggi'}
                                </label>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    min={usesSqmPickup ? 0.01 : 1}
                                    max={usesSqmPickup ? remainingSqm : remainingBoxes}
                                    step={usesSqmPickup ? '0.01' : '1'}
                                    className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-2xl font-bold text-center outline-none focus:border-indigo-500"
                                    value={usesSqmPickup ? pickupSqmToday : pickupBoxesToday}
                                    onChange={e => usesSqmPickup ? setPickupSqmToday(e.target.value) : setPickupBoxesToday(e.target.value)}
                                    placeholder={usesSqmPickup ? 'Es. 14.5' : 'Es. 12'}
                                    autoFocus
                                />
                            </div>
                            <button
                                onClick={registerPartialPickup}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold"
                            >
                                Conferma Ritiro
                            </button>
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* NEW PAYMENT MODAL - REDESIGNED */}
            {showPaymentModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-2 md:mx-auto w-[calc(100%-16px)] md:w-full p-0 overflow-hidden animate-in fade-in zoom-in-95 ring-1 ring-slate-900/5">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <Plus size={18} strokeWidth={3} />
                                </div>
                                Nuovo Pagamento
                            </h3>
                            <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-red-500 transition-colors rounded-full p-1 hover:bg-slate-50">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-4 space-y-3 bg-white">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Importo da registrare</label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors">
                                        <Euro size={24} strokeWidth={2} />
                                    </div>
                                    <input
                                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()}
                                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl font-bold text-3xl text-slate-900 outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder-slate-300"
                                        value={newPayment.amount || ''}
                                        onChange={e => setNewPayment({ ...newPayment, amount: Number(e.target.value) })}
                                        placeholder="0.00"
                                        autoFocus
                                    />
                                </div>
                                <div className="flex justify-between items-center mt-2 px-1">
                                    <span className="text-xs text-slate-400 font-medium">Inserisci l'importo incassato</span>
                                    {/* DYNAMIC REMAINING CALCULATION */}
                                    <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded">
                                        Mancano: € {Math.max(0, remainingBalance - (newPayment.amount || 0)).toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Metodo di Pagamento</label>
                                    <div className="relative">
                                        <select
                                            className="w-full p-3 bg-white border border-slate-300 text-slate-800 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 font-medium appearance-none cursor-pointer hover:bg-slate-50 transition-colors"
                                            value={newPayment.method}
                                            onChange={e => setNewPayment({ ...newPayment, method: e.target.value })}
                                        >
                                            <option value="BANK_TRANSFER">Bonifico Bancario</option>
                                            <option value="CARD">Carta di Credito / POS</option>
                                            <option value="CASH">Contanti</option>
                                            <option value="CHECK">Assegno</option>
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Note Transazione <span className="text-slate-300 font-normal normal-case">(Opzionale)</span></label>
                                    <input
                                        className="w-full p-3 bg-white border border-slate-300 text-slate-800 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 font-medium placeholder-slate-400"
                                        placeholder="Es. Rif. Bonifico 12345..."
                                        value={newPayment.note}
                                        onChange={e => setNewPayment({ ...newPayment, note: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button onClick={() => setShowPaymentModal(false)} className="py-3.5 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all">
                                    Annulla
                                </button>
                                <button onClick={handleAddPayment} className="py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-[0.98]">
                                    Conferma Pagamento
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DATE EDIT MODAL */}
            {showDateModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-2 md:mx-auto w-[calc(100%-16px)] md:w-full p-0 overflow-hidden animate-in fade-in zoom-in-95 ring-1 ring-slate-900/5">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <Calendar size={18} strokeWidth={3} />
                                </div>
                                Modifica Data Ordine
                            </h3>
                            <button onClick={() => setShowDateModal(false)} className="text-slate-400 hover:text-red-500 transition-colors rounded-full p-1 hover:bg-slate-50">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-4 space-y-3 bg-white">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nuova Data</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                                        value={newDate.split('/').reverse().join('-')}
                                        onChange={e => {
                                            const [year, month, day] = e.target.value.split('-');
                                            setNewDate(`${day}/${month}/${year}`);
                                        }}
                                        autoFocus
                                    />
                                </div>
                                <p className="text-xs text-slate-500 mt-2 px-1">Data attuale: <span className="font-bold text-slate-700">{order.date}</span></p>
                            </div>

                            <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button onClick={() => setShowDateModal(false)} className="py-3.5 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-all">
                                    Annulla
                                </button>
                                <button onClick={handleUpdateDate} className="py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-[0.98]">
                                    Salva Data
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DOCUMENT MODAL - Preserved PDF Logic */}
            {showDocModal && (
                <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[130] flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900/95 border-b border-white/10 shrink-0 print:hidden pt-[max(0.75rem,env(safe-area-inset-top))]">
                        <h3 className="font-bold text-white text-base truncate">Documento A4 · 2 pagine</h3>
                        <button
                            type="button"
                            onClick={() => setShowDocModal(false)}
                            className="shrink-0 text-white hover:text-red-400 p-2 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
                            aria-label="Chiudi anteprima documento"
                        >
                            <X size={24} />
                        </button>
                    </div>
                    <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 min-h-0 max-w-[1200px] w-full mx-auto overflow-hidden">
                        {/* CONTROLS */}
                        <div className="w-full md:w-64 flex-shrink-0 flex flex-col gap-4 print:hidden order-2 md:order-1">
                            <div className="bg-white rounded-xl p-6 shadow-xl">
                                <h3 className="font-bold text-slate-800 mb-2">Opzioni</h3>
                                <p className="text-sm text-slate-500 mb-3">Documento a <strong>2 pagine</strong>: DDT/dichiarazione di vendita + clausole contrattuali.</p>
                                <button
                                    type="button"
                                    onClick={scrollToClausesPage}
                                    className="w-full mb-6 text-left rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2.5 transition-colors"
                                >
                                    <span className="text-sm font-bold text-indigo-800 block">Pagina 2 — Clausole</span>
                                    <span className="text-xs text-indigo-600">Clicca per scorrere all&apos;anteprima delle condizioni generali</span>
                                </button>
                                <p className="text-sm text-slate-500 mb-6">Stampa o scarica il PDF del documento (2 pagine).</p>
                                
                                {!order.hideTotals && (
                                    <label className="flex items-start gap-2 mb-6 cursor-pointer group">
                                        <div className="mt-0.5">
                                            <input 
                                                type="checkbox" 
                                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 pointer-events-none" 
                                                checked={pdfPrintWithoutPrices} 
                                                onChange={e => setPdfPrintWithoutPrices(e.target.checked)} 
                                            />
                                        </div>
                                        <div>
                                            <span className="text-sm font-bold text-slate-700 block transition-colors group-hover:text-blue-700">Versione Magazzino</span>
                                            <span className="text-xs text-slate-500 block leading-tight mt-0.5">Nasconde tutti i prezzi dal documento cartaceo/PDF.</span>
                                        </div>
                                    </label>
                                )}

                                <div className="space-y-3">
                                    <button onClick={handlePrintDocument} className="w-full bg-slate-100 hover:bg-slate-200 text-slate-900 py-3 rounded-lg font-bold shadow-sm flex items-center justify-center gap-2 transition-all border border-slate-200">
                                        <Printer size={18} /> Stampa
                                    </button>
                                    <button onClick={handleDownloadPdf} disabled={isGeneratingPdf} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold shadow-md flex items-center justify-center gap-2 transition-all">
                                        {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                                        {isGeneratingPdf ? 'Generazione...' : 'Scarica PDF'}
                                    </button>
                                </div>
                            </div>
                        </div>
                        {/* A4 PAPER PREVIEW */}
                        <div ref={previewScrollRef} className="flex-1 overflow-y-auto rounded-xl shadow-2xl bg-slate-800/50 order-1 md:order-2 flex justify-center p-4">
                            <div id="printable-document-root" ref={paperRef} className="flex flex-col gap-4 shrink-0">
                            <div id="printable-document" data-pdf-page className="bg-white text-black font-sans relative box-border mx-auto shrink-0 print:w-full print:h-full print:absolute print:top-0 print:left-0 print:m-0 flex flex-col"
                                style={{
                                    width: A4_WIDTH_PX,
                                    height: A4_HEIGHT_PX,
                                    padding: `${A4_PADDING_Y_PX}px ${A4_PADDING_X_PX}px`,
                                    overflow: 'hidden',
                                    boxSizing: 'border-box',
                                }}
                            >
                                <div ref={contentRef} style={{ transform: `scale(${docScale})`, transformOrigin: 'top left', width: '100%' }} className="flex flex-col h-full min-w-0">
                                    <div className="w-full mb-4 pb-2">
                                        <img src={DOC_HEADER_IMG} alt={DOC_HEADER_ALT} className="w-full max-h-[140px] object-contain object-top" crossOrigin="anonymous" />
                                    </div>
                                    <div className="flex justify-between items-end mb-5">
                                        <h2 className="text-[15px] font-bold uppercase text-slate-900 tracking-wide">{order.status === 'DRAFT' ? 'PREVENTIVO' : 'DICHIARAZIONE DI VENDITA'}</h2>
                                        <div className="text-right font-bold text-slate-900 text-[12px]">N. {order.orderNumber.replace('#', '')} del {dateStr}</div>
                                    </div>
                                    <div className="mb-4">
                                        <h3 className="font-bold text-[12px] text-slate-900 mb-1">Cliente / Fatturazione</h3>
                                        <div className="text-[11px] text-slate-800 leading-snug border border-slate-200 p-2 rounded">
                                            <p>Nome e cognome / Ragione sociale: <span className="font-bold">{clientName} {clientSurname}</span></p>
                                            <p>Indirizzo: <span className="font-bold">{clientFullAddress}</span></p>
                                            <p>{isDelivery ? 'Indirizzo di consegna' : 'Consegna in luogo'}: <span className="font-bold">{shippingAddress}</span></p>
                                            {clientTaxId && (<p>CF / P.IVA: <span className="font-bold font-mono uppercase">{clientTaxId}</span></p>)}
                                            {clientPhone && (<p>Telefono: <span className="font-bold">{clientPhone}</span></p>)}
                                        </div>
                                    </div>
                                    <div className="mb-4">
                                        <h3 className="font-bold text-[12px] text-slate-900 mb-1 uppercase">OGGETTO DEL DOCUMENTO</h3>
                                        <p className="text-[11px] text-slate-800 leading-snug">Il presente documento accompagna il trasporto dei seguenti materiali acquistati presso:</p>
                                        <p className="font-bold text-[11px] text-slate-900 mt-1">{docBrand.legalName} – {docBrand.showroomTagline}</p>
                                    </div>
                                    <div className="mb-4 min-w-0">
                                        <h3 className="font-bold text-[12px] text-slate-900 mb-2 uppercase">ELENCO MATERIALI</h3>
                                        <table className="w-full text-[10px] border-collapse border border-slate-300 text-slate-900" style={{ tableLayout: 'fixed', width: '100%' }}>
                                            <colgroup>
                                                {(!order.hideTotals && !pdfPrintWithoutPrices) ? (
                                                    <>
                                                        <col style={{ width: '18%' }} />
                                                        <col style={{ width: '32%' }} />
                                                        <col style={{ width: '14%' }} />
                                                        <col style={{ width: '10%' }} />
                                                        <col style={{ width: '12%' }} />
                                                        <col style={{ width: '14%' }} />
                                                    </>
                                                ) : (
                                                    <>
                                                        <col style={{ width: '20%' }} />
                                                        <col style={{ width: '38%' }} />
                                                        <col style={{ width: '16%' }} />
                                                        <col style={{ width: '12%' }} />
                                                        <col style={{ width: '14%' }} />
                                                    </>
                                                )}
                                            </colgroup>
                                            <thead>
                                                <tr className="bg-slate-50">
                                                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">Codice</th>
                                                    <th className="border border-slate-300 px-2 py-1.5 text-left font-bold">Descrizione</th>
                                                    <th className="border border-slate-300 px-2 py-1.5 text-center font-bold">Formato</th>
                                                    <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">Colli</th>
                                                    <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">Quantità m²</th>
                                                    {(!order.hideTotals && !pdfPrintWithoutPrices) && <th className="border border-slate-300 px-2 py-1.5 text-right font-bold">Prezzo</th>}
                                                </tr>
                                            </thead>
                                            <tbody className="text-slate-800">
                                                {order.items.map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td className="border border-slate-300 px-2 py-1.5 align-top break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{item.productCode}</td>
                                                        <td className="border border-slate-300 px-2 py-1.5 align-top break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{item.description}</td>
                                                        <td className="border border-slate-300 px-2 py-1.5 text-center align-top">{item.format}</td>
                                                        <td className="border border-slate-300 px-2 py-1.5 text-right align-top">{item.quantityBoxes}</td>
                                                        <td className="border border-slate-300 px-2 py-1.5 text-right align-top">{typeof item.quantitySqm === 'number' ? item.quantitySqm.toFixed(2) : String(item.quantitySqm || '0')}</td>
                                                        {(!order.hideTotals && !pdfPrintWithoutPrices) && <td className="border border-slate-300 px-2 py-1.5 text-right font-bold align-top whitespace-nowrap">
                                                            {item.hidePrice ? '-' : (
                                                                item.priceType === 'OMAGGIO' ? 'OMAGGIO' :
                                                                item.priceType === 'TBD' ? 'DA DEFINIRE' :
                                                                `€ ${typeof item.totalPrice === 'number' ? item.totalPrice.toFixed(2) : '0.00'}`
                                                            )}
                                                        </td>}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {(!order.hideTotals && !pdfPrintWithoutPrices) && (
                                        <div className="mb-4">
                                            <p className="text-[12px] font-bold text-slate-900">
                                                Valore complessivo merce (IVA inclusa): € {order.payment.totalAmount.toFixed(2)}
                                                {totalPaid > 0 && <span> (Pagato € {totalPaid.toFixed(2)})</span>}
                                                {!isFullyPaid && <span> (Rimanenza € {remainingBalance.toFixed(2)})</span>}
                                            </p>
                                        </div>
                                    )}
                                    <div className="w-full border-t-4 double border-slate-300 mb-5 h-1" />
                                    <div className="mb-5">
                                        <h3 className="font-bold text-[12px] text-slate-900 mb-2 uppercase">DICHIARAZIONE</h3>
                                        <p className="text-[10.5px] text-slate-800 mb-2 text-justify">Il sottoscritto <strong>{docBrand.representativeName}</strong>, in qualità di legale rappresentante di <strong>{docBrand.legalName} DICHIARA</strong> che:</p>
                                        <ol className="list-decimal ml-5 text-[10.5px] text-slate-800 space-y-1.5 text-justify leading-snug">
                                            <li className="pl-2">I materiali sopra elencati sono stati <strong>regolarmente venduti</strong> in data {dateStr} al Cliente indicato nel presente documento.</li>
                                            <li className="pl-2">Il cliente è autorizzato a trasportare i suddetti materiali dal nostro deposito/showroom sito in <strong>{docBrand.pickupAddress}</strong> verso: <br /><span className="font-bold">{declarationAddress}</span></li>
                                            <li className="pl-2">Il presente documento è emesso <strong>ai soli fini di accompagnamento della merce</strong> e di prova dell’avvenuta cessione, in attesa/emissione del relativo documento fiscale.</li>
                                            <li className="pl-2">Questo documento non costituisce documento fiscale, ma <strong>attesta la legittima provenienza</strong> dei materiali trasportati.</li>
                                            <li className="pl-2">Con la sottoscrizione del presente documento, il Cliente dichiara di aver letto, compreso e di <strong>accettare integralmente</strong> le Condizioni Generali di Vendita, Ritiro e Consegna riportate in <strong>pagina 2</strong>, nonché di approvare specificamente, ai sensi e per gli effetti degli artt. 1341 e 1342 c.c., le clausole ivi elencate.</li>
                                        </ol>
                                    </div>
                                    <div className="mt-auto flex justify-between items-end pt-6">
                                        <div className="w-full md:w-1/2">
                                          {docBrand.showSignatureImage ? (
                                            <div className={DOC_SIGNATURE_BOX_CLASS}>
                                              <img src={DOC_SIGNATURE_IMG} alt={docBrand.signatureAlt} className={DOC_SIGNATURE_IMG_CLASS} style={DOC_SIGNATURE_IMG_STYLE} crossOrigin="anonymous" />
                                            </div>
                                          ) : (
                                            <div className="h-24" aria-hidden />
                                          )}
                                        </div>
                                        <div className="w-full md:w-1/2 text-right"><div className="inline-block text-left w-72"><p className="text-[12px] text-slate-900 mb-1 font-bold">Firma del Cliente_______________________</p><p className="text-[9px] text-slate-700 leading-snug">La firma vale per l&apos;intero documento (pag. 1 e 2), incluse condizioni generali e approvazione specifica delle clausole.</p></div></div>
                                    </div>
                                </div>
                            </div>
                            <OrderDocumentPageBreak />
                            <div
                                ref={clausesPageRef}
                                id="order-doc-clauses-page"
                                data-pdf-page
                                className="bg-white text-black font-sans relative box-border mx-auto shrink-0 flex flex-col"
                                style={{
                                    width: A4_WIDTH_PX,
                                    height: A4_HEIGHT_PX,
                                    padding: `${A4_PADDING_Y_PX}px ${A4_PADDING_X_PX}px`,
                                    overflow: 'hidden',
                                    boxSizing: 'border-box',
                                }}
                            >
                                <SaleDeclarationClausesPage
                                  contentRef={clausesContentRef}
                                  scale={clausesScale}
                                  companyLegalName={docBrand.clausesCompanyName}
                                  companyAddressLine={docBrand.clausesAddressLine}
                                />
                            </div>
                            </div>
                            <style>{ORDER_DOC_PRINT_STYLE}</style>
                        </div>
                    </div>
                </div>
            )}
            {/* CLIENT MODAL */}
            {showClientModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-0 overflow-hidden animate-in fade-in zoom-in-95 ring-1 ring-slate-900/5 max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <User size={18} strokeWidth={3} />
                                </div>
                                Modifica Dati Cliente
                            </h3>
                            <button onClick={() => setShowClientModal(false)} className="text-slate-400 hover:text-red-500 transition-colors rounded-full p-1 hover:bg-slate-50">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 bg-white">
                            {order.clientId && currentClient && (
                                <p className="text-sm text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
                                    Le modifiche verranno salvate anche nell&apos;anagrafica clienti.
                                </p>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nome Cliente</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                        value={clientFormData.clientName}
                                        onChange={e => setClientFormData({ ...clientFormData, clientName: e.target.value })}
                                        placeholder="Nome"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Telefono</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                        value={clientFormData.clientPhone}
                                        onChange={e => setClientFormData({ ...clientFormData, clientPhone: formatItalianPhoneNumber(e.target.value) })}
                                        placeholder="+39 333 123 4567"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email</label>
                                <div className="flex gap-2">
                                    <input
                                        type="email"
                                        className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                        value={clientFormData.clientEmail}
                                        onChange={e => setClientFormData({ ...clientFormData, clientEmail: e.target.value })}
                                        placeholder="Email"
                                    />
                                    {onSendEmail && clientFormData.clientEmail?.trim() && (
                                        <button
                                            type="button"
                                            onClick={() => onSendEmail({
                                                to: clientFormData.clientEmail.trim(),
                                                subject: `Ordine ${order.orderNumber} — ${docBrand.legalName}`,
                                                body: getOrderUpdateSnippet(order.orderNumber, clientFormData.clientName || order.clientName),
                                                orderId: order.id,
                                            })}
                                            className="shrink-0 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
                                            title="Invia email al cliente"
                                        >
                                            <Mail size={16} />
                                            <span className="hidden sm:inline">Invia email</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Indirizzo</label>
                                <input
                                    type="text"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                    value={clientFormData.clientAddress}
                                    onChange={e => setClientFormData({ ...clientFormData, clientAddress: e.target.value })}
                                    placeholder="Indirizzo completo"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Città</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                        value={clientFormData.clientCity}
                                        onChange={e => setClientFormData({ ...clientFormData, clientCity: e.target.value })}
                                        placeholder="Città"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">CAP</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                        value={clientFormData.clientZip}
                                        onChange={e => setClientFormData({ ...clientFormData, clientZip: e.target.value })}
                                        placeholder="CAP"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Provincia</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium text-center uppercase"
                                        value={clientFormData.clientProvince}
                                        onChange={e => setClientFormData({ ...clientFormData, clientProvince: e.target.value.toUpperCase() })}
                                        placeholder="Prov"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Codice Fiscale / P.IVA</label>
                                <input
                                    type="text"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium font-mono uppercase"
                                    value={clientFormData.clientTaxId}
                                    onChange={e => setClientFormData({ ...clientFormData, clientTaxId: e.target.value.toUpperCase() })}
                                    placeholder="CF / P.IVA"
                                />
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 flex gap-3 bg-slate-50 sticky bottom-0">
                            <button onClick={() => setShowClientModal(false)} disabled={isSavingClient} className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-white transition-all disabled:opacity-50">
                                Annulla
                            </button>
                            <button onClick={handleSaveClient} disabled={isSavingClient} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                {isSavingClient ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                                Salva Dati
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* DELIVERY MODAL */}
            {showDeliveryModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-0 overflow-hidden animate-in fade-in zoom-in-95 ring-1 ring-slate-900/5 max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
                            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <Truck size={18} strokeWidth={3} />
                                </div>
                                Modifica Consegna
                            </h3>
                            <button onClick={() => setShowDeliveryModal(false)} className="text-slate-400 hover:text-red-500 transition-colors rounded-full p-1 hover:bg-slate-50">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 bg-white">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Metodo Consegna</label>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setDeliveryFormData({ ...deliveryFormData, method: 'PICKUP' })}
                                        className={`flex-1 py-3 rounded-lg font-bold border-2 transition-all ${deliveryFormData.method === 'PICKUP'
                                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                            }`}
                                    >
                                        🏠 Ritiro in Sede
                                    </button>
                                    <button
                                        onClick={() => setDeliveryFormData({ ...deliveryFormData, method: 'DELIVERY' })}
                                        className={`flex-1 py-3 rounded-lg font-bold border-2 transition-all ${deliveryFormData.method === 'DELIVERY'
                                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                            }`}
                                    >
                                        🚚 Spedizione
                                    </button>
                                </div>
                            </div>

                            {deliveryFormData.method === 'DELIVERY' && (
                                <>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Indirizzo Consegna</label>
                                        <input
                                            type="text"
                                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                            value={deliveryFormData.address}
                                            onChange={e => setDeliveryFormData({ ...deliveryFormData, address: e.target.value })}
                                            placeholder="Indirizzo"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Città</label>
                                            <input
                                                type="text"
                                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                                value={deliveryFormData.city}
                                                onChange={e => setDeliveryFormData({ ...deliveryFormData, city: e.target.value })}
                                                placeholder="Città"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">CAP</label>
                                            <input
                                                type="text"
                                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                                value={deliveryFormData.zip}
                                                onChange={e => setDeliveryFormData({ ...deliveryFormData, zip: e.target.value })}
                                                placeholder="CAP"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Provincia</label>
                                            <input
                                                type="text"
                                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium text-center uppercase"
                                                value={deliveryFormData.province}
                                                onChange={e => setDeliveryFormData({ ...deliveryFormData, province: e.target.value.toUpperCase() })}
                                                placeholder="Prov"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Data Richiesta Consegna</label>
                                <input
                                    type="date"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium"
                                    value={deliveryFormData.date}
                                    onChange={e => setDeliveryFormData({ ...deliveryFormData, date: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Note Consegna</label>
                                <textarea
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-slate-800 font-medium resize-none h-20"
                                    value={deliveryFormData.notes}
                                    onChange={e => setDeliveryFormData({ ...deliveryFormData, notes: e.target.value })}
                                    placeholder="Istruzioni speciali per il corriere..."
                                />
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 flex gap-3 bg-slate-50 sticky bottom-0">
                            <button onClick={() => setShowDeliveryModal(false)} className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-white transition-all">
                                Annulla
                            </button>
                            <button onClick={() => {
                                onUpdateOrder({
                                    ...order,
                                    delivery: {
                                        method: deliveryFormData.method as 'PICKUP' | 'DELIVERY',
                                        address: deliveryFormData.address || order.delivery?.address || '',
                                        city: deliveryFormData.city || order.delivery?.city || '',
                                        zip: deliveryFormData.zip || order.delivery?.zip || '',
                                        province: deliveryFormData.province || order.delivery?.province || '',
                                        date: deliveryFormData.date || order.delivery?.date || '',
                                        notes: deliveryFormData.notes || order.delivery?.notes || '',
                                        price: order.delivery?.price
                                    }
                                });
                                setShowDeliveryModal(false);
                            }} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
                                <Check size={18} /> Salva Consegna
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL CONFERMA ANNULLAMENTO ORDINE */}
            {showCancelConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-2 md:mx-auto w-[calc(100%-16px)] md:w-full">
                        <div className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                                    <X size={24} className="text-red-600" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-slate-800">Annulla Ordine</h2>
                                    <p className="text-sm text-slate-500">{order.orderNumber}</p>
                                </div>
                            </div>
                            <p className="text-slate-600 mb-2">Sei sicuro di voler annullare questo ordine?</p>
                            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                ⚠️ Lo stock scalato verrà ripristinato automaticamente (storno movimenti).
                            </p>
                        </div>
                        <div className="p-6 pt-0 flex gap-3">
                            <button
                                onClick={() => setShowCancelConfirm(false)}
                                className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-lg hover:bg-slate-50 transition-all"
                            >
                                Indietro
                            </button>
                            <button
                                onClick={handleCancelOrder}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2"
                            >
                                <X size={18} /> Conferma Annullamento
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <WhatsAppComposerModal
                isOpen={showWhatsAppModal}
                onClose={() => setShowWhatsAppModal(false)}
                clientName={`${clientName} ${clientSurname}`.trim()}
                clientPhone={clientPhone}
                orderNumber={order.orderNumber}
                companyName={docBrand.legalName}
                remainingBalance={remainingBalance}
                isPickup={isPickup}
                defaultTemplate={whatsAppDefaultTemplate}
                onBeforeOpen={handleWhatsAppBeforeOpen}
            />
        </div>
    );
};
