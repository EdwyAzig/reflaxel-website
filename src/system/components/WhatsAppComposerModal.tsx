
import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, X, Phone, AlertCircle, Loader2, Paperclip } from 'lucide-react';
import {
    WhatsAppTemplateId,
    buildWhatsAppMessage,
    getTemplatesForContext,
    normalizePhoneForWhatsApp,
    openWhatsAppChat,
    type WhatsAppMessageContext,
} from '@cms/utils/whatsappUtils';

export interface WhatsAppComposerModalProps {
    isOpen: boolean;
    onClose: () => void;
    clientName: string;
    clientPhone?: string;
    orderNumber?: string;
    companyName?: string;
    remainingBalance?: number;
    isPickup?: boolean;
    defaultTemplate?: WhatsAppTemplateId;
    onBeforeOpen?: (templateId: WhatsAppTemplateId) => Promise<void>;
}

export const WhatsAppComposerModal: React.FC<WhatsAppComposerModalProps> = ({
    isOpen,
    onClose,
    clientName,
    clientPhone,
    orderNumber,
    companyName,
    remainingBalance,
    isPickup,
    defaultTemplate = 'custom',
    onBeforeOpen,
}) => {
    const hasOrder = Boolean(orderNumber);
    const templates = useMemo(() => getTemplatesForContext(hasOrder), [hasOrder]);
    const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplateId>(defaultTemplate);
    const [message, setMessage] = useState('');
    const [isOpening, setIsOpening] = useState(false);

    const messageContext: WhatsAppMessageContext = useMemo(() => ({
        clientName,
        orderNumber,
        companyName,
        remainingBalance,
        isPickup,
    }), [clientName, orderNumber, companyName, remainingBalance, isPickup]);

    const normalizedPhone = normalizePhoneForWhatsApp(clientPhone);
    const displayPhone = clientPhone || 'Non disponibile';

    useEffect(() => {
        if (!isOpen) return;
        const initial = templates.some((t) => t.id === defaultTemplate) ? defaultTemplate : 'custom';
        setSelectedTemplate(initial);
        setMessage(buildWhatsAppMessage(initial, messageContext));
    }, [isOpen, defaultTemplate, messageContext, templates]);

    const handleTemplateChange = (templateId: WhatsAppTemplateId) => {
        setSelectedTemplate(templateId);
        setMessage(buildWhatsAppMessage(templateId, messageContext));
    };

    const handleOpenWhatsApp = async () => {
        if (!normalizedPhone) {
            alert('Numero telefono cliente non presente. Aggiungi il numero nel profilo cliente.');
            return;
        }
        const text = message.trim();
        if (!text) {
            alert('Scrivi un messaggio prima di aprire WhatsApp.');
            return;
        }

        setIsOpening(true);
        try {
            if (onBeforeOpen) {
                await onBeforeOpen(selectedTemplate);
            }
            openWhatsAppChat(normalizedPhone, text);
            onClose();
        } catch (error) {
            console.error('WhatsApp open failed', error);
            alert('Errore durante la preparazione del messaggio. Riprova.');
        } finally {
            setIsOpening(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[92vh] overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 sm:zoom-in-95">
                <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-emerald-50">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <MessageCircle size={20} />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-slate-800 truncate">WhatsApp</h3>
                            <p className="text-sm text-slate-600 truncate">{clientName}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-red-500 p-2 rounded-full hover:bg-white/80">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto flex-1">
                    <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                        <Phone size={16} className="text-slate-400 shrink-0" />
                        <span className={normalizedPhone ? 'font-medium text-slate-800' : 'text-amber-700'}>
                            {displayPhone}
                        </span>
                    </div>

                    {!normalizedPhone && (
                        <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                            <AlertCircle size={16} className="shrink-0 mt-0.5" />
                            <span>Aggiungi il numero di telefono del cliente per inviare messaggi WhatsApp.</span>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                            Modello messaggio
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {templates.map((template) => (
                                <button
                                    key={template.id}
                                    type="button"
                                    onClick={() => handleTemplateChange(template.id)}
                                    className={`text-left p-3 rounded-xl border-2 transition-all ${
                                        selectedTemplate === template.id
                                            ? 'border-emerald-500 bg-emerald-50'
                                            : 'border-slate-100 bg-white hover:border-slate-200'
                                    }`}
                                >
                                    <div className="font-bold text-sm text-slate-800">{template.label}</div>
                                    <div className="text-xs text-slate-500 mt-0.5">{template.description}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {selectedTemplate === 'ddt' && (
                        <div className="flex items-start gap-2 text-sm text-blue-800 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                            <Paperclip size={16} className="shrink-0 mt-0.5" />
                            <span>
                                Il PDF della Dichiarazione di Vendita verrà scaricato automaticamente.
                                Allegalo manualmente nella chat WhatsApp prima di inviare.
                            </span>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                            Messaggio
                        </label>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={5}
                            className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-500 resize-none"
                            placeholder="Scrivi il messaggio..."
                        />
                    </div>
                </div>

                <div className="p-5 border-t border-slate-100 flex gap-3 bg-slate-50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all"
                    >
                        Annulla
                    </button>
                    <button
                        type="button"
                        onClick={handleOpenWhatsApp}
                        disabled={!normalizedPhone || isOpening}
                        className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
                    >
                        {isOpening ? (
                            <><Loader2 size={18} className="animate-spin" /> Preparazione...</>
                        ) : (
                            <><MessageCircle size={18} /> Apri WhatsApp</>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};
