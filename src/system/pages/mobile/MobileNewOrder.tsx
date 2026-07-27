
import React, { useState, useEffect } from 'react';
import { Client, Order, OrderItem, Product, DeliveryInfo, PaymentInfo, PaymentTransaction } from '@cms/types';
import { Search, ShoppingCart, Truck, ArrowLeft, User, Building2, Package, Wallet, Banknote, CreditCard as CreditCardIcon, Landmark, AlertCircle, Trash2, Check, ArrowRight, Printer, Percent, BadgeEuro, Calendar, Plus, Minus, Wand2, MapPin, PackagePlus, X, Tag, Layers, Euro, AlertTriangle, History } from 'lucide-react';
import { CalculatorModal } from '@cms/components/CalculatorModal';
import { CalculatorApplyPayload } from '@cms/utils/showroomCalculators';
import { calculateCF } from '@cms/utils/taxIdCalculator';
import { formatItalianPhoneNumber } from '@cms/utils/phoneUtils';
import { matchesClientSearch } from '@cms/utils/entitySearch';
import { AddressAutocomplete } from '@cms/components/AddressAutocomplete';
import { mergeAddressFields } from '@cms/utils/addressSearch';
import { api } from '@cms/services/api';
import { calculateOrderTotals, calculateItemLineTotal, truncateCents, isDraftQuantityValue } from '@cms/utils/orderUtils';
import { parseItalianDecimal } from '@cms/utils/italianNumbers';
import { useListReorder } from '@cms/hooks/useListReorder';
import { MobilePageHeader, MobileStepProgress, MobileBottomBar, MobilePrimaryButton, MobileEmptyState } from '@cms/components/mobile/mobileOrderUi';
import { MobileScreen, scrollAppToTop } from '@cms/components/mobile/mobileAppShell';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';
import { MobileCartItemCard } from '@cms/components/mobile/MobileCartItemCard';
import { MobileProductSearch } from '@cms/components/mobile/MobileProductSearch';
import { MaterialCategorySelect } from '@cms/components/MaterialCategorySelect';
import { useMaterialCategories } from '@cms/hooks/useMaterialCategories';
import { categoryUsesSqm, defaultPriceTypeForCategory } from '@cms/utils/materialCategories';
import { getOrderStockLimit, isUnlimitedOrderStock } from '@cms/utils/productSet';
import { isSqmUnit } from '@cms/utils/palletUtils';
import {
    buildClientPriceHistoryIndex,
    ClientPriceHistoryIndex,
    ClientPriceSuggestion,
    isSuggestablePriceType,
    lookupFromPriceHistoryIndex,
} from '@cms/utils/clientPriceHistory';

interface NewOrderProps {
    clients: Client[];
    products: Product[];
    existingOrders: Order[]; // Passed from App to calculate next ID
    onCreateOrder: (order: Order) => void;
    onAddProduct: (product: Product) => void; // Callback to add product to global inventory
    onCancel: () => void;
    setClients: React.Dispatch<React.SetStateAction<Client[]>>;
    initialItems?: { productId: string; quantityBoxes: number; quantitySqm: number }[];
    orderToEdit?: Order;
}

interface CartItem extends OrderItem {
    inputMode: 'SQM' | 'BOXES' | 'MANUAL';
    inputValue: number | string;
    priceHistoryHint?: ClientPriceSuggestion;
    listPriceAtAdd?: number;
}

type StartMode = 'CLIENT' | 'ITEMS';
type StepContent = 'CLIENT' | 'ITEMS' | 'DELIVERY' | 'PAYMENT';

const STEPS_CLIENT_FIRST = [
    { id: 1, label: 'Cliente' },
    { id: 2, label: 'Articoli' },
    { id: 3, label: 'Consegna' },
    { id: 4, label: 'Pagamento' }
];

const STEPS_ITEMS_FIRST = [
    { id: 1, label: 'Articoli' },
    { id: 2, label: 'Cliente' },
    { id: 3, label: 'Consegna' },
    { id: 4, label: 'Pagamento' }
];

const getStepSequence = (mode: StartMode): StepContent[] =>
    mode === 'ITEMS'
        ? ['ITEMS', 'CLIENT', 'DELIVERY', 'PAYMENT']
        : ['CLIENT', 'ITEMS', 'DELIVERY', 'PAYMENT'];

const getStepLabels = (mode: StartMode) =>
    mode === 'ITEMS' ? STEPS_ITEMS_FIRST : STEPS_CLIENT_FIRST;
const mobileInputClass =
    'w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-900 bg-white min-h-[48px] outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20';

const mobileLabelClass = 'text-xs font-bold text-slate-500 uppercase tracking-wide';

export const MobileNewOrder: React.FC<NewOrderProps> = ({ clients, products, existingOrders, onCreateOrder, onAddProduct, onCancel, setClients, initialItems, orderToEdit }) => {
    const { categories: materialCategories, defaultSlug: defaultCategorySlug } = useMaterialCategories();
    const [startMode, setStartMode] = useState<StartMode | null>(orderToEdit ? 'CLIENT' : null);
    const [step, setStep] = useState(1);
    const currentStepContent: StepContent | null = startMode ? getStepSequence(startMode)[step - 1] : null;
    const stepLabels = startMode ? getStepLabels(startMode) : STEPS_CLIENT_FIRST;
    const [errors, setErrors] = useState<Record<string, string>>({});

    // DATA STATES
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);
    const [cart, setCart] = useState<CartItem[]>([]);
    const cartReorder = useListReorder({ items: cart, onReorder: setCart });
    const [clientPriceHistory, setClientPriceHistory] = useState<ClientPriceHistoryIndex>({});
    const [historyAppliedBanner, setHistoryAppliedBanner] = useState(0);

    // Funzione per ottenere il prossimo NO CODE
    const getNextNoCode = (): string => {
        const noCodeProducts = products.filter(p => p.code && p.code.startsWith('NO CODE'));
        if (noCodeProducts.length === 0) return 'NO CODE-01';

        const numbers = noCodeProducts.map(p => {
            const match = p.code.match(/NO CODE-(\d+)/);
            return match ? parseInt(match[1], 10) : 0;
        });

        const maxNum = Math.max(...numbers);
        const nextNum = maxNum + 1;
        return `NO CODE-${String(nextNum).padStart(2, '0')}`;
    };

    // NEW PRODUCT MANUAL MODAL
    const [showProductModal, setShowProductModal] = useState(false);
    useBodyScrollLock(showProductModal);
    const [showCalculator, setShowCalculator] = useState(false);
    const [calculatorCartIndex, setCalculatorCartIndex] = useState<number | null>(null);
    const [manualProduct, setManualProduct] = useState<Partial<Product>>({
        code: '',
        description: '',
        category: defaultCategorySlug,
        format: '',
        m2PerBox: 1, // Default safe
        priceGross: 0,
        totalSquareMeters: undefined,
        totalBoxes: undefined,
        isND: false
    });

    const [delivery, setDelivery] = useState<DeliveryInfo>({
        method: 'PICKUP',
        date: '',
        address: '',
        city: '',
        zip: '',
        province: '',
        notes: '',
        price: 0
    });

    const [payment, setPayment] = useState<Partial<PaymentInfo>>({
        method: 'BANK_TRANSFER',
        deposit: 0,
        manualTotalInput: 0,
        taxMode: 'INCLUDED',
        discountPercent: 0,
        discountFixed: 0,
        vatRate: 22,
        roundUpTotal: false,
        notes: ''
    });
    
    // Support state to allow typing decimals without bugging out React number input
    const [manualTotalStr, setManualTotalStr] = useState<string>('');
    const [depositStr, setDepositStr] = useState<string>('');

    const [hideTotals, setHideTotals] = useState(false);

    // UI STATES
    const [clientSearch, setClientSearch] = useState('');
    const [isCreatingClient, setIsCreatingClient] = useState(true);

    // NEW CLIENT FORM STATE
    const [newClientData, setNewClientData] = useState<Partial<Client>>({
        type: 'PRIVATE',
        gender: 'M',
        city: '',
        birthPlace: 'LEINI',
        phone: '',
        email: '',
        taxId: ''
    });

    const [itemSearch, setItemSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

    // Load initial items from pre-orders (warehouse notifications)
    useEffect(() => {
        if (initialItems && initialItems.length > 0) {
            const newCartItems: CartItem[] = initialItems.map<CartItem | null>(item => {
                const product = products.find(p => p.id === item.productId);
                if (!product) return null;

                const usesSqm = isSqmUnit(product.unitType);
                const m2 = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
                let quantitySqm = Number(item.quantitySqm || 0);
                let quantityBoxes = Number(item.quantityBoxes || 0);

                if (usesSqm) {
                    if (quantitySqm <= 0 && quantityBoxes > 0) quantitySqm = quantityBoxes * m2;
                    if (quantityBoxes <= 0 && quantitySqm > 0) quantityBoxes = Math.ceil(quantitySqm / m2);
                } else {
                    if (quantityBoxes <= 0 && quantitySqm > 0) quantityBoxes = Math.ceil(quantitySqm / m2);
                    quantitySqm = 0;
                }

                const totalPrice = usesSqm
                    ? quantitySqm * product.priceGross
                    : quantityBoxes * product.priceGross;

                return {
                    productId: item.productId,
                    productCode: product.code,
                    description: product.description,
                    format: product.format,
                    quantityBoxes,
                    quantitySqm,
                    billingSqm: quantitySqm,
                    unitPrice: product.priceGross,
                    totalPrice,
                    inputMode: usesSqm ? 'SQM' as const : 'BOXES' as const,
                    inputValue: usesSqm ? quantitySqm : quantityBoxes,
                };
            }).filter((item): item is CartItem => item !== null);

            setCart(newCartItems);
            setStartMode('ITEMS');
            setStep(1);
            scrollAppToTop();
        }
    }, [initialItems, products]);

    // --- CALCULATIONS ---
    const cartTotal = cart.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const [forceManualTotal, setForceManualTotal] = useState(false);

    // EFFECT to initialize state from orderToEdit
    useEffect(() => {
        if (orderToEdit) {
            const client = clients.find(c => c.id === orderToEdit.clientId) || null;
            setSelectedClient(client);

            const restoredCart = orderToEdit.items.map(item => {
                const product = products.find(p => p.id === item.productId);
                let inputMode: 'SQM' | 'BOXES' | 'MANUAL' = 'BOXES';
                let inputValue: string | number = item.quantityBoxes;

                if (product && categoryUsesSqm(product.category, materialCategories) && item.priceType === 'MQ') {
                    inputMode = 'SQM';
                    inputValue = item.billingSqm ?? (typeof item.quantitySqm === 'number' ? item.quantitySqm : (parseFloat(item.quantitySqm as any) || 0));
                }

                if (item.priceType === 'MANUAL') {
                    inputMode = 'MANUAL';
                    inputValue = 1;
                }

                return { ...item, inputMode, inputValue };
            });
            setCart(restoredCart);
            setDelivery(orderToEdit.delivery);
            setPayment(orderToEdit.payment);
            setHideTotals(orderToEdit.hideTotals || false);
            setStartMode('CLIENT');
            if (orderToEdit.payment?.manualTotalInput && orderToEdit.payment.manualTotalInput > 0) {
                setForceManualTotal(true);
                setManualTotalStr(String(orderToEdit.payment.manualTotalInput));
            }
            if (orderToEdit.payment?.deposit && orderToEdit.payment.deposit > 0) {
                setDepositStr(String(orderToEdit.payment.deposit));
            }
        }
    }, [orderToEdit, clients, products]);
    
    // Parse the string value, if invalid or empty fall back to cartTotal
    const parsedManualTotal = parseFloat(manualTotalStr.replace(',', '.'));
    const isManualOverride = forceManualTotal && !isNaN(parsedManualTotal) && parsedManualTotal > 0;
    const rawInput = isManualOverride ? parsedManualTotal : cartTotal;
    
    // Auto-update the payment state for the payload but keep UI bound to manualTotalStr
    const activeManualInput = isManualOverride ? parsedManualTotal : 0;
    
    const { 
        baseGrossTotal, 
        totalDiscount, 
        subtotalAmount, 
        shippingCost, 
        taxableAmount, 
        vatAmount, 
        finalTotalAmount 
    } = calculateOrderTotals({ items: cart, payment, delivery }, {
        taxMode: payment.taxMode,
        discountPercent: payment.discountPercent,
        discountFixed: payment.discountFixed,
        shippingAmount: delivery.price
    });
    
    // We override calculations if forceManualTotal is true
    const effectiveBaseGrossTotal = isManualOverride && payment.taxMode === 'EXCLUDED' ? rawInput * 1.22 : (isManualOverride ? rawInput : baseGrossTotal);
    // Taglia centesimi sul lordo PRIMA di applicare sconti (160,16 → 160, poi -10€ = 150)
    const workingBaseGrossTotal = truncateCents(effectiveBaseGrossTotal, !!payment.roundUpTotal);
    const effectiveDiscountPercentVal = (workingBaseGrossTotal * (payment.discountPercent || 0)) / 100;
    const effectiveTotalDiscount = effectiveDiscountPercentVal + (payment.discountFixed || 0);
    const effectiveSubtotalAmount = Math.max(0, workingBaseGrossTotal - effectiveTotalDiscount);
    const rawFinalTotalAmount = effectiveSubtotalAmount + shippingCost;
    const effectiveFinalTotalAmount = truncateCents(rawFinalTotalAmount, !!payment.roundUpTotal);
    const effectiveTaxableAmount = effectiveFinalTotalAmount / 1.22;
    const effectiveVatAmount = effectiveFinalTotalAmount - effectiveTaxableAmount;

    const parsedDeposit = parseFloat((depositStr || String(payment.deposit || 0)).replace(',', '.'));
    const activeDeposit = !isNaN(parsedDeposit) && parsedDeposit >= 0 ? parsedDeposit : 0;
    const remainingBalance = Math.max(0, effectiveFinalTotalAmount - activeDeposit);
    const hasTbdOnlyPricing = cart.length > 0 && cart.every(item => item.priceType === 'TBD' || item.priceType === 'OMAGGIO');
    const canSaveDraft = cart.length > 0;
    const canSaveOrder = effectiveFinalTotalAmount > 0 || hasTbdOnlyPricing;

    const resolvePriceSuggestion = (
        productCode: string,
        productId: string,
        priceType: string,
        targetSqm?: number,
        targetBoxes?: number,
    ): ClientPriceSuggestion | null => {
        if (!selectedClient) return null;
        return lookupFromPriceHistoryIndex(
            clientPriceHistory,
            productCode,
            priceType,
            existingOrders,
            {
                clientId: selectedClient.id,
                productId,
                targetSqm,
                targetBoxes,
                excludeOrderId: orderToEdit?.id,
            },
        );
    };

    const applySuggestionToItem = (
        item: CartItem,
        suggestion: ClientPriceSuggestion,
    ): CartItem => {
        const updated = {
            ...item,
            unitPrice: suggestion.unitPrice,
            priceHistoryHint: suggestion,
        };
        updated.totalPrice = calculateItemLineTotal(updated);
        return updated;
    };

    useEffect(() => {
        if (!selectedClient?.id) {
            setClientPriceHistory({});
            return;
        }

        const fallback = buildClientPriceHistoryIndex(
            existingOrders,
            selectedClient.id,
            orderToEdit?.id,
        );
        setClientPriceHistory(fallback);

        let cancelled = false;
        api.getClientPriceHistory(selectedClient.id)
            .then((remote) => {
                if (!cancelled) setClientPriceHistory({ ...fallback, ...remote });
            })
            .catch(() => { /* keep fallback */ });

        return () => { cancelled = true; };
    }, [selectedClient?.id, orderToEdit?.id, existingOrders]);

    useEffect(() => {
        if (!selectedClient?.id || Object.keys(clientPriceHistory).length === 0) return;

        let applied = 0;
        setCart((prev) =>
            prev.map((item) => {
                if (!isSuggestablePriceType(item.priceType)) return item;
                const listPrice = item.listPriceAtAdd ?? products.find((p) => p.id === item.productId)?.priceGross ?? item.unitPrice;
                if (Math.abs((item.unitPrice || 0) - listPrice) > 0.01) return item;

                const suggestion = resolvePriceSuggestion(
                    item.productCode,
                    item.productId,
                    item.priceType || 'MQ',
                    item.billingSqm ?? item.quantitySqm,
                    item.quantityBoxes,
                );
                if (!suggestion || Math.abs(suggestion.unitPrice - (item.unitPrice || 0)) <= 0.01) return item;

                applied += 1;
                return applySuggestionToItem(item, suggestion);
            }),
        );
        if (applied > 0) setHistoryAppliedBanner(applied);
    }, [selectedClient?.id, clientPriceHistory]);

    // --- CF GENERATOR ---
    const handleGenerateCF = () => {
        if (!newClientData.name || !newClientData.surname || !newClientData.birthDate || !newClientData.gender || !newClientData.birthPlace) {
            alert("Inserisci Nome, Cognome, Data di Nascita, Luogo di Nascita e Sesso per calcolare il CF.");
            return;
        }
        const cf = calculateCF(
            newClientData.name,
            newClientData.surname,
            newClientData.birthDate,
            newClientData.gender,
            newClientData.birthPlace
        );

        if (cf.includes('XXXX')) {
            alert("Città non trovata nel database interno. Inserisci il codice manualmente o prova una città principale.");
        }
        setNewClientData(prev => ({ ...prev, taxId: cf }));
    };

    // --- VALIDATION LOGIC ---
    const validateStep = (currentStep: number): boolean => {
        const newErrors: Record<string, string> = {};
        let isValid = true;
        const content = startMode ? getStepSequence(startMode)[currentStep - 1] : 'CLIENT';

        if (content === 'CLIENT') {
            if (!selectedClient && !isCreatingClient) {
                newErrors['client'] = 'Seleziona un cliente esistente o creane uno nuovo.';
                isValid = false;
            }
            if (isCreatingClient) {
                if (!newClientData.name) { newErrors['newClientName'] = 'Nome obbligatorio'; isValid = false; }
                if (newClientData.type === 'PRIVATE' && !newClientData.surname) { newErrors['newClientSurname'] = 'Cognome obbligatorio'; isValid = false; }
                if (!newClientData.address) { newErrors['newClientAddress'] = 'Indirizzo obbligatorio'; isValid = false; }
            }
        }

        if (content === 'ITEMS') {
            if (cart.length === 0) {
                newErrors['cart'] = 'Il carrello non può essere vuoto.';
                isValid = false;
            }
            cart.forEach((item, idx) => {
                const prod = products.find(p => p.id === item.productId);

                if (item.quantityBoxes <= 0) {
                    newErrors[`item_${idx}`] = 'Quantità non valida';
                    isValid = false;
                }

                if (prod) {
                    const stockLimit = getOrderStockLimit(prod, products);
                    if (stockLimit > 0 && item.quantityBoxes > stockLimit) {
                    newErrors[`item_${idx}`] = `Max ${stockLimit} colli disponibili`;
                    isValid = false;
                    }
                }
            });
        }

        if (content === 'DELIVERY') {
            if (delivery.method === 'DELIVERY') {
                if (!delivery.address) { newErrors['address'] = 'Indirizzo richiesto'; isValid = false; }
                if (!delivery.city) { newErrors['city'] = 'Città richiesta'; isValid = false; }
                if (!delivery.date) { newErrors['date'] = 'Data richiesta'; isValid = false; }
            }
        }

        if (content === 'PAYMENT') {
            if (effectiveFinalTotalAmount < 0) { newErrors['total'] = 'Il totale ordine non può essere negativo.'; isValid = false; }
            if (activeDeposit < 0) { newErrors['deposit'] = 'L\'acconto non può essere negativo.'; isValid = false; }
            if (activeDeposit > effectiveFinalTotalAmount && effectiveFinalTotalAmount > 0) {
                newErrors['deposit'] = 'L\'acconto non può superare il totale ordine.';
                isValid = false;
            }
            if (!canSaveOrder && !canSaveDraft) {
                newErrors['total'] = 'Aggiungi almeno una riga d\'ordine.';
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleNext = async () => {
        if (validateStep(step)) {
            if (currentStepContent === 'CLIENT' && isCreatingClient) {
                await handleCreateClientAndProceed();
            } else {
                setStep(s => s + 1);
                scrollAppToTop();
            }
        }
    };

    // --- ACTIONS ---

    const handleCreateClientAndProceed = async () => {
        // CHECK FOR DUPLICATES
        const duplicate = clients.find(c => {
            const nameMatch = c.name.toLowerCase().trim() === (newClientData.name || '').toLowerCase().trim();
            if (c.type === 'COMPANY' && newClientData.type === 'COMPANY') return nameMatch;
            if (c.type === 'PRIVATE' && newClientData.type === 'PRIVATE') {
                const surnameMatch = c.surname?.toLowerCase().trim() === (newClientData.surname || '').toLowerCase().trim();
                return nameMatch && surnameMatch;
            }
            return false;
        });

        if (duplicate) {
            const confirmMsg = newClientData.type === 'COMPANY'
                ? `Attenzione: L'azienda "${newClientData.name}" esiste già nel sistema.\nVuoi creare un duplicato?`
                : `Attenzione: Il cliente "${newClientData.name} ${newClientData.surname}" esiste già nel sistema.\nVuoi creare un duplicato?`;

            if (!window.confirm(confirmMsg)) {
                return;
            }
        }

        try {
            const created = await api.createClient({
                type: newClientData.type as any,
                name: newClientData.name,
                surname: newClientData.surname || null,
                email: newClientData.email || null,
                phone: newClientData.phone || null,
                taxId: newClientData.taxId || null,
                vatNumber: newClientData.vatNumber || null,
                address: newClientData.address,
                city: newClientData.city,
                zip: newClientData.zip || null,
                province: newClientData.province || null,
                birthDate: newClientData.birthDate,
                birthPlace: newClientData.birthPlace,
                gender: newClientData.gender as any,
            });
            setClients(prev => [...prev, created]);
            setSelectedClient(created);
            setIsCreatingClient(false);
            setStep(s => s + 1);
            scrollAppToTop();
        } catch (err: any) {
            alert(err?.message || 'Errore creazione cliente');
        }
    };

    const handleSaveManualProduct = async () => {
        if (!manualProduct.code || !manualProduct.description) {
            alert("Codice e Descrizione sono obbligatori.");
            return;
        }

        try {
            // 1. Save to database via API
            const savedProduct = await api.createProduct({
                code: manualProduct.code,
                description: manualProduct.description,
                format: manualProduct.format || '',
                category: manualProduct.category || defaultCategorySlug,
                m2PerBox: manualProduct.m2PerBox && manualProduct.m2PerBox > 0 ? manualProduct.m2PerBox : 1,
                priceGross: manualProduct.priceGross || 0,
                priceNet: (manualProduct.priceGross || 0) / 1.22,
                boxesInStock: 0,
                totalSqm: 0,
                totalSquareMeters: manualProduct.totalSquareMeters !== undefined ? manualProduct.totalSquareMeters : undefined,
                totalBoxes: manualProduct.totalBoxes !== undefined ? manualProduct.totalBoxes : undefined,
                isND: manualProduct.isND || false
            });

            // 2. Update global inventory via prop callback
            onAddProduct(savedProduct);

            // 3. Add to Current Cart with the saved product (with real ID from server)
            addToCart(savedProduct);

            // 4. Reset & Close
            setShowProductModal(false);
            setManualProduct({ code: '', description: '', category: defaultCategorySlug, format: '', m2PerBox: 1, priceGross: 0, totalSquareMeters: undefined, totalBoxes: undefined, isND: false });
            setItemSearch('');
        } catch (err: any) {
            alert(err?.message || 'Errore creazione articolo');
        }
    };

    const addToCart = (product: Product) => {
        if (cart.find(i => i.productId === product.id)) {
            setItemSearch('');
            return;
        }
        const safeM2 = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
        const defaultPriceType = defaultPriceTypeForCategory(product.category, materialCategories);
        const listPrice = product.priceGross || 0;
        const suggestion = isSuggestablePriceType(defaultPriceType)
            ? resolvePriceSuggestion(product.code, product.id, defaultPriceType, safeM2, 1)
            : null;
        const unitPrice = suggestion?.unitPrice ?? listPrice;
        const newItem: CartItem = {
            productId: product.id,
            productCode: product.code,
            description: product.description,
            format: product.format,
            quantityBoxes: 1,
            quantitySqm: safeM2,
            unitPrice,
            totalPrice: 0,
            priceType: defaultPriceType,
            hidePrice: false,
            inputMode: 'BOXES',
            inputValue: 1,
            listPriceAtAdd: listPrice,
            priceHistoryHint: suggestion ?? undefined,
        };
        newItem.totalPrice = calculateItemLineTotal(newItem);
        setCart([...cart, newItem]);
        setItemSearch('');
        setErrors(prev => ({ ...prev, cart: '' })); // Clear cart error
    };

    const updateCartItem = (index: number, changes: Partial<CartItem>) => {
        setCart(prev => {
            const newCart = [...prev];
            const item = { ...newCart[index], ...changes };
            const product = products.find(p => p.id === item.productId);
            if (!product) return prev;

            const m2PerBox = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;

            if ('inputValue' in changes && typeof changes.inputValue === 'string' && isDraftQuantityValue(changes.inputValue)) {
                newCart[index] = item;
                return newCart;
            }

            let val = 0;
            if (typeof item.inputValue === 'string') {
                val = parseItalianDecimal(item.inputValue, 4) ?? 0;
            } else {
                val = Number(item.inputValue) || 0;
            }

            if (val < 0) val = 0;

            let calculatedBoxes = 0;
            let calculatedSqm = 0;

            // 1. Calculate ideal boxes based on input
            if (categoryUsesSqm(product.category, materialCategories)) {
                if (item.inputMode === 'SQM') {
                    calculatedBoxes = Math.ceil(val / m2PerBox);
                } else {
                    calculatedBoxes = Math.ceil(val);
                }
            } else {
                calculatedBoxes = Math.ceil(val);
            }

            // 2. STOCK CHECK & CLAMPING
            // Logic: If product has stock > 0, we treat it as limited.
            // If product has stock === 0 (New/Manual), we treat it as infinite/backorder allowed.
            const stockLimit = getOrderStockLimit(product, products);
            if (stockLimit > 0 && calculatedBoxes > stockLimit) {
                calculatedBoxes = stockLimit;

                // Adjust input value to match the clamped limit
                if (item.inputMode === 'SQM') {
                    val = Number((calculatedBoxes * m2PerBox).toFixed(2));
                } else {
                    val = calculatedBoxes;
                }
                item.inputValue = val;

                // NOTE: We rely on the UI to show red text if maxed out
            }

            // 3. Recalculate SQM from final boxes
            if (categoryUsesSqm(product.category, materialCategories)) {
                calculatedSqm = Number((calculatedBoxes * m2PerBox).toFixed(2));
            } else {
                calculatedSqm = calculatedBoxes;
            }

            item.quantityBoxes = calculatedBoxes;
            item.quantitySqm = calculatedSqm;

            // 4. PRICE CALCULATION
            let calculatedTotalPrice = 0;
            const price = Number(item.unitPrice) || 0;
            const billingSqm = item.priceType === 'MQ' && item.inputMode === 'SQM'
                ? val
                : calculatedSqm;
            if (item.priceType === 'MQ') {
                item.billingSqm = billingSqm;
            }
            switch(item.priceType) {
                case 'MQ': calculatedTotalPrice = billingSqm * price; break;
                case 'PZ': // Fall through
                case 'COLLO': calculatedTotalPrice = calculatedBoxes * price; break;
                case 'MANUAL': calculatedTotalPrice = price; break;
                case 'OMAGGIO': calculatedTotalPrice = 0; break;
                case 'TBD': calculatedTotalPrice = 0; break;
                default: calculatedTotalPrice = calculatedSqm * price; break;
            }
            item.totalPrice = calculatedTotalPrice;

            newCart[index] = item;
            return newCart;
        });
    };

    const applyCalculatorToCartItem = (index: number, result: CalculatorApplyPayload) => {
        if (result.mode === 'sqm') {
            setCart((prev) => {
                const newCart = [...prev];
                const item = { ...newCart[index] };
                const product = products.find((p) => p.id === item.productId);
                if (!product) return prev;

                let boxes = result.quantityBoxes ?? 0;
                let actualSqm = result.quantitySqm ?? 0;
                const billingSqm = result.billingSqm ?? 0;
                const stockLimit = getOrderStockLimit(product, products);

                if (stockLimit > 0 && boxes > stockLimit) {
                    const m2PerBox = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
                    boxes = stockLimit;
                    actualSqm = Number((boxes * m2PerBox).toFixed(2));
                }

                item.inputMode = 'SQM';
                item.inputValue = billingSqm;
                item.billingSqm = billingSqm;
                item.quantityBoxes = boxes;
                item.quantitySqm = actualSqm;
                if (result.unitPrice && result.unitPrice > 0) {
                    item.unitPrice = result.unitPrice;
                }
                const price = Number(item.unitPrice) || 0;
                item.totalPrice = item.priceType === 'MQ' ? billingSqm * price : item.totalPrice;
                newCart[index] = item;
                return newCart;
            });
            setShowCalculator(false);
            setCalculatorCartIndex(null);
            return;
        }

        if (result.mode === 'linear') {
            setCart((prev) => {
                const newCart = [...prev];
                const item = { ...newCart[index] };
                const product = products.find((p) => p.id === item.productId);
                if (!product) return prev;

                const billingMl = result.billingMl ?? 0;
                let pieces = result.piecesNeeded ?? 0;
                let actualMl = result.actualMl ?? 0;
                const mlPerBox = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
                const stockLimit = getOrderStockLimit(product, products);

                if (stockLimit > 0 && pieces > stockLimit) {
                    pieces = stockLimit;
                    actualMl = Number((pieces * mlPerBox).toFixed(2));
                }

                item.inputMode = 'SQM';
                item.inputValue = billingMl;
                item.billingSqm = billingMl;
                item.quantityBoxes = pieces;
                item.quantitySqm = actualMl;
                if (result.unitPrice && result.unitPrice > 0) {
                    item.unitPrice = result.unitPrice;
                }
                const price = Number(item.unitPrice) || 0;
                if (item.priceType === 'MQ') {
                    item.totalPrice = billingMl * price;
                } else if (item.priceType === 'PZ' || item.priceType === 'COLLO') {
                    item.totalPrice = pieces * price;
                } else {
                    item.totalPrice = actualMl * price;
                }
                newCart[index] = item;
                return newCart;
            });
            setShowCalculator(false);
            setCalculatorCartIndex(null);
        }
    };

    const adjustQuantity = (index: number, delta: number) => {
        const item = cart[index];
        const product = products.find(p => p.id === item.productId);
        const currentVal = Number(item.inputValue) || 0;

        // Preliminary check before calling updateCartItem to prevent "stuck" UI
        if (delta > 0 && product) {
            const stockLimit = getOrderStockLimit(product, products);
            if (stockLimit > 0) {
            const m2PerBox = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
            let currentBoxes = 0;
            if (item.inputMode === 'SQM') {
                currentBoxes = Math.ceil(currentVal / m2PerBox);
            } else {
                currentBoxes = Math.ceil(currentVal);
            }

            if (currentBoxes >= stockLimit) {
                return;
            }
            }
        }

        const newVal = Math.max(0, currentVal + delta);
        updateCartItem(index, { inputValue: newVal });
    };

    const finalizeOrder = (statusToSave: Order['status'] = 'CONFIRMED') => {
        if (!validateStep(4)) return;
        if (!selectedClient) return;

        let finalOrderNumber = orderToEdit?.orderNumber;
        let finalId = orderToEdit?.id || Math.random().toString(36).substr(2, 9);
        let initialHistory = orderToEdit?.payment?.history || [];

        if (!orderToEdit) {
            // CALCULATE NEXT ORDER NUMBER
            const currentYear = new Date().getFullYear();
            let nextSeq = 1;

            existingOrders.forEach(o => {
                if (o.orderNumber.startsWith(`#${currentYear}-`)) {
                    const seq = parseInt(o.orderNumber.split('-')[1], 10);
                    if (!isNaN(seq) && seq >= nextSeq) {
                        nextSeq = seq + 1;
                    }
                } else if (o.orderNumber.startsWith(`PREV-${currentYear}-`)) {
                    const seq = parseInt(o.orderNumber.split('-')[2], 10);
                    if (!isNaN(seq) && seq >= nextSeq) {
                        nextSeq = seq + 1;
                    }
                }
            });

            const newOrderNumber = `#${currentYear}-${nextSeq.toString().padStart(4, '0')}`;
            finalOrderNumber = statusToSave === 'DRAFT' ? `PREV-${newOrderNumber.substring(1)}` : newOrderNumber;

            // Create initial transaction history from deposit
            if (activeDeposit > 0) {
                initialHistory.push({
                    id: Math.random().toString(36).substr(2, 9),
                    date: new Date().toLocaleDateString('it-IT'),
                    amount: activeDeposit,
                    method: payment.method as any,
                    note: 'Acconto Iniziale'
                });
            }
        } else if (activeDeposit > 0 && initialHistory.length === 0) {
            initialHistory.push({
                id: Math.random().toString(36).substr(2, 9),
                date: new Date().toLocaleDateString('it-IT'),
                amount: activeDeposit,
                method: payment.method as any,
                note: 'Acconto Iniziale'
            });
        }

        let finalStatus = statusToSave;
        if (orderToEdit && ['CONFIRMED', 'READY', 'SCHEDULED', 'DELIVERED', 'CLOSED'].includes(orderToEdit.status)) {
             finalStatus = orderToEdit.status as typeof finalStatus;
        }

        const newOrder: Order = {
            id: finalId,
            orderNumber: finalOrderNumber!,
            date: orderToEdit ? orderToEdit.date : new Date().toLocaleDateString('it-IT'),
            clientId: selectedClient.id,
            // Save client snapshot
            clientName: selectedClient.type === 'PRIVATE' ? `${selectedClient.name} ${selectedClient.surname || ''}` : selectedClient.name,
            clientAddress: selectedClient.address,
            clientCity: selectedClient.city,
            clientZip: selectedClient.zip,
            clientProvince: selectedClient.province,
            clientTaxId: selectedClient.type === 'PRIVATE' ? selectedClient.taxId : selectedClient.vatNumber,
            clientPhone: selectedClient.phone,

            items: cart.map(({ inputMode, inputValue, priceHistoryHint, listPriceAtAdd, ...item }) => item),
            delivery: delivery,
            hideTotals: hideTotals,
            payment: {
                method: payment.method as any,
                deposit: activeDeposit,
                history: initialHistory,
                manualTotalInput: activeManualInput,
                taxMode: payment.taxMode || 'INCLUDED',
                totalAmount: effectiveFinalTotalAmount,
                taxableAmount: effectiveTaxableAmount,
                vatAmount: effectiveVatAmount,
                vatRate: 22,
                discountPercent: payment.discountPercent || 0,
                discountFixed: payment.discountFixed || 0,
                roundUpTotal: !!payment.roundUpTotal,
                isPaid: effectiveFinalTotalAmount > 0 && remainingBalance <= 0.01,
                notes: payment.notes
            },
            status: finalStatus
        };
        
        onCreateOrder(newOrder);
    };

    // --- RENDER ---
    return (
        <>
            <MobileScreen
                className="bg-gradient-to-b from-slate-50 to-white font-sans"
                appBar={(
                    <>
                        <MobilePageHeader
                            title={orderToEdit ? 'Modifica Ordine' : 'Nuovo Ordine'}
                            subtitle={startMode ? `Step ${step} di 4 — ${stepLabels[step - 1].label}` : 'Scegli come iniziare'}
                            onBack={onCancel}
                            backLabel="Ordine Cellulare"
                        />
                        {startMode && (
                            <MobileStepProgress
                                currentLabel={`Step ${step} di 4`}
                                steps={stepLabels.map((s) => ({
                                    label: s.label,
                                    completed: step > s.id,
                                    active: step === s.id,
                                }))}
                            />
                        )}
                    </>
                )}
                bottom={startMode && step < 4 ? (
                    <MobileBottomBar>
                        <div className="flex gap-3 items-center">
                            <button
                                onClick={onCancel}
                                className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-red-500 bg-red-50 border border-red-100 active:scale-95 transition-transform"
                                aria-label="Cancella"
                            >
                                <Trash2 size={20} />
                            </button>
                            <button
                                onClick={() => {
                                    if (step === 1 && !orderToEdit) {
                                        setStartMode(null);
                                    } else {
                                        setStep(s => Math.max(1, s - 1));
                                    }
                                    scrollAppToTop();
                                }}
                                className="shrink-0 px-4 py-3 rounded-2xl font-bold text-slate-600 bg-slate-100 flex items-center gap-2 min-h-[52px] active:scale-95 transition-transform"
                            >
                                <ArrowLeft size={18} /> Indietro
                            </button>
                            <button
                                onClick={handleNext}
                                className="mobile-btn-primary flex-1 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 min-h-[52px] active:scale-[0.98] transition-all"
                            >
                                Continua <ArrowRight size={18} />
                            </button>
                        </div>
                    </MobileBottomBar>
                ) : undefined}
            >
                <div className="w-full max-w-6xl mx-auto">

                {/* SCELTA INIZIALE */}
                {!startMode && (
                    <div className="py-6 animate-in fade-in slide-in-from-bottom-4">
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Come vuoi iniziare?</h2>
                            <p className="text-slate-500 text-sm leading-relaxed px-2">Scegli il flusso più comodo — gli step si adattano alla tua scelta.</p>
                        </div>
                        <div className="space-y-4">
                            <button
                                onClick={() => { setStartMode('ITEMS'); setStep(1); scrollAppToTop(); }}
                                className="w-full bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm shadow-slate-200/50 active:scale-[0.98] transition-all text-left"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="bg-emerald-50 w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                                        <ShoppingCart size={26} className="text-emerald-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-extrabold text-lg text-slate-900 mb-1">Prima gli articoli</h3>
                                        <p className="text-slate-500 text-sm leading-relaxed">Aggiungi prodotti e quantità. Il cliente lo scegli dopo.</p>
                                        <span className="inline-block mt-3 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">Consigliato in showroom</span>
                                    </div>
                                </div>
                            </button>
                            <button
                                onClick={() => { setStartMode('CLIENT'); setStep(1); scrollAppToTop(); }}
                                className="w-full bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm shadow-slate-200/50 active:scale-[0.98] transition-all text-left"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="bg-teal-50 w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
                                        <User size={26} className="text-teal-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-extrabold text-lg text-slate-900 mb-1">Prima il cliente</h3>
                                        <p className="text-slate-500 text-sm leading-relaxed">Seleziona o crea il cliente, poi aggiungi articoli con prezzi storici.</p>
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP: CLIENT */}
                {currentStepContent === 'CLIENT' && (
                    <div className="space-y-4">
                        {startMode === 'ITEMS' && cart.length > 0 && (
                            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-sm text-emerald-800">
                                <ShoppingCart size={18} className="shrink-0 mt-0.5" />
                                <span>
                                    <strong>{cart.length} articol{cart.length === 1 ? 'o' : 'i'}</strong> nel carrello
                                    {' '}— totale provvisorio <strong>€ {cartTotal.toFixed(2)}</strong>
                                </span>
                            </div>
                        )}
                        {historyAppliedBanner > 0 && selectedClient && (
                            <div className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-sm text-amber-800">
                                <History size={18} className="shrink-0 mt-0.5" />
                                <span>
                                    Prezzi storici applicati a <strong>{historyAppliedBanner}</strong> articol
                                    {historyAppliedBanner === 1 ? 'o' : 'i'} per {selectedClient.name} {selectedClient.surname || ''}
                                </span>
                            </div>
                        )}

                        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                                type="button"
                                onClick={() => { setIsCreatingClient(true); setSelectedClient(null); setErrors(prev => ({ ...prev, client: '' })); }}
                                className={`flex-1 py-3 rounded-lg text-sm font-bold min-h-[48px] transition-colors ${
                                    isCreatingClient ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                                }`}
                            >
                                Nuovo cliente
                            </button>
                            <button
                                type="button"
                                onClick={() => { setIsCreatingClient(false); setErrors(prev => ({ ...prev, client: '' })); }}
                                className={`flex-1 py-3 rounded-lg text-sm font-bold min-h-[48px] transition-colors ${
                                    !isCreatingClient ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                                }`}
                            >
                                Cerca cliente
                            </button>
                        </div>

                        {!isCreatingClient ? (
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                    <input
                                        type="search"
                                        placeholder="Cerca per nome, città, telefono, CF/P.IVA..."
                                        className={`${mobileInputClass} pl-12`}
                                        value={clientSearch}
                                        onChange={(e) => {
                                            setClientSearch(e.target.value);
                                            setErrors(prev => ({ ...prev, client: '' }));
                                        }}
                                        autoComplete="off"
                                    />
                                </div>

                                {errors['client'] && (
                                    <p className="text-red-600 text-sm flex items-center gap-2 font-medium bg-red-50 p-3 rounded-xl">
                                        <AlertCircle size={16} /> {errors['client']}
                                    </p>
                                )}

                                {selectedClient && (
                                    <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                                        <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-white shrink-0 ${selectedClient.type === 'COMPANY' ? 'bg-purple-500' : 'bg-emerald-600'}`}>
                                            {(selectedClient.name || '').charAt(0)}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-bold text-slate-900 truncate">{selectedClient.name} {selectedClient.surname}</p>
                                            <p className="text-xs text-slate-500">{selectedClient.type === 'COMPANY' ? 'Azienda' : 'Privato'}</p>
                                        </div>
                                        <Check size={18} className="text-emerald-600 shrink-0" />
                                    </div>
                                )}

                                <div className="space-y-2">
                                    {clients
                                        .filter((c) => !clientSearch.trim() || matchesClientSearch(c, clientSearch))
                                        .slice(0, 20)
                                        .map((client) => (
                                            <button
                                                key={client.id}
                                                type="button"
                                                onClick={() => { setSelectedClient(client); setErrors(prev => ({ ...prev, client: '' })); }}
                                                className={`w-full p-4 rounded-xl border text-left flex items-center gap-3 min-h-[64px] transition-colors ${
                                                    selectedClient?.id === client.id
                                                        ? 'bg-emerald-50 border-emerald-400'
                                                        : 'bg-slate-50 border-slate-100'
                                                }`}
                                            >
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shrink-0 ${client.type === 'COMPANY' ? 'bg-purple-500' : 'bg-blue-500'}`}>
                                                    {(client.name || '').charAt(0)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-bold text-slate-800 truncate">{client.name} {client.surname}</p>
                                                    <p className="text-xs text-slate-500">{client.type === 'COMPANY' ? 'Azienda' : 'Privato'}</p>
                                                </div>
                                                {selectedClient?.id === client.id && (
                                                    <div className="bg-emerald-600 text-white p-1 rounded-full shrink-0">
                                                        <Check size={14} strokeWidth={3} />
                                                    </div>
                                                )}
                                            </button>
                                        ))}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                    <button
                                        type="button"
                                        onClick={() => setNewClientData({ ...newClientData, type: 'PRIVATE' })}
                                        className={`flex-1 py-2.5 text-sm font-bold rounded-lg min-h-[44px] ${newClientData.type === 'PRIVATE' ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}
                                    >
                                        Privato
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setNewClientData({ ...newClientData, type: 'COMPANY' })}
                                        className={`flex-1 py-2.5 text-sm font-bold rounded-lg min-h-[44px] ${newClientData.type === 'COMPANY' ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}
                                    >
                                        Azienda
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>{newClientData.type === 'PRIVATE' ? 'Nome' : 'Ragione sociale'}</label>
                                        <input
                                            className={`${mobileInputClass} ${errors['newClientName'] ? 'border-red-300 bg-red-50' : ''}`}
                                            placeholder={newClientData.type === 'PRIVATE' ? 'Nome' : 'Ragione sociale'}
                                            value={newClientData.name || ''}
                                            onChange={(e) => setNewClientData({ ...newClientData, name: e.target.value })}
                                        />
                                    </div>

                                    {newClientData.type === 'PRIVATE' && (
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>Cognome</label>
                                            <input
                                                className={`${mobileInputClass} ${errors['newClientSurname'] ? 'border-red-300 bg-red-50' : ''}`}
                                                placeholder="Cognome"
                                                value={newClientData.surname || ''}
                                                onChange={(e) => setNewClientData({ ...newClientData, surname: e.target.value })}
                                            />
                                        </div>
                                    )}

                                    {newClientData.type === 'PRIVATE' && (
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>Codice fiscale</label>
                                            <input
                                                className={`${mobileInputClass} font-mono uppercase`}
                                                placeholder="Codice fiscale"
                                                value={newClientData.taxId || ''}
                                                onChange={(e) => setNewClientData({ ...newClientData, taxId: e.target.value.toUpperCase() })}
                                            />
                                        </div>
                                    )}

                                    {newClientData.type === 'COMPANY' && (
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>Partita IVA</label>
                                            <input
                                                className={mobileInputClass}
                                                placeholder="IT..."
                                                value={newClientData.vatNumber || ''}
                                                onChange={(e) => setNewClientData({ ...newClientData, vatNumber: e.target.value })}
                                            />
                                        </div>
                                    )}

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Indirizzo</label>
                                        <AddressAutocomplete
                                            className={`${mobileInputClass} ${errors['newClientAddress'] ? 'border-red-300 bg-red-50' : ''}`}
                                            placeholder="Via / Piazza..."
                                            value={newClientData.address || ''}
                                            onChange={(address) => setNewClientData({ ...newClientData, address })}
                                            onPlaceSelect={(fields) => setNewClientData((prev) => ({ ...prev, ...mergeAddressFields(prev, fields) }))}
                                            error={!!errors['newClientAddress']}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-3">
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>Città</label>
                                            <input
                                                className={mobileInputClass}
                                                placeholder="Città"
                                                value={newClientData.city || ''}
                                                onChange={(e) => setNewClientData({ ...newClientData, city: e.target.value })}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label className={mobileLabelClass}>CAP</label>
                                                <input
                                                    className={mobileInputClass}
                                                    placeholder="CAP"
                                                    value={newClientData.zip || ''}
                                                    onChange={(e) => setNewClientData({ ...newClientData, zip: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className={mobileLabelClass}>Prov.</label>
                                                <input
                                                    className={mobileInputClass}
                                                    placeholder="PR"
                                                    value={newClientData.province || ''}
                                                    onChange={(e) => setNewClientData({ ...newClientData, province: e.target.value })}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Telefono</label>
                                        <input
                                            type="tel"
                                            className={mobileInputClass}
                                            placeholder="+39 333 123 4567"
                                            value={newClientData.phone || ''}
                                            onChange={(e) => setNewClientData({ ...newClientData, phone: formatItalianPhoneNumber(e.target.value) })}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Email</label>
                                        <input
                                            type="email"
                                            className={mobileInputClass}
                                            placeholder="nome@email.com"
                                            value={newClientData.email || ''}
                                            onChange={(e) => setNewClientData({ ...newClientData, email: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* STEP: PRODUCTS */}
                {currentStepContent === 'ITEMS' && (
                    <div className="animate-in fade-in slide-in-from-right-4 flex flex-col gap-4">
                        {startMode === 'ITEMS' && !selectedClient && (
                            <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-sm text-emerald-800">
                                <User size={18} className="shrink-0 mt-0.5" />
                                <span>Il cliente lo selezionerai nel prossimo step — concentrati prima su righe e prezzi.</span>
                            </div>
                        )}

                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
                            <MobileProductSearch
                                search={itemSearch}
                                onSearchChange={setItemSearch}
                                categoryFilter={categoryFilter}
                                onCategoryChange={setCategoryFilter}
                                categories={[
                                    { value: 'ALL', label: 'Tutti' },
                                    ...materialCategories.map(c => ({ value: c.slug, label: c.shortLabel || c.label })),
                                ]}
                                onNewProduct={() => setShowProductModal(true)}
                                onSelectProduct={addToCart}
                                filteredProducts={products.filter(p =>
                                    (categoryFilter === 'ALL' || p.category === categoryFilter) &&
                                    (itemSearch.length < 2 || p.code.toLowerCase().includes(itemSearch.toLowerCase()) || p.description.toLowerCase().includes(itemSearch.toLowerCase()))
                                )}
                                searchNotFound
                                onCreateFromSearch={() => {
                                    setShowProductModal(true);
                                    setManualProduct(prev => ({ ...prev, description: itemSearch }));
                                }}
                                getProductBadge={(p) => defaultPriceTypeForCategory(p.category, materialCategories)}
                            />
                        </div>

                        {cart.length === 0 ? (
                            <MobileEmptyState
                                icon={<ShoppingCart size={28} />}
                                title="Il carrello è vuoto"
                                subtitle="Cerca un prodotto sopra per aggiungerlo all'ordine"
                            />
                        ) : (
                            <>
                                <div className="space-y-3">
                                    {cart.map((item, idx) => {
                                        const product = products.find(p => p.id === item.productId);
                                        return (
                                            <MobileCartItemCard
                                                key={`${item.productId}-${idx}`}
                                                index={idx}
                                                item={item}
                                                product={product}
                                                error={errors[`item_${idx}`]}
                                                priceHistoryHint={item.priceHistoryHint}
                                                onUpdate={(changes) => updateCartItem(idx, changes)}
                                                onAdjustQuantity={(delta) => adjustQuantity(idx, delta)}
                                                onRemove={() => setCart(cart.filter((_, i) => i !== idx))}
                                                dragHandleProps={cartReorder.getDragHandleProps(idx)}
                                                isDragOver={cartReorder.isDragOver(idx)}
                                                dropTargetProps={cartReorder.getDropTargetProps(idx)}
                                                onOpenCalculator={
                                                    item.priceType === 'MQ' && product && categoryUsesSqm(product.category, materialCategories)
                                                        ? () => {
                                                            setCalculatorCartIndex(idx);
                                                            setShowCalculator(true);
                                                        }
                                                        : undefined
                                                }
                                            />
                                        );
                                    })}
                                </div>

                                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                                    <div className="grid grid-cols-3 gap-3 text-center">
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Articoli</p>
                                            <p className="text-lg font-extrabold text-slate-800">{cart.length}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Colli</p>
                                            <p className="text-lg font-extrabold text-slate-800">
                                                {cart.reduce((s, i) => s + i.quantityBoxes, 0)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Mq tot.</p>
                                            <p className="text-lg font-extrabold text-emerald-600">
                                                {cart.reduce((s, i) => s + (typeof i.quantitySqm === 'number' ? i.quantitySqm : 0), 0).toFixed(2)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {errors['cart'] && (
                            <p className="text-red-500 text-sm font-bold bg-red-50 border border-red-100 px-4 py-3 rounded-2xl flex items-center gap-2">
                                <AlertTriangle size={16} /> {errors['cart']}
                            </p>
                        )}
                    </div>
                )}

                {/* STEP: DELIVERY */}
                {currentStepContent === 'DELIVERY' && (
                    <div className="space-y-4">
                        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setDelivery({ ...delivery, method: 'PICKUP' })}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold min-h-[52px] transition-colors ${
                                    delivery.method === 'PICKUP' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                                }`}
                            >
                                <Building2 size={18} /> Ritiro in sede
                            </button>
                            <button
                                type="button"
                                onClick={() => setDelivery({ ...delivery, method: 'DELIVERY' })}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold min-h-[52px] transition-colors ${
                                    delivery.method === 'DELIVERY' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                                }`}
                            >
                                <Truck size={18} /> Consegna
                            </button>
                        </div>

                        {delivery.method === 'PICKUP' ? (
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                                    <Building2 className="text-amber-600" size={20} />
                                    <h3 className="text-base font-bold text-slate-800">Ritiro in sede</h3>
                                </div>
                                <div className="space-y-1">
                                    <label className={mobileLabelClass}>Da ritirare entro</label>
                                    <div className="relative">
                                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                        <input
                                            type="date"
                                            className={`${mobileInputClass} pl-11`}
                                            value={delivery.date || ''}
                                            onChange={(e) => setDelivery({ ...delivery, date: e.target.value })}
                                        />
                                    </div>
                                    <p className="text-sm text-slate-500 pt-1">La data comparirà sull&apos;ordine e in logistica.</p>
                                </div>
                                <div className="space-y-1">
                                    <label className={mobileLabelClass}>Note ritiro (opzionale)</label>
                                    <textarea
                                        className={`${mobileInputClass} min-h-[96px] py-3 resize-none`}
                                        rows={3}
                                        value={delivery.notes || ''}
                                        onChange={(e) => setDelivery({ ...delivery, notes: e.target.value })}
                                        placeholder="Es. Ritiro solo al mattino..."
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
                                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                                    <Truck className="text-emerald-600" size={20} />
                                    <h3 className="text-base font-bold text-slate-800">Dettagli consegna</h3>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Indirizzo</label>
                                        <AddressAutocomplete
                                            className={`${mobileInputClass} ${errors['address'] ? 'border-red-300 bg-red-50' : ''}`}
                                            value={delivery.address}
                                            onChange={(address) => setDelivery({ ...delivery, address })}
                                            onPlaceSelect={(fields) => setDelivery((prev) => ({ ...prev, ...mergeAddressFields(prev, fields) }))}
                                            placeholder="Via Roma 10, Scala B"
                                            error={!!errors['address']}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Città</label>
                                        <input
                                            className={`${mobileInputClass} ${errors['city'] ? 'border-red-300 bg-red-50' : ''}`}
                                            value={delivery.city}
                                            onChange={(e) => setDelivery({ ...delivery, city: e.target.value })}
                                            placeholder="Milano"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>CAP</label>
                                            <input
                                                className={mobileInputClass}
                                                value={delivery.zip}
                                                onChange={(e) => setDelivery({ ...delivery, zip: e.target.value })}
                                                placeholder="20100"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className={mobileLabelClass}>Prov.</label>
                                            <input
                                                className={mobileInputClass}
                                                value={delivery.province}
                                                onChange={(e) => setDelivery({ ...delivery, province: e.target.value })}
                                                placeholder="MI"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Data prevista</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                                            <input
                                                type="date"
                                                className={`${mobileInputClass} pl-11 ${errors['date'] ? 'border-red-300 bg-red-50' : ''}`}
                                                value={delivery.date}
                                                onChange={(e) => setDelivery({ ...delivery, date: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Costo spedizione</label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">€</span>
                                            <input
                                                type="number"
                                                inputMode="decimal"
                                                step="0.01"
                                                className={`${mobileInputClass} pl-9`}
                                                value={delivery.price || ''}
                                                onChange={(e) => setDelivery({ ...delivery, price: parseFloat(e.target.value) || 0 })}
                                                placeholder="0.00"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className={mobileLabelClass}>Note per il corriere</label>
                                        <textarea
                                            className={`${mobileInputClass} min-h-[96px] py-3 resize-none`}
                                            rows={3}
                                            value={delivery.notes}
                                            onChange={(e) => setDelivery({ ...delivery, notes: e.target.value })}
                                            placeholder="Citofono, piano, scarico..."
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* STEP: PAYMENT */}
                {currentStepContent === 'PAYMENT' && (
                    <div className="animate-in fade-in slide-in-from-right-4 pb-12">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

                            {/* LEFT COL */}
                            <div className="lg:col-span-2 space-y-4">
                                {/* Method */}
                                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                    <h3 className="font-bold text-slate-800 mb-4 text-lg flex items-center gap-2">
                                        <Banknote className="text-blue-600" /> Metodo di Pagamento
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {[{ id: 'BANK_TRANSFER', label: 'Bonifico Bancario', icon: Landmark }, { id: 'CARD', label: 'Carta / POS', icon: CreditCardIcon }, { id: 'CASH', label: 'Contanti', icon: Wallet }].map(m => (
                                            <button
                                                key={m.id}
                                                onClick={() => setPayment({ ...payment, method: m.id as any })}
                                                className={`p-4 rounded-xl border-2 flex items-center justify-center gap-3 transition-all h-20 ${payment.method === m.id ? 'border-blue-600 bg-blue-50/30 text-blue-700 shadow-md ring-1 ring-blue-600' : 'border-slate-100 text-slate-400 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-600'}`}
                                            >
                                                <m.icon size={24} strokeWidth={2} className={payment.method === m.id ? 'text-blue-600' : 'text-slate-400'} />
                                                <span className="font-bold text-sm text-center">{m.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Payment Details (Compact) */}
                                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                                    <h3 className="font-bold text-slate-800 mb-4 text-base flex items-center gap-2">
                                        <Wallet className="text-blue-600" size={18} /> Dettagli Pagamento
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center gap-2 flex-wrap">
                                                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                    Forza Totale Manuale
                                                    <input 
                                                        type="checkbox" 
                                                        checked={forceManualTotal}
                                                        onChange={e => {
                                                            const checked = e.target.checked;
                                                            setForceManualTotal(checked);
                                                            if (checked) {
                                                                setManualTotalStr(cartTotal > 0 ? cartTotal.toFixed(2) : '');
                                                            } else {
                                                                setManualTotalStr('');
                                                            }
                                                        }}
                                                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                    />
                                                </label>
                                                <div className="flex bg-slate-100 rounded-lg p-0.5">
                                                    <button onClick={() => setPayment({ ...payment, taxMode: 'INCLUDED' })} className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${payment.taxMode === 'INCLUDED' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>IVA INCL.</button>
                                                    <button onClick={() => setPayment({ ...payment, taxMode: 'EXCLUDED' })} className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition-all ${payment.taxMode === 'EXCLUDED' ? 'bg-white shadow text-blue-600' : 'text-slate-400'}`}>+ IVA</button>
                                                </div>
                                            </div>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">€</span>
                                                <input
                                                    type="text" inputMode="decimal" onFocus={(e) => e.target.select()}
                                                    disabled={!forceManualTotal}
                                                    className={`w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-8 pr-3 font-semibold text-lg hover:border-blue-300 focus:border-blue-500 focus:bg-white transition-colors outline-none ${!forceManualTotal ? 'opacity-70 cursor-default' : ''}`}
                                                    value={forceManualTotal ? manualTotalStr : (cartTotal > 0 ? cartTotal.toFixed(2) : '')}
                                                    onChange={e => {
                                                        const newVal = e.target.value.replace(/[^0-9.,]/g, '');
                                                        setManualTotalStr(newVal);
                                                        setErrors(prev => ({ ...prev, total: '' }));
                                                    }}
                                                    placeholder="0.00"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Acconto versato</label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">€</span>
                                                <input
                                                    type="text" inputMode="decimal" onFocus={(e) => e.target.select()}
                                                    className={`w-full bg-slate-50 border rounded-xl py-2 pl-8 pr-3 font-semibold text-lg outline-none hover:border-blue-300 focus:border-blue-500 focus:bg-white transition-colors ${errors['deposit'] ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}
                                                    value={depositStr}
                                                    onChange={e => {
                                                        const newVal = e.target.value.replace(/[^0-9.,]/g, '');
                                                        setDepositStr(newVal);
                                                        const parsed = parseFloat(newVal.replace(',', '.'));
                                                        setPayment({ ...payment, deposit: !isNaN(parsed) ? parsed : 0 });
                                                        setErrors(prev => ({ ...prev, deposit: '' }));
                                                    }}
                                                    placeholder="0.00"
                                                />
                                            </div>
                                            {errors['deposit'] && <p className="text-red-500 text-xs font-medium">{errors['deposit']}</p>}
                                        </div>
                                    </div>

                                    {/* Opzioni smart */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex flex-wrap gap-4 items-center mb-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={!!payment.roundUpTotal}
                                                onChange={e => setPayment({ ...payment, roundUpTotal: e.target.checked })}
                                                className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm font-bold text-slate-700">Taglia i centesimi</span>
                                            <span className="text-xs text-slate-400">(sconti calcolati sull'euro intero)</span>
                                        </label>
                                        {payment.roundUpTotal && effectiveBaseGrossTotal !== workingBaseGrossTotal && (
                                            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-100">
                                                Lordo € {effectiveBaseGrossTotal.toFixed(2)} → € {workingBaseGrossTotal.toFixed(0)}
                                            </span>
                                        )}
                                    </div>

                                    {/* Discounts inline */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex flex-wrap gap-4 items-center">
                                        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider w-full md:w-auto">Sconti</div>
                                        <div className="flex gap-2 items-center">
                                            <div className="relative w-24">
                                                <Percent size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input type="number" inputMode="decimal" className="w-full pl-7 pr-2 py-1.5 bg-white border border-slate-200 rounded text-sm outline-none" placeholder="0" value={payment.discountPercent || ''} onChange={e => setPayment({ ...payment, discountPercent: Number(e.target.value) })} />
                                            </div>
                                            <div className="text-slate-300">-</div>
                                            <div className="relative w-24">
                                                <BadgeEuro size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <input type="number" inputMode="decimal" className="w-full pl-7 pr-2 py-1.5 bg-white border border-slate-200 rounded text-sm outline-none" placeholder="0.00" value={payment.discountFixed || ''} onChange={e => setPayment({ ...payment, discountFixed: Number(e.target.value) })} />
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-4">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Note (es. CRO)</label>
                                        <input className="w-full border border-slate-200 bg-slate-50 rounded-xl px-4 py-2 outline-none focus:bg-white focus:border-blue-500 transition-colors text-sm" placeholder="Riferimento pagamento" value={payment.notes} onChange={e => setPayment({ ...payment, notes: e.target.value })} />
                                    </div>
                                </div>
                            </div>

                            {/* RIGHT COL - STICKY SUMMARY */}
                            <div className="lg:col-span-1">
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-lg sticky top-32">
                                    {/* ... Summary Content ... */}
                                    <h3 className="font-bold text-slate-800 text-lg mb-6">Riepilogo Ordine</h3>

                                    {selectedClient && (
                                        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                                                {(selectedClient.name || '').charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-800">{selectedClient.name} {selectedClient.surname}</div>
                                                <div className="text-xs text-slate-500">{selectedClient.type === 'COMPANY' ? 'Azienda' : 'Cliente Privato'}</div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-3 text-sm mb-3">
                                        <div className="flex justify-between text-slate-500">
                                            <span>Lordo Iniziale</span>
                                            <span>
                                                {payment.roundUpTotal && effectiveBaseGrossTotal !== workingBaseGrossTotal ? (
                                                    <>
                                                        <span className="line-through text-slate-300 mr-1">€ {effectiveBaseGrossTotal.toFixed(2)}</span>
                                                        € {workingBaseGrossTotal.toFixed(0)}
                                                    </>
                                                ) : (
                                                    <>€ {workingBaseGrossTotal.toFixed(2)}</>
                                                )}
                                            </span>
                                        </div>
                                        {effectiveTotalDiscount > 0 && (
                                            <div className="flex justify-between text-slate-500">
                                                <span>Sconti</span>
                                                <span className="text-green-600 font-medium">- € {effectiveTotalDiscount.toFixed(2)}</span>
                                            </div>
                                        )}
                                        {shippingCost > 0 && (
                                            <div className="flex justify-between text-slate-500">
                                                <span>Spedizione</span>
                                                <span>€ {shippingCost.toFixed(2)}</span>
                                            </div>
                                        )}
                                        <div className="border-t border-dashed border-slate-200 my-2"></div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>Imponibile</span>
                                            <span>€ {effectiveTaxableAmount.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-slate-500">
                                            <span>IVA (22%)</span>
                                            <span>€ {effectiveVatAmount.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between items-center mt-4 pt-2 border-t border-slate-100">
                                            <span className="font-bold text-lg text-slate-800">Totale</span>
                                            <span className="font-extrabold text-2xl text-blue-600">€ {effectiveFinalTotalAmount.toFixed(2)}</span>
                                        </div>
                                        {activeDeposit > 0 && (
                                            <>
                                                <div className="flex justify-between text-green-600 font-medium">
                                                    <span>Acconto versato</span>
                                                    <span>- € {activeDeposit.toFixed(2)}</span>
                                                </div>
                                                <div className="flex justify-between items-center bg-slate-50 -mx-2 px-2 py-2 rounded-lg">
                                                    <span className="font-bold text-slate-800">Saldo da versare</span>
                                                    <span className={`font-extrabold text-lg ${remainingBalance <= 0.01 ? 'text-green-600' : 'text-amber-600'}`}>
                                                        € {remainingBalance.toFixed(2)}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <div className="mb-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="checkbox" className="rounded w-5 h-5 text-blue-600 focus:ring-blue-500" checked={hideTotals} onChange={e => setHideTotals(e.target.checked)} />
                                            <span className="text-sm font-bold text-slate-700">Nascondi i totali nel PDF generato</span>
                                        </label>
                                    </div>

                                    <div className="flex gap-2">
                                        {(!orderToEdit || !['CONFIRMED', 'DELIVERED'].includes(orderToEdit.status)) && (
                                            <button
                                                onClick={() => finalizeOrder('DRAFT')}
                                                disabled={!canSaveDraft}
                                                className="w-1/3 bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-800 py-4 rounded-xl font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1 text-sm"
                                            >
                                                Preventivo
                                            </button>
                                        )}
                                        <button
                                            onClick={() => finalizeOrder('PENDING')}
                                            disabled={!canSaveOrder}
                                            className="flex-1 bg-slate-900 hover:bg-black disabled:bg-slate-200 disabled:text-slate-400 text-white py-4 rounded-xl font-bold shadow-lg shadow-slate-900/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                                        >
                                            <Printer size={20} />
                                            {orderToEdit && ['CONFIRMED', 'DELIVERED'].includes(orderToEdit.status) ? 'Aggiorna Ordine' : 'Salva Ordine'}
                                        </button>
                                    </div>

                                    <button
                                        onClick={() => setStep(3)}
                                        className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 py-3 rounded-xl font-bold mt-3 transition-all"
                                    >
                                        Indietro
                                    </button>

                                    {!canSaveOrder && canSaveDraft && (
                                        <p className="text-amber-600 text-xs text-center mt-4 font-medium bg-amber-50 p-2 rounded border border-amber-100">
                                            Totale a €0 — puoi salvare un preventivo, oppure imposta i prezzi nelle righe o forza un totale manuale.
                                        </p>
                                    )}

                                    {Object.keys(errors).length > 0 && (
                                        <p className="text-red-500 text-xs text-center mt-4 font-bold bg-red-50 p-2 rounded">Correggi gli errori per proseguire.</p>
                                    )}

                                    <p className="text-xs text-slate-400 text-center mt-4">
                                        Cliccando conferma verrà generato il contratto PDF.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                </div>
            </MobileScreen>

            {/* REDESIGNED MANUAL PRODUCT MODAL */}
            {showProductModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col justify-end z-50 animate-in fade-in">
                    <button
                        type="button"
                        className="absolute inset-0"
                        onClick={() => setShowProductModal(false)}
                        aria-label="Chiudi"
                    />
                    <div className="relative bg-white rounded-t-3xl shadow-2xl w-full overflow-y-auto max-h-[92dvh] ring-1 ring-slate-900/5">
                        <div className="bg-white px-3 md:px-4 py-2 md:py-3 border-b border-slate-100 flex justify-between items-center sticky top-0 z-10">
                            <div>
                                <h3 className="font-bold text-slate-900 text-base md:text-xl">Nuovo Articolo</h3>
                                <p className="text-xs md:text-sm text-slate-500">Aggiunta rapida</p>
                            </div>
                            <button onClick={() => setShowProductModal(false)} className="bg-slate-50 hover:bg-slate-100 p-1.5 md:p-2 rounded-full transition-colors">
                                <X size={16} className="md:w-5 md:h-5 text-slate-500" />
                            </button>
                        </div>

                        <div className="p-3 md:p-6 space-y-3 md:space-y-5">
                            {/* Row 1: Code & Description */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4">
                                <div className="space-y-1 md:space-y-2">
                                    <label className="text-[8px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Codice <span className="text-red-500">*</span></label>
                                    <div className="relative">
                                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                        <input
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 md:py-2.5 pl-9 md:pl-10 pr-4 text-slate-800 font-bold placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all uppercase text-xs md:text-base"
                                            placeholder={`Es. ${getNextNoCode()}`}
                                            value={manualProduct.code}
                                            onChange={e => setManualProduct({ ...manualProduct, code: e.target.value.toUpperCase() })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1 md:space-y-2">
                                    <label className="text-[8px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Descrizione <span className="text-red-500">*</span></label>
                                    <div className="relative">
                                        <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                        <input
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 md:py-2.5 pl-9 md:pl-10 pr-4 text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all text-xs md:text-base"
                                            placeholder="Descrizione..."
                                            value={manualProduct.description}
                                            onChange={e => setManualProduct({ ...manualProduct, description: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: Category & Format */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4">
                                <div className="space-y-1 md:space-y-2">
                                    <label className="text-[8px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</label>
                                    <div className="relative">
                                        <Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                        <MaterialCategorySelect
                                            categories={materialCategories}
                                            value={manualProduct.category || defaultCategorySlug}
                                            onChange={(slug) => setManualProduct({ ...manualProduct, category: slug })}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 md:py-2.5 pl-9 md:pl-10 pr-4 text-slate-800 font-medium outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all appearance-none cursor-pointer text-xs md:text-base"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Formato</label>
                                    <input
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-4 text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                                        placeholder="Es. 60x60"
                                        value={manualProduct.format}
                                        onChange={e => setManualProduct({ ...manualProduct, format: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* Row 3: M2/Collo & Prezzo */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">M² per Collo</label>
                                    <input
                                        type="number" inputMode="decimal" onFocus={(e) => e.target.select()} step="0.01"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 px-4 text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                                        placeholder="1.00"
                                        value={manualProduct.m2PerBox || ''}
                                        onChange={e => setManualProduct({ ...manualProduct, m2PerBox: parseFloat(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prezzo Listino (€)</label>
                                    <div className="relative">
                                        <Euro className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input
                                            type="number" inputMode="decimal" onFocus={(e) => e.target.select()} step="0.01"
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2.5 pl-10 pr-4 text-slate-800 font-bold placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                                            placeholder="0.00"
                                            value={manualProduct.priceGross || ''}
                                            onChange={e => setManualProduct({ ...manualProduct, priceGross: parseFloat(e.target.value) })}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Optional Fields Section */}
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">Informazioni Supplementari (Opzionali)</h4>

                                <div className="space-y-3">
                                    {/* Totale M² */}
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Totale M² Disponibili</label>
                                            <input
                                                type="number" inputMode="decimal" onFocus={(e) => e.target.select()} step="0.01"
                                                className="w-full bg-white border border-slate-200 rounded-lg py-2.5 px-3 text-sm text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:bg-slate-100"
                                                placeholder="Es. 50.00"
                                                disabled={manualProduct.totalSquareMeters === -1}
                                                value={manualProduct.totalSquareMeters === -1 ? '' : (manualProduct.totalSquareMeters || '')}
                                                onChange={e => setManualProduct({ ...manualProduct, totalSquareMeters: e.target.value ? parseFloat(e.target.value) : undefined })}
                                            />
                                        </div>
                                        <button
                                            onClick={() => setManualProduct({ ...manualProduct, totalSquareMeters: manualProduct.totalSquareMeters === -1 ? undefined : -1 })}
                                            className={`mt-6 px-3 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all ${manualProduct.totalSquareMeters === -1
                                                ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                                                : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'
                                                }`}
                                        >
                                            ND
                                        </button>
                                    </div>

                                    {/* Numero Colli */}
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1">
                                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Numero Colli</label>
                                            <input
                                                type="number" inputMode="decimal" onFocus={(e) => e.target.select()} step="1"
                                                className="w-full bg-white border border-slate-200 rounded-lg py-2.5 px-3 text-sm text-slate-800 font-medium placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:bg-slate-100"
                                                placeholder="Es. 10"
                                                disabled={manualProduct.totalBoxes === -1}
                                                value={manualProduct.totalBoxes === -1 ? '' : (manualProduct.totalBoxes || '')}
                                                onChange={e => setManualProduct({ ...manualProduct, totalBoxes: e.target.value ? parseInt(e.target.value) : undefined })}
                                            />
                                        </div>
                                        <button
                                            onClick={() => setManualProduct({ ...manualProduct, totalBoxes: manualProduct.totalBoxes === -1 ? undefined : -1 })}
                                            className={`mt-6 px-3 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all ${manualProduct.totalBoxes === -1
                                                ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                                                : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'
                                                }`}
                                        >
                                            ND
                                        </button>
                                    </div>

                                    {/* ND per Canale */}
                                    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-200">
                                        <input
                                            type="checkbox"
                                            id="isND"
                                            className="w-4 h-4 cursor-pointer accent-blue-600 rounded"
                                            checked={manualProduct.isND || false}
                                            onChange={e => setManualProduct({ ...manualProduct, isND: e.target.checked })}
                                        />
                                        <label htmlFor="isND" className="text-sm font-bold text-slate-700 cursor-pointer flex-1">
                                            Marcare come ND (Non Determinato) sul canale
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Info Box */}
                            <div className="bg-blue-50 p-3.5 rounded-lg text-xs text-blue-800 flex items-start gap-2.5 border border-blue-100">
                                <PackagePlus size={18} className="shrink-0 text-blue-600 mt-0.5" />
                                <p className="font-medium">Verrà aggiunto al carrello e salvato nell'inventario globale con <strong>Stock 0</strong> per usi futuri.</p>
                            </div>
                        </div>

                        {/* Fixed Footer */}
                        <div className="p-6 pt-4 bg-white border-t border-slate-100 sticky bottom-0">
                            <button
                                onClick={handleSaveManualProduct}
                                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-lg shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 transform active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                            >
                                <PackagePlus size={18} />
                                Aggiungi al Carrello
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showCalculator && calculatorCartIndex !== null && (
                <CalculatorModal
                    initialProduct={products.find((p) => p.id === cart[calculatorCartIndex]?.productId) ?? null}
                    onClose={() => {
                        setShowCalculator(false);
                        setCalculatorCartIndex(null);
                    }}
                    onApply={(result) => applyCalculatorToCartItem(calculatorCartIndex, result)}
                    applyLabel="Applica alla riga"
                />
            )}
        </>
    );
};
