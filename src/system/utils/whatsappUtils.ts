
export type WhatsAppTemplateId =
    | 'custom'
    | 'payment'
    | 'pickup_ready'
    | 'delivery_started'
    | 'delivered'
    | 'ddt'
    | 'order_info'
    | 'greeting';

export interface WhatsAppMessageContext {
    clientName: string;
    orderNumber?: string;
    companyName?: string;
    remainingBalance?: number;
    isPickup?: boolean;
}

export interface WhatsAppTemplate {
    id: WhatsAppTemplateId;
    label: string;
    description: string;
    category: 'order' | 'general';
    requiresOrder?: boolean;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
    { id: 'custom', label: 'Messaggio libero', description: 'Scrivi un messaggio personalizzato', category: 'general' },
    { id: 'greeting', label: 'Saluto generico', description: 'Messaggio di cortesia al cliente', category: 'general' },
    { id: 'order_info', label: 'Info ordine', description: 'Riepilogo rapido dell\'ordine', category: 'order', requiresOrder: true },
    { id: 'ddt', label: 'Invio DDT / Dichiarazione', description: 'Documento di vendita in allegato', category: 'order', requiresOrder: true },
    { id: 'payment', label: 'Sollecito pagamento', description: 'Promemoria saldo residuo', category: 'order', requiresOrder: true },
    { id: 'pickup_ready', label: 'Pronto per ritiro', description: 'Ordine disponibile in showroom', category: 'order', requiresOrder: true },
    { id: 'delivery_started', label: 'Consegna in corso', description: 'Il corriere è in viaggio', category: 'order', requiresOrder: true },
    { id: 'delivered', label: 'Consegna completata', description: 'Conferma avvenuta consegna', category: 'order', requiresOrder: true },
];

export const normalizePhoneForWhatsApp = (phone?: string): string => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (!cleaned) return '';
    return cleaned.startsWith('39') ? cleaned : `39${cleaned}`;
};

export const buildWhatsAppUrl = (phone: string, message: string): string =>
    `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

export const openWhatsAppChat = (phone: string, message: string): boolean => {
    const normalized = normalizePhoneForWhatsApp(phone);
    if (!normalized) return false;
    window.open(buildWhatsAppUrl(normalized, message), '_blank', 'noopener,noreferrer');
    return true;
};

const clientGreeting = (name: string) => {
    const first = (name || 'Cliente').trim().split(/\s+/)[0];
    return `Ciao ${first}`;
};

export const buildWhatsAppMessage = (
    templateId: WhatsAppTemplateId,
    ctx: WhatsAppMessageContext,
): string => {
    const company = ctx.companyName || 'Aldem';
    const orderRef = ctx.orderNumber ? `l'ordine ${ctx.orderNumber}` : 'il tuo ordine';
    const greeting = clientGreeting(ctx.clientName);

    switch (templateId) {
        case 'greeting':
            return `${greeting}, come possiamo aiutarti?`;
        case 'order_info':
            return `${greeting}, ti scriviamo per ${orderRef}. Per qualsiasi informazione siamo a disposizione. Grazie, ${company}.`;
        case 'ddt':
            return `${greeting}, in allegato trovi la Dichiarazione di Vendita (DDT) relativa a ${orderRef}. Per qualsiasi chiarimento contattaci. Grazie, ${company}.`;
        case 'payment': {
            const balance = typeof ctx.remainingBalance === 'number' && ctx.remainingBalance > 0
                ? ` Resta un saldo di € ${ctx.remainingBalance.toFixed(2)}.`
                : '';
            return `${greeting}, ti ricordiamo che per ${orderRef}${balance} Puoi passare in ufficio o contattarci per concordare il pagamento. Grazie, ${company}.`;
        }
        case 'pickup_ready':
            return `${greeting}, ${orderRef} è pronto per il ritiro presso ${company}. Ti aspettiamo!`;
        case 'delivery_started':
            return `${greeting}, la consegna di ${orderRef} è partita. A breve arriveremo all'indirizzo indicato. Grazie, ${company}.`;
        case 'delivered':
            return `${greeting}, confermiamo che ${orderRef} risulta consegnato. Grazie per aver scelto ${company}!`;
        case 'custom':
        default:
            return `${greeting}, `;
    }
};

export const getTemplatesForContext = (hasOrder: boolean): WhatsAppTemplate[] =>
    WHATSAPP_TEMPLATES.filter((t) => !t.requiresOrder || hasOrder);
