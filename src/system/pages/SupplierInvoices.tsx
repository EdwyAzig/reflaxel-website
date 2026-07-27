import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api, SupplierInvoice, Supplier } from '../services/api';
import type { VaultDocument } from '../types';
import { InvoiceVaultDocumentPanel } from '@cms/components/inventory/InvoiceVaultDocumentPanel';
import { SupplierPaymentReportModal } from '@cms/components/inventory/SupplierPaymentReportModal';
import { ItalianAmountInput } from '@cms/components/ItalianAmountInput';
import { docKey } from '@cms/utils/documentVaultSettings';
import {
    CreditCard, Plus, Euro, Search, Calendar, CheckCircle, Clock, Save, X, Trash2,
    Download, RefreshCw, Copy, ArrowUpDown, AlertTriangle, ChevronRight, Layers, FileSearch,
    Printer,
} from 'lucide-react';
import { DataTable } from '@cms/components/DataTable';
import { MobileFilterChips } from '@cms/components/mobile/mobileOrderUi';
import { FormField, FieldInput } from '@cms/components/FormField';
import {
    PaymentDraft,
    PaymentPlanPreset,
    PAYMENT_PLAN_OPTIONS,
    SupplierInvoiceSortKey,
    SupplierInvoiceStatusFilter,
    SupplierPaymentRow,
    buildPaymentSchedule,
    computePaymentStats,
    computeMonthlyOutlook,
    monthDateRange,
    addCalendarMonths,
    daysUntilDue,
    exportPaymentRowsCsv,
    filterPaymentRows,
    flattenInvoicesToPaymentRows,
    formatInvoiceAmount,
    formatInvoiceDate,
    getMonthLabel,
    isPaymentDueThisMonth,
    isPaymentOverdue,
    isPaymentDueSoon,
    paymentsDraftFromInvoice,
    readInvoiceCache,
    sortPaymentRows,
    startOfDay,
    toDateInputValue,
    writeInvoiceCache,
} from '@cms/utils/supplierInvoices';

const STATUS_OPTIONS: { value: SupplierInvoiceStatusFilter; label: string }[] = [
    { value: 'THIS_MONTH', label: 'Questo mese' },
    { value: 'NEXT_MONTH', label: 'Prossimo mese' },
    { value: 'UNPAID', label: 'Da pagare' },
    { value: 'OVERDUE', label: 'Scadute' },
    { value: 'DUE_SOON', label: 'Prossimi 7 gg' },
    { value: 'ALL', label: 'Tutte' },
    { value: 'PAID', label: 'Saldate' },
];

const SORT_OPTIONS: { value: SupplierInvoiceSortKey; label: string }[] = [
    { value: 'dueDate', label: 'Scadenza' },
    { value: 'amount', label: 'Importo' },
    { value: 'supplier', label: 'Fornitore' },
];

function InvoiceSkeleton() {
    return (
        <div className="animate-pulse space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 bg-slate-100 rounded-xl" />
            ))}
        </div>
    );
}

function PaymentPlanEditor({
    totalAmount,
    invoiceDate,
    paymentPlan,
    paymentRows,
    onPlanChange,
    onInvoiceDateChange,
    onRowsChange,
    onAddRow,
    onRemoveRow,
}: {
    totalAmount: number;
    invoiceDate: string;
    paymentPlan: PaymentPlanPreset;
    paymentRows: PaymentDraft[];
    onPlanChange: (plan: PaymentPlanPreset) => void;
    onInvoiceDateChange: (value: string) => void;
    onRowsChange: (rows: PaymentDraft[]) => void;
    onAddRow: () => void;
    onRemoveRow: (index: number) => void;
}) {
    const scheduledTotal = paymentRows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const diff = Math.round((totalAmount - scheduledTotal) * 100) / 100;

    const applyPlan = (plan: PaymentPlanPreset) => {
        onPlanChange(plan);
        if (plan !== 'custom' && totalAmount > 0) {
            onRowsChange(buildPaymentSchedule(totalAmount, invoiceDate, plan));
        }
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Data fattura / inizio</label>
                    <input
                        type="date"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-mono"
                        value={invoiceDate}
                        onChange={(e) => {
                            const nextDate = toDateInputValue(e.target.value, invoiceDate || toDateInputValue(new Date()));
                            onInvoiceDateChange(nextDate);
                            if (paymentPlan !== 'custom' && totalAmount > 0) {
                                onRowsChange(buildPaymentSchedule(totalAmount, nextDate, paymentPlan));
                            }
                        }}
                    />
                </div>
                <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Piano pagamento</label>
                    <select
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none"
                        value={paymentPlan}
                        onChange={(e) => applyPlan(e.target.value as PaymentPlanPreset)}
                    >
                        {PAYMENT_PLAN_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PAYMENT_PLAN_OPTIONS.filter((opt) => opt.value !== 'custom').map((opt) => (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => applyPlan(opt.value)}
                        className={`text-left p-3 rounded-xl border transition-colors ${paymentPlan === opt.value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
                    >
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p className={`text-[10px] mt-0.5 ${paymentPlan === opt.value ? 'text-slate-300' : 'text-slate-500'}`}>{opt.description}</p>
                    </button>
                ))}
            </div>

            <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <Layers size={16} /> Rate di pagamento
                    </div>
                    <button
                        type="button"
                        onClick={onAddRow}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700"
                    >
                        + Aggiungi rata
                    </button>
                </div>
                <div className="divide-y divide-slate-100">
                    {paymentRows.map((row, index) => (
                        <div key={`${row.id || 'new'}-${index}`} className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Etichetta</label>
                                <input
                                    type="text"
                                    value={row.label}
                                    onChange={(e) => {
                                        const next = [...paymentRows];
                                        next[index] = { ...row, label: e.target.value };
                                        onRowsChange(next);
                                        onPlanChange('custom');
                                    }}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg text-sm"
                                    placeholder="30 gg"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Data scadenza</label>
                                <input
                                    type="date"
                                    value={row.dueDate}
                                    onChange={(e) => {
                                        const next = [...paymentRows];
                                        next[index] = { ...row, dueDate: e.target.value };
                                        onRowsChange(next);
                                        onPlanChange('custom');
                                    }}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-mono"
                                />
                            </div>
                            <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Importo</label>
                                <ItalianAmountInput
                                    value={row.amount}
                                    onChange={(amount) => {
                                        const next = [...paymentRows];
                                        next[index] = { ...row, amount };
                                        onRowsChange(next);
                                        onPlanChange('custom');
                                    }}
                                    showHint={false}
                                    inputClassName="w-full p-2.5 border border-slate-200 rounded-lg text-sm font-bold"
                                />
                            </div>
                            <div className="sm:col-span-2 flex gap-2">
                                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 flex-1">
                                    <input
                                        type="checkbox"
                                        checked={row.isPaid}
                                        onChange={(e) => {
                                            const next = [...paymentRows];
                                            next[index] = { ...row, isPaid: e.target.checked };
                                            onRowsChange(next);
                                        }}
                                    />
                                    Pagata
                                </label>
                                {paymentRows.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => onRemoveRow(index)}
                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                <div className={`px-4 py-3 text-sm font-bold border-t ${diff === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                    Totale rate: {formatInvoiceAmount(scheduledTotal)}
                    {diff !== 0 && <span className="ml-2">· Differenza rispetto al totale fattura: {formatInvoiceAmount(diff)}</span>}
                </div>
            </div>
        </div>
    );
}

export const SupplierInvoices = () => {
    const [invoices, setInvoices] = useState<SupplierInvoice[]>(() => readInvoiceCache() || []);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isLoading, setIsLoading] = useState(() => !readInvoiceCache());
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [suppliersLoaded, setSuppliersLoaded] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<SupplierInvoiceStatusFilter>('THIS_MONTH');
    const [supplierFilter, setSupplierFilter] = useState('');
    const [dueFrom, setDueFrom] = useState('');
    const [dueTo, setDueTo] = useState('');
    const [sortKey, setSortKey] = useState<SupplierInvoiceSortKey>('dueDate');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<SupplierInvoice | null>(null);

    const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
    const [newSupplierForm, setNewSupplierForm] = useState<Partial<Supplier>>({ name: '', orderEmail: '', category: '' });

    const today = new Date().toISOString().split('T')[0];
    const [paymentPlan, setPaymentPlan] = useState<PaymentPlanPreset>('30_60_90');
    const [invoiceDate, setInvoiceDate] = useState(today);
    const [paymentRows, setPaymentRows] = useState<PaymentDraft[]>(() => buildPaymentSchedule(0, today, '30_60_90'));

    const [formData, setFormData] = useState({
        supplierId: '',
        invoiceNumber: '',
        amount: 0,
        notes: '',
    });
    const [invoiceDocuments, setInvoiceDocuments] = useState<VaultDocument[]>([]);
    const [activeDocument, setActiveDocument] = useState<VaultDocument | null>(null);
    const [showDocumentPanel, setShowDocumentPanel] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);

    const loadInvoices = useCallback(async (opts: { background?: boolean } = {}) => {
        const { background = false } = opts;
        if (!background) setIsLoading(true);
        else setIsRefreshing(true);
        try {
            const invs = await api.getSupplierInvoices();
            setInvoices(invs);
            writeInvoiceCache(invs);
        } catch (e) {
            console.error('Error loading invoices', e);
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    const loadSuppliers = useCallback(async () => {
        if (suppliersLoaded) return;
        try {
            const supps = await api.getSuppliers();
            setSuppliers(supps);
            setSuppliersLoaded(true);
        } catch (e) {
            console.error('Error loading suppliers', e);
        }
    }, [suppliersLoaded]);

    useEffect(() => {
        loadInvoices({ background: !!readInvoiceCache() });
    }, [loadInvoices]);

    useEffect(() => {
        if (isFormOpen || isNewSupplierModalOpen) loadSuppliers();
    }, [isFormOpen, isNewSupplierModalOpen, loadSuppliers]);

    useEffect(() => {
        if (paymentPlan === 'custom' || formData.amount <= 0) return;
        const date = toDateInputValue(invoiceDate, today);
        if (!date) return;
        setPaymentRows(buildPaymentSchedule(formData.amount, date, paymentPlan));
    }, [formData.amount, invoiceDate, paymentPlan, today]);

    const stats = useMemo(() => computePaymentStats(invoices), [invoices]);
    const allPaymentRows = useMemo(() => flattenInvoicesToPaymentRows(invoices), [invoices]);

    const supplierOptions = useMemo(() => {
        const map = new Map<string, string>();
        for (const inv of invoices) {
            if (inv.supplier) map.set(inv.supplierId, inv.supplier.name);
        }
        for (const s of suppliers) map.set(s.id, s.name);
        return Array.from(map.entries())
            .map(([id, name]) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name, 'it'));
    }, [invoices, suppliers]);

    const filteredRows = useMemo(() => {
        const filtered = filterPaymentRows(allPaymentRows, {
            statusFilter,
            searchTerm,
            supplierFilter,
            dueFrom,
            dueTo,
        });
        return sortPaymentRows(filtered, sortKey, sortDir);
    }, [allPaymentRows, statusFilter, searchTerm, supplierFilter, dueFrom, dueTo, sortKey, sortDir]);

    const overdueRows = useMemo(() => {
        const now = startOfDay(new Date());
        return allPaymentRows.filter((row) => isPaymentOverdue(row, now));
    }, [allPaymentRows]);

    const thisMonthRows = useMemo(() => {
        return allPaymentRows.filter((row) => isPaymentDueThisMonth(row));
    }, [allPaymentRows]);

    const monthlyOutlook = useMemo(
        () => computeMonthlyOutlook(allPaymentRows, 4),
        [allPaymentRows],
    );

    const nextMonthLabel = useMemo(
        () => getMonthLabel(addCalendarMonths(new Date(), 1)),
        [],
    );

    const activeMonthRef = useMemo(() => {
        if (dueFrom && dueTo && dueFrom.slice(0, 7) === dueTo.slice(0, 7)) {
            return `${dueFrom.slice(0, 7)}-01`;
        }
        if (statusFilter === 'THIS_MONTH') return toDateInputValue(addCalendarMonths(new Date(), 0));
        if (statusFilter === 'NEXT_MONTH') return toDateInputValue(addCalendarMonths(new Date(), 1));
        return null;
    }, [dueFrom, dueTo, statusFilter]);

    const applyStatusFilter = (value: SupplierInvoiceStatusFilter) => {
        setDueFrom('');
        setDueTo('');
        setStatusFilter(value);
    };

    const handleDueFromChange = (value: string) => {
        setDueFrom(value);
        if (!value && !dueTo) setStatusFilter('THIS_MONTH');
        else setStatusFilter('UNPAID');
    };

    const handleDueToChange = (value: string) => {
        setDueTo(value);
        if (!dueFrom && !value) setStatusFilter('THIS_MONTH');
        else setStatusFilter('UNPAID');
    };

    const resetFilters = () => {
        setSearchTerm('');
        setSupplierFilter('');
        applyStatusFilter('THIS_MONTH');
    };

    const hasActiveFilters =
        statusFilter !== 'THIS_MONTH'
        || !!dueFrom
        || !!dueTo
        || !!supplierFilter
        || !!searchTerm.trim();

    const applyMonthOutlook = (monthRef: string, monthIndex: number) => {
        if (monthIndex === 0) {
            applyStatusFilter('THIS_MONTH');
            return;
        }
        if (monthIndex === 1) {
            applyStatusFilter('NEXT_MONTH');
            return;
        }
        const { from, to } = monthDateRange(new Date(`${monthRef}T12:00:00`));
        setDueFrom(from);
        setDueTo(to);
        setStatusFilter('UNPAID');
    };

    const isThisMonthActive = statusFilter === 'THIS_MONTH' && !dueFrom && !dueTo;
    const isNextMonthActive = statusFilter === 'NEXT_MONTH' && !dueFrom && !dueTo;
    const isUnpaidActive = statusFilter === 'UNPAID' && !dueFrom && !dueTo;
    const isOverdueActive = statusFilter === 'OVERDUE';

    const patchInvoice = (saved: SupplierInvoice) => {
        setInvoices((prev) => {
            const next = prev.some((i) => i.id === saved.id)
                ? prev.map((i) => (i.id === saved.id ? saved : i))
                : [saved, ...prev];
            writeInvoiceCache(next);
            return next;
        });
    };

    const handleSave = async () => {
        if (!formData.supplierId || !formData.invoiceNumber || !formData.amount) {
            alert('Campi obbligatori mancanti');
            return;
        }
        if (!paymentRows.length) {
            alert('Aggiungi almeno una rata di pagamento');
            return;
        }
        const normalizedInvoiceDate = toDateInputValue(invoiceDate, today);
        if (!normalizedInvoiceDate) {
            alert('Data fattura non valida');
            return;
        }

        const payload = {
            supplierId: formData.supplierId,
            invoiceNumber: formData.invoiceNumber,
            amount: formData.amount,
            invoiceDate: normalizedInvoiceDate,
            notes: formData.notes,
            payments: paymentRows.map((row, index) => ({
                label: row.label,
                dueDate: row.dueDate,
                amount: row.amount,
                isPaid: row.isPaid,
                sortOrder: index,
            })),
            ...(invoiceDocuments.length
                ? {
                      linkedDocuments: invoiceDocuments.map((doc) => ({
                          id: doc.id,
                          source: doc.source,
                      })),
                  }
                : {}),
        };

        try {
            const saved = editingInvoice
                ? await api.updateSupplierInvoice(editingInvoice.id, payload)
                : await api.createSupplierInvoice(payload);
            patchInvoice(saved);
            setIsFormOpen(false);
            setEditingInvoice(null);
            setInvoiceDocuments([]);
        } catch (e: any) {
            alert('Errore: ' + e.message);
        }
    };

    const handleDeleteInvoice = async (invoiceId: string) => {
        if (!window.confirm('Eliminare la fattura e tutte le sue rate?')) return;
        const previous = invoices;
        setInvoices((prev) => {
            const next = prev.filter((i) => i.id !== invoiceId);
            writeInvoiceCache(next);
            return next;
        });
        try {
            await api.deleteSupplierInvoice(invoiceId);
        } catch (e: any) {
            setInvoices(previous);
            writeInvoiceCache(previous);
            alert('Errore: ' + e.message);
        }
    };

    const resetForm = (supplierId = '') => {
        setEditingInvoice(null);
        setFormData({ supplierId, invoiceNumber: '', amount: 0, notes: '' });
        setInvoiceDate(today);
        setPaymentPlan('30_60_90');
        setPaymentRows(buildPaymentSchedule(0, today, '30_60_90'));
        setInvoiceDocuments([]);
        setActiveDocument(null);
        setShowDocumentPanel(false);
    };

    useEffect(() => {
        if (!isFormOpen || !editingInvoice?.id) return;
        let cancelled = false;
        api.getInvoiceDocuments(editingInvoice.id)
            .then((res) => {
                if (cancelled) return;
                setInvoiceDocuments(res.items);
                setActiveDocument(res.items[0] || null);
                if (res.items.length) setShowDocumentPanel(true);
            })
            .catch(() => {
                if (!cancelled) {
                    setInvoiceDocuments([]);
                    setActiveDocument(null);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [isFormOpen, editingInvoice?.id]);

    useEffect(() => {
        if (!invoiceDocuments.length) {
            setActiveDocument(null);
            return;
        }
        if (!activeDocument || !invoiceDocuments.some((d) => docKey(d) === docKey(activeDocument))) {
            setActiveDocument(invoiceDocuments[0]);
        }
    }, [invoiceDocuments, activeDocument]);

    const openCreate = () => {
        resetForm(supplierFilter);
        setIsFormOpen(true);
    };

    const openEdit = (row: SupplierPaymentRow) => {
        const inv = invoices.find((i) => i.id === row.invoiceId);
        if (!inv) return;
        setEditingInvoice(inv);
        setFormData({
            supplierId: inv.supplierId,
            invoiceNumber: inv.invoiceNumber,
            amount: Number(inv.amount),
            notes: inv.notes || '',
        });
        setInvoiceDate(toDateInputValue(inv.invoiceDate || inv.dueDate, today));
        setPaymentPlan('custom');
        setPaymentRows(paymentsDraftFromInvoice(inv));
        setIsFormOpen(true);
    };

    const openDuplicate = (row: SupplierPaymentRow) => {
        const inv = invoices.find((i) => i.id === row.invoiceId);
        if (!inv) return;
        resetForm(inv.supplierId);
        setFormData({
            supplierId: inv.supplierId,
            invoiceNumber: `${inv.invoiceNumber} (copia)`,
            amount: Number(inv.amount),
            notes: inv.notes || '',
        });
        setInvoiceDate(toDateInputValue(inv.invoiceDate, today));
        setPaymentPlan('custom');
        setPaymentRows(paymentsDraftFromInvoice(inv).map((p) => ({ ...p, id: undefined, isPaid: false })));
        setIsFormOpen(true);
    };

    const handleCreateSupplier = async () => {
        try {
            if (!newSupplierForm.name) return alert('Nome fornitore obbligatorio');
            const created = await api.createSupplier(newSupplierForm);
            setIsNewSupplierModalOpen(false);
            setNewSupplierForm({ name: '', orderEmail: '', category: '' });
            setSuppliers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'it')));
            setSuppliersLoaded(true);
            setFormData((prev) => ({ ...prev, supplierId: created.id }));
        } catch (e: any) {
            alert('Errore creazione fornitore: ' + e.message);
        }
    };

    const markPaymentToggle = async (row: SupplierPaymentRow) => {
        if (row.paymentId.endsWith('-legacy')) {
            const inv = invoices.find((i) => i.id === row.invoiceId);
            if (!inv) return;
            const optimistic = { ...inv, isPaid: !row.isPaid };
            patchInvoice(optimistic);
            try {
                const saved = await api.updateSupplierInvoice(inv.id, { isPaid: !row.isPaid });
                patchInvoice(saved);
            } catch {
                patchInvoice(inv);
            }
            return;
        }

        const inv = invoices.find((i) => i.id === row.invoiceId);
        if (!inv) return;
        const optimisticPayments = (inv.payments || []).map((p) =>
            p.id === row.paymentId ? { ...p, isPaid: !row.isPaid } : p,
        );
        patchInvoice({ ...inv, payments: optimisticPayments });
        try {
            const saved = await api.updateSupplierInvoicePayment(row.paymentId, { isPaid: !row.isPaid });
            patchInvoice(saved);
        } catch {
            patchInvoice(inv);
        }
    };

    const addPaymentRow = () => {
        setPaymentPlan('custom');
        setPaymentRows((prev) => [
            ...prev,
            {
                label: `Rata ${prev.length + 1}`,
                dueDate: invoiceDate,
                amount: 0,
                isPaid: false,
                sortOrder: prev.length,
            },
        ]);
    };

    const removePaymentRow = (index: number) => {
        setPaymentPlan('custom');
        setPaymentRows((prev) => prev.filter((_, i) => i !== index).map((row, i) => ({ ...row, sortOrder: i })));
    };

    const toggleSortDir = () => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));

    const renderStatusBadge = (row: SupplierPaymentRow) => {
        const now = startOfDay(new Date());
        const overdue = isPaymentOverdue(row, now);
        const dueSoon = isPaymentDueSoon(row, now);
        const thisMonth = isPaymentDueThisMonth(row);
        if (row.isPaid) {
            return <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase bg-emerald-100 text-emerald-700">Saldata</span>;
        }
        if (overdue) {
            return <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase bg-orange-100 text-orange-700">Scaduta</span>;
        }
        if (thisMonth) {
            return <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase bg-indigo-100 text-indigo-700">Questo mese</span>;
        }
        if (dueSoon) {
            return <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase bg-amber-100 text-amber-800">Entro 7 gg</span>;
        }
        return <span className="text-[10px] font-bold px-2 py-1 rounded-full uppercase bg-rose-100 text-rose-700">Da pagare</span>;
    };

    const monthLabel = getMonthLabel();

    const selectedSupplierName = supplierFilter
        ? supplierOptions.find((s) => s.id === supplierFilter)?.name
        : undefined;

    return (
        <div className="page-container space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Scadenziario Fornitori</h2>
                    <p className="text-slate-500 mt-1">Gestisci rate 30/60/90 o personalizzate e monitora i pagamenti del mese.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => loadInvoices({ background: true })}
                        disabled={isRefreshing}
                        className="px-4 py-2.5 rounded-xl font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm"
                    >
                        <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                        Aggiorna
                    </button>
                    <button
                        onClick={() => exportPaymentRowsCsv(filteredRows)}
                        disabled={filteredRows.length === 0}
                        className="px-4 py-2.5 rounded-xl font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm disabled:opacity-50"
                    >
                        <Download size={16} /> Esporta CSV
                    </button>
                    <button
                        onClick={() => setShowReportModal(true)}
                        disabled={filteredRows.length === 0}
                        className="px-4 py-2.5 rounded-xl font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm disabled:opacity-50"
                        title="Report PDF stampabile con riepilogo scadenze"
                    >
                        <Printer size={16} /> Report PDF
                    </button>
                    <button
                        onClick={openCreate}
                        className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-black transition-colors flex items-center gap-2 shadow-sm"
                    >
                        <Plus size={20} /> Nuova Scadenza
                    </button>
                </div>
            </div>

            <div className="bg-gradient-to-r from-indigo-600 to-slate-900 text-white rounded-2xl p-6 shadow-lg">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                    <div>
                        <p className="text-indigo-100 text-sm font-bold uppercase tracking-widest">Da pagare in {monthLabel}</p>
                        <p className="text-4xl font-black mt-2">{formatInvoiceAmount(stats.thisMonthAmount)}</p>
                        <p className="text-indigo-100 text-sm mt-1">{stats.thisMonthCount} rate in scadenza questo mese</p>
                    </div>
                    <button
                        onClick={() => applyStatusFilter('THIS_MONTH')}
                        className="self-start md:self-auto px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold transition-colors"
                    >
                        Mostra solo questo mese
                    </button>
                </div>
            </div>

            {overdueRows.length > 0 && statusFilter !== 'OVERDUE' && (
                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="text-orange-600 shrink-0 mt-0.5" size={20} />
                        <div>
                            <p className="font-bold text-orange-900">{overdueRows.length} rate scadute</p>
                            <p className="text-sm text-orange-700">Ci sono pagamenti arretrati da saldare.</p>
                        </div>
                    </div>
                    <button onClick={() => applyStatusFilter('OVERDUE')} className="text-sm font-bold text-orange-800 hover:text-orange-900">
                        Vedi scadute
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                <button
                    type="button"
                    onClick={() => applyStatusFilter('THIS_MONTH')}
                    className={`text-left p-5 rounded-2xl shadow-sm border transition-colors ${
                        isThisMonthActive ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-200' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                >
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <Calendar size={14} /> Questo mese
                    </div>
                    <div className="text-2xl font-black text-indigo-600">{formatInvoiceAmount(stats.thisMonthAmount)}</div>
                    <p className="text-xs text-slate-400 mt-1">{stats.thisMonthCount} rate</p>
                </button>
                <button
                    type="button"
                    onClick={() => applyStatusFilter('NEXT_MONTH')}
                    className={`text-left p-5 rounded-2xl shadow-sm border transition-colors ${
                        isNextMonthActive ? 'border-violet-600 bg-violet-50 ring-2 ring-violet-200' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                >
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <Calendar size={14} /> {nextMonthLabel}
                    </div>
                    <div className="text-2xl font-black text-violet-600">{formatInvoiceAmount(stats.nextMonthAmount)}</div>
                    <p className="text-xs text-slate-400 mt-1">{stats.nextMonthCount} rate · Prossimo mese</p>
                </button>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                    <button
                        type="button"
                        onClick={() => applyStatusFilter('UNPAID')}
                        className={`w-full text-left transition-colors rounded-xl -m-1 p-1 ${
                            isUnpaidActive ? 'ring-2 ring-rose-300' : 'hover:bg-slate-50'
                        }`}
                    >
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <CreditCard size={14} /> Totale da pagare
                        </div>
                        <div className="text-2xl font-black text-rose-600">{formatInvoiceAmount(stats.totalUnpaid)}</div>
                        <p className="text-xs text-slate-400 mt-1">{stats.unpaidCount} rate aperte</p>
                    </button>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                    <button
                        type="button"
                        onClick={() => applyStatusFilter('OVERDUE')}
                        className={`w-full text-left transition-colors rounded-xl -m-1 p-1 ${
                            isOverdueActive ? 'ring-2 ring-orange-300' : 'hover:bg-slate-50'
                        }`}
                    >
                        <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <AlertTriangle size={14} /> Scadute
                        </div>
                        <div className="text-2xl font-black text-orange-600">{stats.overdueCount}</div>
                        <p className="text-xs text-slate-400 mt-1">{formatInvoiceAmount(stats.overdueAmount)}</p>
                    </button>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <CheckCircle size={14} /> Già saldato
                    </div>
                    <div className="text-2xl font-black text-emerald-600">{formatInvoiceAmount(stats.totalPaid)}</div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-3 gap-2">
                    <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Prossime uscite per mese</h3>
                    <p className="text-xs text-slate-500">Clicca un mese per filtrare e generare il report PDF</p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {monthlyOutlook.map((bucket, index) => {
                        const isActive = activeMonthRef === bucket.monthRef;
                        const isCurrent = index === 0;
                        return (
                            <button
                                key={bucket.monthRef}
                                type="button"
                                onClick={() => applyMonthOutlook(bucket.monthRef, index)}
                                className={`text-left p-4 rounded-xl border transition-colors ${
                                    isActive
                                        ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                                        : isCurrent
                                            ? 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50'
                                            : 'border-slate-200 bg-white hover:bg-slate-50'
                                }`}
                            >
                                <p className={`text-xs font-bold uppercase tracking-wide ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                                    {isCurrent ? 'In corso' : 'In arrivo'}
                                </p>
                                <p className={`font-bold mt-1 capitalize ${isActive ? 'text-white' : 'text-slate-900'}`}>{bucket.label}</p>
                                <p className={`text-xl font-black mt-2 ${isActive ? 'text-white' : 'text-slate-900'}`}>
                                    {formatInvoiceAmount(bucket.amount)}
                                </p>
                                <p className={`text-xs mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                                    {bucket.count} rate da pagare
                                </p>
                            </button>
                        );
                    })}
                </div>
            </div>

            {thisMonthRows.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Rate di {monthLabel}</h3>
                        <button onClick={() => applyStatusFilter('THIS_MONTH')} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                            Vedi tutte <ChevronRight size={14} />
                        </button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto pb-1">
                        {thisMonthRows.slice(0, 6).map((row) => (
                            <button
                                key={row.paymentId}
                                onClick={() => openEdit(row)}
                                className="shrink-0 min-w-[190px] text-left p-3 rounded-xl border border-indigo-100 bg-indigo-50/40 hover:bg-indigo-50 transition-colors"
                            >
                                <p className="font-bold text-slate-900 truncate">{row.supplierName}</p>
                                <p className="text-xs text-slate-500 truncate">{row.invoiceNumber} · {row.label}</p>
                                <div className="flex items-center justify-between mt-2">
                                    <span className="text-xs text-slate-500">{formatInvoiceDate(row.dueDate)}</span>
                                    <span className="text-sm font-black text-slate-900">{formatInvoiceAmount(row.amount)}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col gap-3 bg-slate-50">
                    <div className="flex flex-col lg:flex-row gap-3">
                        <FormField icon={Search} className="search-field flex-1">
                            <FieldInput
                                hasIconLeft
                                placeholder="Cerca fornitore, fattura, rata..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </FormField>
                        <div className="flex flex-wrap gap-2">
                            <select
                                value={supplierFilter}
                                onChange={(e) => setSupplierFilter(e.target.value)}
                                className="px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white min-w-[160px]"
                            >
                                <option value="">Tutti i fornitori</option>
                                {supplierOptions.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                            <input type="date" value={dueFrom} onChange={(e) => handleDueFromChange(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white" title="Scadenza da" />
                            <input type="date" value={dueTo} onChange={(e) => handleDueToChange(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white" title="Scadenza a" />
                            <div className="flex items-center gap-1">
                                <select
                                    value={sortKey}
                                    onChange={(e) => setSortKey(e.target.value as SupplierInvoiceSortKey)}
                                    className="px-3 py-2 text-sm font-medium border border-slate-200 rounded-lg bg-white"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>Ordina: {opt.label}</option>
                                    ))}
                                </select>
                                <button onClick={toggleSortDir} className="p-2 border border-slate-200 rounded-lg bg-white text-slate-600 hover:bg-slate-50" title={sortDir === 'asc' ? 'Crescente' : 'Decrescente'}>
                                    <ArrowUpDown size={16} />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="hidden sm:flex bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm shadow-slate-100 w-fit">
                        {STATUS_OPTIONS.map((tab) => (
                            <button
                                key={tab.value}
                                onClick={() => applyStatusFilter(tab.value)}
                                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${statusFilter === tab.value && !(tab.value === 'UNPAID' && (dueFrom || dueTo)) ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-600 hover:bg-blue-50 border-l border-slate-200"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                    <div className="sm:hidden w-full">
                        <MobileFilterChips<SupplierInvoiceStatusFilter> options={STATUS_OPTIONS} value={statusFilter} onChange={applyStatusFilter} />
                    </div>
                </div>

                {isLoading ? (
                    <InvoiceSkeleton />
                ) : (
                    <>
                        <div className="md:hidden divide-y divide-slate-100">
                            {filteredRows.map((row) => (
                                <div key={row.paymentId} className="p-4 active:bg-slate-50" onClick={() => openEdit(row)} role="button" tabIndex={0}>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-900">{row.supplierName}</p>
                                            <p className="text-sm text-slate-500">{row.invoiceNumber} · {row.label}</p>
                                            {row.totalInstallments > 1 && (
                                                <p className="text-[10px] text-slate-400 mt-0.5">Rata {row.installmentIndex}/{row.totalInstallments}</p>
                                            )}
                                        </div>
                                        {renderStatusBadge(row)}
                                    </div>
                                    <div className="flex items-center justify-between mt-3">
                                        <span className="text-xs text-slate-500 flex items-center gap-1">
                                            <Calendar size={12} /> {formatInvoiceDate(row.dueDate)}
                                        </span>
                                        <span className="text-lg font-black text-slate-900">{formatInvoiceAmount(row.amount)}</span>
                                    </div>
                                    <div className="flex gap-2 mt-3">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); markPaymentToggle(row); }}
                                            className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold min-h-[44px]"
                                        >
                                            {row.isPaid ? 'Segna non pagata' : 'Segna pagata'}
                                        </button>
                                        <button type="button" onClick={(e) => { e.stopPropagation(); openDuplicate(row); }} className="px-4 py-2.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold min-h-[44px]">
                                            <Copy size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {filteredRows.length === 0 && <div className="p-12 text-center text-slate-500">Nessuna rata trovata.</div>}
                        </div>

                        <div className="hidden md:block">
                            <DataTable flat>
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                                        <th className="p-4">Stato</th>
                                        <th className="p-4">Scadenza</th>
                                        <th className="p-4">Rata</th>
                                        <th className="p-4">Fornitore</th>
                                        <th className="p-4">Fattura</th>
                                        <th className="p-4 text-right">Importo</th>
                                        <th className="p-4 text-right">Azioni</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredRows.map((row) => {
                                        const overdue = isPaymentOverdue(row);
                                        const dueSoon = isPaymentDueSoon(row);
                                        const thisMonth = isPaymentDueThisMonth(row);
                                        return (
                                            <tr key={row.paymentId} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => openEdit(row)}>
                                                <td className="p-4" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        onClick={() => markPaymentToggle(row)}
                                                        className={`flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors ${row.isPaid ? 'bg-emerald-500 border-emerald-500 text-white' : overdue ? 'border-red-300 hover:bg-red-50' : thisMonth ? 'border-indigo-300 hover:bg-indigo-50' : dueSoon ? 'border-amber-300 hover:bg-amber-50' : 'border-slate-300 hover:bg-slate-100'}`}
                                                    >
                                                        <CheckCircle size={16} className={row.isPaid ? 'text-white' : 'text-transparent'} />
                                                    </button>
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        <Calendar size={14} className={overdue ? 'text-red-500' : thisMonth ? 'text-indigo-500' : dueSoon ? 'text-amber-500' : 'text-slate-400'} />
                                                        <span className={`font-mono text-sm ${overdue ? 'text-red-600 font-bold' : thisMonth ? 'text-indigo-700 font-bold' : 'text-slate-700'}`}>
                                                            {formatInvoiceDate(row.dueDate)}
                                                        </span>
                                                    </div>
                                                    {!row.isPaid && thisMonth && <div className="text-[10px] text-indigo-600 font-bold uppercase mt-1">Questo mese</div>}
                                                </td>
                                                <td className="p-4">
                                                    <div className="text-sm font-bold text-slate-800">{row.label}</div>
                                                    {row.totalInstallments > 1 && <div className="text-[10px] text-slate-400">{row.installmentIndex}/{row.totalInstallments}</div>}
                                                </td>
                                                <td className="p-4"><div className="font-bold text-slate-900">{row.supplierName}</div></td>
                                                <td className="p-4">
                                                    <div className="text-sm text-slate-700 font-medium">{row.invoiceNumber}</div>
                                                    {row.notes && <div className="text-xs text-slate-500 truncate max-w-xs">{row.notes}</div>}
                                                </td>
                                                <td className="p-4 text-right">
                                                    <div className={`font-bold text-lg ${row.isPaid ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                                                        {formatInvoiceAmount(row.amount)}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button onClick={() => openDuplicate(row)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Duplica fattura">
                                                            <Copy size={16} />
                                                        </button>
                                                        <button onClick={() => handleDeleteInvoice(row.invoiceId)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Elimina fattura">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {filteredRows.length === 0 && (
                                        <tr><td colSpan={7} className="p-12 text-center text-slate-500">Nessuna rata trovata.</td></tr>
                                    )}
                                </tbody>
                            </DataTable>
                        </div>
                    </>
                )}
            </div>

            {isNewSupplierModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-lg shadow-xl flex flex-col overflow-hidden rounded-2xl relative">
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-slate-900">Nuovo Fornitore</h3>
                            <button onClick={() => setIsNewSupplierModalOpen(false)} className="p-2 hover:bg-slate-100 text-slate-400 rounded-full"><X size={20} /></button>
                        </div>
                        <div className="p-6 space-y-4 bg-slate-50">
                            <input type="text" className="w-full border border-slate-200 p-3 rounded-xl bg-white text-sm" value={newSupplierForm.name || ''} onChange={(e) => setNewSupplierForm({ ...newSupplierForm, name: e.target.value })} placeholder="Nome fornitore *" />
                            <input type="email" className="w-full border border-slate-200 p-3 rounded-xl bg-white text-sm" value={newSupplierForm.orderEmail || ''} onChange={(e) => setNewSupplierForm({ ...newSupplierForm, orderEmail: e.target.value })} placeholder="Email ordini" />
                        </div>
                        <div className="p-6 bg-white border-t border-slate-100 flex gap-3">
                            <button onClick={() => setIsNewSupplierModalOpen(false)} className="flex-1 px-6 py-3 text-sm font-bold text-slate-600 border border-slate-200 rounded-xl">Annulla</button>
                            <button onClick={handleCreateSupplier} className="flex-1 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl flex items-center justify-center gap-2"><Plus size={18} /> Salva</button>
                        </div>
                    </div>
                </div>
            )}

            {isFormOpen && (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
                    <div className={`bg-white rounded-2xl w-full shadow-2xl overflow-hidden flex flex-col transition-all ${
                        showDocumentPanel ? 'max-w-[98vw] h-[96vh]' : 'max-w-3xl max-h-[92vh]'
                    }`}>
                        <div className="flex justify-between items-center px-4 sm:px-6 py-3 border-b border-slate-100 shrink-0 gap-3">
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <CreditCard size={20} className="text-slate-400 shrink-0" />
                                    {editingInvoice ? 'Modifica fattura e rate' : 'Nuova scadenza fornitore'}
                                </h3>
                                {!showDocumentPanel && (
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Incolla importi come 1.785,12 — apri &quot;Cerca documento&quot; se ti serve la fattura sotto mano
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowDocumentPanel((v) => !v)}
                                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold border transition-colors ${
                                        showDocumentPanel
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    <FileSearch size={16} />
                                    {showDocumentPanel ? 'Nascondi documento' : 'Cerca documento'}
                                </button>
                                <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:bg-slate-100 p-1.5 rounded-lg"><X size={20} /></button>
                            </div>
                        </div>

                        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                            {showDocumentPanel && (
                                <div className="shrink-0 h-[min(42vh,380px)] overflow-hidden border-b border-slate-200 bg-white isolate">
                                    <InvoiceVaultDocumentPanel
                                        key={`${editingInvoice?.id || 'new'}-${formData.supplierId || 'none'}-${showDocumentPanel ? 'open' : 'closed'}`}
                                        selectedDocuments={invoiceDocuments}
                                        activeDoc={activeDocument}
                                        onSelectedDocumentsChange={setInvoiceDocuments}
                                        onActiveDocChange={setActiveDocument}
                                        supplierId={formData.supplierId || undefined}
                                    />
                                </div>
                            )}

                            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 bg-white relative z-10">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                                        Fornitore
                                        <button onClick={() => setIsNewSupplierModalOpen(true)} className="text-blue-600 normal-case tracking-normal">+ Nuovo</button>
                                    </label>
                                    <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium" value={formData.supplierId} onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}>
                                        <option value="">Seleziona fornitore...</option>
                                        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">N. fattura / riferimento</label>
                                    <input type="text" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium" value={formData.invoiceNumber} onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><Euro size={14} /> Importo totale fattura</label>
                                <div className="relative max-w-sm">
                                    <span className="absolute left-4 top-[13px] text-slate-400 font-bold z-10 pointer-events-none">€</span>
                                    <ItalianAmountInput
                                        value={formData.amount}
                                        onChange={(amount) => setFormData({ ...formData, amount })}
                                        inputClassName="w-full p-3 pl-10 bg-slate-50 border border-slate-200 rounded-xl text-xl font-black text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none"
                                    />
                                </div>
                            </div>

                            <PaymentPlanEditor
                                totalAmount={formData.amount}
                                invoiceDate={invoiceDate}
                                paymentPlan={paymentPlan}
                                paymentRows={paymentRows}
                                onPlanChange={setPaymentPlan}
                                onInvoiceDateChange={setInvoiceDate}
                                onRowsChange={setPaymentRows}
                                onAddRow={addPaymentRow}
                                onRemoveRow={removePaymentRow}
                            />

                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Note interne</label>
                                <textarea className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm min-h-[80px]" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="IBAN, modalità di pagamento..." />
                            </div>
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
                            <button onClick={() => setIsFormOpen(false)} className="px-5 py-2.5 font-bold text-slate-600 hover:bg-slate-200 rounded-xl text-sm">Annulla</button>
                            <button onClick={handleSave} className="px-6 py-2.5 font-bold text-white bg-slate-900 hover:bg-black rounded-xl flex items-center gap-2 text-sm">
                                <Save size={18} /> {editingInvoice ? 'Aggiorna fattura' : 'Salva fattura e rate'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SupplierPaymentReportModal
                open={showReportModal}
                onClose={() => setShowReportModal(false)}
                rows={filteredRows}
                allRows={allPaymentRows}
                stats={stats}
                statusFilter={statusFilter}
                supplierName={selectedSupplierName}
                dueFrom={dueFrom}
                dueTo={dueTo}
                searchTerm={searchTerm}
            />
        </div>
    );
};
