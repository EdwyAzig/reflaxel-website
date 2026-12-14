// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { readVatNumber } from '@/services/businessDetails';
import type { Client, Workspace, Sale, Receipt, Referral, Program, Service, SaleStatus } from './types';
export const uid=()=>crypto.randomUUID();
export const now=()=>new Date().toISOString();
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
export const euro=(cents:number)=>new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR'}).format(cents/100);
export const addDays=(date:string,days:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
export const programs:Record<Program,string>={referral:tr("Referral clienti"),affiliate:tr("Affiliati"),solution:tr("Solution partner"),supplier:tr("Fornitori")};
export const saleStatuses={quote:tr("Preventivo"),active:tr("Attivo"),completed:tr("Completato"),cancelled:tr("Annullato")};
export const stages={brief:tr("Brief e materiali"),design:tr("Design"),development:tr("Sviluppo / produzione"),review:tr("In revisione"),delivered:tr("Consegnato")};
export function money(value:string){const normalized=value.trim().replace(',','.');if(!/^\d{1,8}(\.\d{1,2})?$/.test(normalized))throw new Error(tr("Inserisci un importo positivo con al massimo due decimali."));return Math.round(Number(normalized)*100);}
function requireThat(condition:unknown,message:string):asserts condition{if(!condition)throw new Error(message);}
export function emptyWorkspace():Workspace{return {version:1,revision:0,updatedAt:now(),clients:[],leads:[],sales:[],projects:[],partners:[],referrals:[],receipts:[],commissions:[],settlements:[],credits:[],tickets:[],materials:[]};}
export function addClient(d:Workspace,input:Omit<Client,'id'|'createdAt'|'origin'> & {origin?:Client['origin']}){
 requireThat(input.name.trim(),tr("Scrivi il nome del cliente."));
 if(input.email)requireThat(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email),tr("Indirizzo email non valido."));
 const c:Client={...input,id:uid(),name:input.name.trim(),email:input.email.trim().toLowerCase(),origin:input.origin??'manual',createdAt:now()};
 d.clients.push(c);return c;
}
export function convertLead(d:Workspace,id:string){
 const lead=d.leads.find(l=>l.id===id);requireThat(lead,tr("Richiesta non trovata."));
 if(lead.clientId)return lead.clientId;
 const vat = readVatNumber(lead.business?.vatNumber ?? '')?.normalized;
 let client = vat ? d.clients.find(c => readVatNumber(c.business?.vatNumber ?? '')?.normalized === vat) : undefined;
 client ??= d.clients.find(c => lead.email && c.email.toLowerCase() === lead.email.toLowerCase());
 if(!client)client=addClient(d,{name:lead.company||lead.business?.legalName||lead.name,email:lead.email,phone:lead.phone,website:'',business:lead.business,notes:[lead.message,lead.service?tr("Servizio richiesto: ")+lead.service:'',lead.summary].filter(Boolean).join('\n\n'),origin:'lead'});
 lead.clientId=client.id;lead.status='converted';return client.id;
}
export function promoCount(d:Workspace){return new Set(d.sales.filter(s=>s.promo&&s.status!=='quote'&&s.status!=='cancelled').map(s=>s.clientId)).size;}
export function addSale(d:Workspace,clientId:string,service:Service,startDate:string){
 requireThat(d.clients.some(c=>c.id===clientId),tr("Scegli un cliente."));
 const sale:Sale={id:uid(),clientId,serviceId:service.id,title:service.name,setupCents:service.setupCents,monthlyCents:service.monthlyCents,minimumMonths:service.minimumMonths,startDate,status:'quote',promo:!!service.promo,createdAt:now()};
 d.sales.push(sale);
 d.projects.push({id:uid(),saleId:sale.id,clientId,name:service.name,stage:'brief',dueDate:'',clientNote:'',internalNote:''});
 return sale;
}
export function updateSaleStatus(d:Workspace,id:string,status:SaleStatus){
 const sale=d.sales.find(s=>s.id===id);requireThat(sale,tr("Vendita non trovata."));
 requireThat(sale.status!=='cancelled',tr("Una vendita annullata non si riattiva: crea una nuova proposta."));
 if(sale.status!=='quote')requireThat(status!=='quote',tr("Una vendita confermata non torna preventivo."));
 if(sale.status==='quote'&&status==='completed')throw new Error(tr("Conferma prima l’acquisto."));
 if(sale.status==='quote'&&status==='active'&&sale.promo){
  const same=d.sales.some(s=>s.id!==id&&s.clientId===sale.clientId&&s.promo&&s.status!=='quote'&&s.status!=='cancelled');
  requireThat(!same,tr("Questo cliente ha già utilizzato la promo. Crea una proposta a listino."));
  requireThat(promoCount(d)<5,tr("I cinque posti sono esauriti. Aggiorna il preventivo ai prezzi di listino."));
 }
 sale.status=status;
 if(status==='cancelled'){
  for(const c of d.credits.filter(c=>c.kind==='grant'&&d.referrals.some(r=>r.id===c.referralId&&r.saleId===id))){
   if(!d.credits.some(v=>v.id==='reversal-'+c.id))d.credits.push({...c,id:'reversal-'+c.id,kind:'reversal',amountCents:-c.amountCents,date:today(),note:tr("Storno per vendita annullata")});
  }
 }
}
export function addPartner(d:Workspace,clientId:string,program:Program,rateBps:number,agreement:string){
 requireThat(d.clients.some(c=>c.id===clientId),tr("Scegli un’anagrafica."));
 requireThat(!d.partners.some(p=>p.clientId===clientId&&p.program===program),tr("Questo programma è già presente per il cliente."));
 requireThat(Number.isInteger(rateBps)&&rateBps>=0&&rateBps<=2000,tr("Percentuale partner tra 0 e 20%."));
 const rate=program==='affiliate'?1500:program==='solution'?rateBps:0;
 requireThat(program!=='solution'||!!agreement.trim(),tr("Descrivi l’accordo che giustifica la percentuale partner."));
 const p={id:uid(),clientId,program,rateBps:rate,agreement,active:true};d.partners.push(p);return p;
}
export function addReferral(d:Workspace,partnerId:string,saleId:string,date:string){
 const p=d.partners.find(p=>p.id===partnerId&&p.active),s=d.sales.find(s=>s.id===saleId);
 requireThat(p&&s,tr("Scegli un partner attivo e una vendita."));
 requireThat(p.program!=='supplier',tr("I fornitori hanno un accordo dedicato, senza commissione automatica."));
 requireThat(p.clientId!==s.clientId,tr("Gli auto-referral non sono consentiti."));
 requireThat(!d.referrals.some(r=>r.clientId===s.clientId),tr("Esiste già una segnalazione per questo cliente."));
 const first=d.sales.filter(v=>v.clientId===s.clientId&&v.status!=='cancelled').sort((a,b)=>a.startDate.localeCompare(b.startDate))[0];
 requireThat(first?.id===s.id,tr("Attribuisci la prima vendita del cliente."));
 requireThat(date<=s.startDate,tr("La segnalazione non può seguire l’avvio della prima vendita."));
 if(['affiliate','solution'].includes(p.program))requireThat(s.startDate<=addDays(date,90),tr("La prima vendita deve avvenire entro 90 giorni dalla segnalazione."));
 const c=d.clients.find(c=>c.id===s.clientId)!;
 requireThat(c.origin!=='portfolio',tr("Questo è un cliente storico già presente nel portfolio."));
 requireThat(c.createdAt.slice(0,10)>=date,tr("Questo cliente era già presente nel CRM prima della segnalazione."));
 const r:Referral={id:uid(),partnerId,clientId:s.clientId,saleId,date,validated:false,rateBps:p.rateBps};
 d.referrals.push(r);return r;
}
export function creditEligibility(d:Workspace,r:Referral,date=today()){
 const s=d.sales.find(s=>s.id===r.saleId),p=d.partners.find(p=>p.id===r.partnerId);
 return !!s&&!!p&&p.program==='referral'&&r.validated&&['active','completed'].includes(s.status)&&date>=addDays(s.startDate,60);
}
export function grantReferralCredits(d:Workspace,id:string,date=today()){
 const r=d.referrals.find(r=>r.id===id);requireThat(r&&creditEligibility(d,r,date),tr("Servono vendita confermata, verifica e 60 giorni completati."));
 const p=d.partners.find(p=>p.id===r.partnerId)!;
 for(const clientId of [p.clientId,r.clientId]){
  const key='grant-'+r.id+'-'+clientId;
  if(!d.credits.some(c=>c.id===key))d.credits.push({id:key,clientId,referralId:r.id,amountCents:25000,kind:'grant',date,note:tr("Credito commerciale referral — non denaro")});
 }
}
export const creditBalance=(d:Workspace,clientId:string)=>d.credits.filter(c=>c.clientId===clientId).reduce((sum,c)=>sum+c.amountCents,0);
export function useCredit(d:Workspace,clientId:string,amountCents:number,note:string){
 requireThat(Number.isSafeInteger(amountCents)&&amountCents>0&&amountCents<=creditBalance(d,clientId),tr("Importo superiore al credito disponibile."));
 requireThat(note.trim(),tr("Indica il documento o il servizio su cui usi il credito."));
 d.credits.push({id:uid(),clientId,referralId:'',amountCents:-amountCents,kind:'use',date:today(),note});
}
function commissionFor(d:Workspace,payment:Receipt){
 if(payment.kind!=='recurring'||payment.refundOf)return;
 const s=d.sales.find(s=>s.id===payment.saleId)!;
 if(!s||s.status==='cancelled')return;
 const r=d.referrals.find(r=>r.saleId===s.id&&r.validated);
 if(!r)return;const p=d.partners.find(p=>p.id===r.partnerId);
 if(!p||!['affiliate','solution'].includes(p.program))return;
 const a=s.startDate.slice(0,7).split('-').map(Number),b=payment.period.split('-').map(Number);
 const months=(b[0]-a[0])*12+b[1]-a[1];
 if(months<0||months>=12)return;
 const amount=Math.round(payment.amountCents*r.rateBps/10000);
 if(!amount||d.commissions.some(c=>c.id==='commission-'+payment.id))return;
 d.commissions.push({id:'commission-'+payment.id,partnerId:p.id,referralId:r.id,receiptId:payment.id,amountCents:amount,dueDate:addDays(payment.date,45)});
 const refund=d.receipts.find(v=>v.refundOf===payment.id);
 if(refund&&!d.commissions.some(c=>c.id==='refund-commission-'+payment.id))d.commissions.push({id:'refund-commission-'+payment.id,partnerId:p.id,referralId:r.id,receiptId:refund.id,amountCents:-amount,dueDate:refund.date});
}
export function validateReferral(d:Workspace,id:string){const r=d.referrals.find(r=>r.id===id);requireThat(r,tr("Segnalazione non trovata."));r.validated=true;for(const pay of d.receipts.filter(v=>v.saleId===r.saleId))commissionFor(d,pay);}
export function addReceipt(d:Workspace,input:Omit<Receipt,'id'|'refundOf'>){
 const sale=d.sales.find(s=>s.id===input.saleId);requireThat(sale&&['active','completed'].includes(sale.status),tr("Conferma la vendita prima di registrare l’incasso."));
 requireThat(Number.isSafeInteger(input.amountCents)&&input.amountCents>0,tr("Importo incassato non valido."));
 requireThat(input.date>=sale.startDate,tr("L’incasso non può precedere l’avvio della vendita."));
 requireThat(input.date<=today(),tr("Registra solo incassi già avvenuti."));
 if(input.kind==='recurring')requireThat(/^\d{4}-\d{2}$/.test(input.period)&&input.period>=sale.startDate.slice(0,7),tr("Indica il mese di competenza."));
 const duplicate=d.receipts.some(p=>p.saleId===input.saleId&&p.kind===input.kind&&(input.kind==='setup'||p.period===input.period)&&!p.refundOf&&!d.receipts.some(v=>v.refundOf===p.id));
 requireThat(!duplicate,tr("Incasso già registrato per questa voce e periodo. Stornalo prima di sostituirlo."));
 const pay:Receipt={...input,id:uid()};d.receipts.push(pay);commissionFor(d,pay);return pay;
}
export function refundReceipt(d:Workspace,id:string,date=today()){
 const pay=d.receipts.find(p=>p.id===id);requireThat(pay&&!pay.refundOf,tr("Incasso non trovato."));
 requireThat(!d.receipts.some(p=>p.refundOf===id),tr("Questo incasso è già stato stornato."));
 requireThat(date>=pay.date&&date<=today(),tr("Registra uno storno già avvenuto, successivo all’incasso."));
 const refund:Receipt={...pay,id:uid(),amountCents:-pay.amountCents,date,refundOf:id};d.receipts.push(refund);
 const c=d.commissions.find(c=>c.receiptId===id);
 if(c)d.commissions.push({...c,id:'refund-commission-'+id,receiptId:refund.id,amountCents:-c.amountCents,dueDate:date});
}
export const commissionBalance=(d:Workspace,partnerId:string)=>d.commissions.filter(c=>c.partnerId===partnerId).reduce((n,c)=>n+c.amountCents,0)-d.settlements.filter(s=>s.partnerId===partnerId).reduce((n,s)=>n+s.amountCents,0);
export const payable=(d:Workspace,partnerId:string,date=today())=>Math.max(0,d.commissions.filter(c=>c.partnerId===partnerId&&(c.dueDate<=date||c.amountCents<0)).reduce((n,c)=>n+c.amountCents,0)-d.settlements.filter(s=>s.partnerId===partnerId).reduce((n,s)=>n+s.amountCents,0));
export function settle(d:Workspace,partnerId:string,amountCents:number,date:string,note:string){
 requireThat(date<=today(),tr("La liquidazione deve essere già avvenuta."));
 requireThat(Number.isSafeInteger(amountCents)&&amountCents>0&&amountCents<=payable(d,partnerId,date),tr("Importo superiore al liquidabile maturato."));
 requireThat(note.trim(),tr("Indica il riferimento della liquidazione già effettuata."));
 d.settlements.push({id:uid(),partnerId,amountCents,date,note});
}
export function summary(d:Workspace){return {clients:d.clients.length,active:d.sales.filter(s=>s.status==='active').length,mrr:d.sales.filter(s=>s.status==='active').reduce((n,s)=>n+s.monthlyCents,0),received:d.receipts.reduce((n,r)=>n+r.amountCents,0),leads:d.leads.filter(l=>l.status==='new').length,openTickets:d.tickets.filter(t=>t.status!=='closed').length,liability:d.partners.reduce((n,p)=>n+Math.max(0,commissionBalance(d,p.id)),0)};}
