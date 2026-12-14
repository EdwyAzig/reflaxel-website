import { company } from '@/data/company';
import { translate as tr } from '@/i18n/core';
import type { ContactFormData } from './contact';
import {contactKind, contactKinds} from '@/data/contactFields';

export type ContactChannel='email'|'whatsapp';
export function validContactRequest(data:ContactFormData,channel:ContactChannel){
 const email=data.email.trim();return !!data.name.trim()&&data.privacy===true&&(channel==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email):!email||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
}
export function contactRequestText(data:ContactFormData){
 const services:Record<string,string>={sites:tr('Siti web'),marketing:'Marketing',software:tr('Software e gestionale'),factory:tr('Fabbriche e produzione'),growth:'Growth Hub',custom:tr('Una piattaforma su misura'),ecosystem:tr('Un progetto completo'),undecided:tr('Da definire')};
 return [tr('Richiesta dal sito RE: Flaxel'),tr('Nome')+': '+data.name.trim(),data.company?tr('Azienda')+': '+data.company:undefined,data.email?tr('Email')+': '+data.email:undefined,data.phone?tr('Telefono')+': '+data.phone:undefined,data.vatNumber?tr('Partita IVA')+': '+data.vatNumber:undefined,data.legalName?tr('Ragione sociale')+': '+data.legalName:undefined,data.registeredOffice?tr('Sede legale')+': '+data.registeredOffice:undefined,tr('Servizio')+': '+(services[data.service??'undecided']??data.service),data.service==='growth'&&data.program?tr('Programma')+': '+data.program:undefined,data.service==='software'&&data.package?tr('Piano software')+': '+data.package:undefined,data.service==='software'&&data.operators?tr('Operatori')+': '+data.operators:undefined,data.websiteSummary,data.marketingSummary,data.message].filter(Boolean).join('\n\n');
}
export function contactWhatsAppUrl(data:ContactFormData){const text=contactRequestText(data);if(text.length>6000)throw new Error('whatsapp-length');return 'https://wa.me/39'+company.contact.phone+'?text='+encodeURIComponent(text);}
export function contactEmailUrl(data:ContactFormData){return 'mailto:'+company.contact.email+'?subject='+encodeURIComponent(tr(contactKinds[contactKind(data)].label)+' — '+data.name.trim())+'&body='+encodeURIComponent(contactRequestText(data));}
