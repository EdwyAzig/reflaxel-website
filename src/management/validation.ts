// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { Workspace } from './types';
const keys=['clients','leads','sales','projects','partners','referrals','receipts','commissions','settlements','credits','tickets','materials'] as const;
function fail():never{throw new Error(tr("Backup non valido o incompatibile. Nessun dato è stato sostituito."));}
function text(v:unknown,max=50000){return typeof v==='string'&&v.length<=max;}
function date(v:unknown){return text(v,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v as string)&&Number.isFinite(Date.parse(v as string))&&new Date((v as string)+'T12:00:00Z').toISOString().slice(0,10)===v;}
function cents(v:unknown){return Number.isSafeInteger(v)&&Math.abs(v as number)<=10000000000;}
function id(v:unknown){return text(v,150)&&!!v;}
export function safeWebsite(value:string){if(!value.trim())return '';try{const raw=value.trim();if(/^[a-z][a-z\d+.-]*:/i.test(raw)&&!/^https?:\/\//i.test(raw))return '';const u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function validBusiness(value: unknown) {
 if (value === undefined) return true;
 if (!value || typeof value !== 'object') return false;
 const record = value as Record<string, unknown>;
 return text(record.vatNumber, 40) && text(record.legalName, 200) && text(record.registeredOffice, 300);
}
export function validateWorkspace(input:unknown):Workspace{
 if(!input||typeof input!=='object')return fail();const d=input as Workspace;
 if(d.version!==1||!Number.isSafeInteger(d.revision)||!text(d.updatedAt,40)||!Number.isFinite(Date.parse(d.updatedAt)))return fail();
 const seen=new Set<string>();
 for(const key of keys){if(!Array.isArray(d[key])||d[key].length>20000)return fail();for(const row of d[key]){if(!row||!id(row.id)||seen.has(row.id))return fail();seen.add(row.id);}}
 const clients=new Set(d.clients.map(c=>c.id)),sales=new Set(d.sales.map(s=>s.id)),partners=new Set(d.partners.map(p=>p.id)),refs=new Set(d.referrals.map(r=>r.id)),receipts=new Set(d.receipts.map(p=>p.id));
 for(const c of d.clients)if(!text(c.name,200)||!c.name.trim()||![c.email,c.phone,c.website,c.notes,c.createdAt].every(v=>text(v))||!['manual','portfolio','lead'].includes(c.origin))return fail();
 for(const row of [...d.clients, ...d.leads])if(!validBusiness(row.business))return fail();
 for(const c of d.clients)if(c.rebitesRequested!==undefined&&typeof c.rebitesRequested!=='boolean')return fail();
 for(const c of d.clients)if(c.rebitesAccount){const a=c.rebitesAccount;if(typeof a!=='object'||Object.keys(a).some(k=>!['userId','email','createdAt'].includes(k))||!text(a.userId,36)||!/^[a-f0-9-]{36}$/i.test(a.userId)||!text(a.email,150)||!/^\S+@\S+\.\S+$/.test(a.email)||!text(a.createdAt,40)||!Number.isFinite(Date.parse(a.createdAt)))return fail();}
 for(const l of d.leads)if(![l.fingerprint,l.name,l.company,l.email,l.phone,l.message,l.service,l.program,l.summary,l.createdAt].every(v=>text(v))||!['new','qualified','converted','archived'].includes(l.status)||(l.clientId&&!clients.has(l.clientId)))return fail();
 for(const s of d.sales)if(!clients.has(s.clientId)||![s.title,s.serviceId,s.createdAt].every(v=>text(v))||!cents(s.setupCents)||s.setupCents<0||!cents(s.monthlyCents)||s.monthlyCents<0||!Number.isInteger(s.minimumMonths)||s.minimumMonths<0||s.minimumMonths>120||!date(s.startDate)||typeof s.promo!=='boolean'||!['quote','active','completed','cancelled'].includes(s.status))return fail();
 for(const p of d.projects)if(!clients.has(p.clientId)||!d.sales.some(s=>s.id===p.saleId&&s.clientId===p.clientId)||![p.name,p.clientNote,p.internalNote].every(v=>text(v))||!['brief','design','development','review','delivered'].includes(p.stage)||(p.dueDate&&!date(p.dueDate)))return fail();
 for(const p of d.partners)if(!clients.has(p.clientId)||!['referral','affiliate','solution','supplier'].includes(p.program)||!Number.isInteger(p.rateBps)||p.rateBps<0||p.rateBps>2000||(p.program==='affiliate'&&p.rateBps!==1500)||(['supplier','referral'].includes(p.program)&&p.rateBps!==0)||!text(p.agreement)||typeof p.active!=='boolean')return fail();
 for(const r of d.referrals)if(!partners.has(r.partnerId)||!clients.has(r.clientId)||!d.sales.some(s=>s.id===r.saleId&&s.clientId===r.clientId)||!date(r.date)||typeof r.validated!=='boolean'||!Number.isInteger(r.rateBps)||r.rateBps<0||r.rateBps>2000)return fail();
 for(const p of d.receipts)if(!sales.has(p.saleId)||!cents(p.amountCents)||p.amountCents===0||!date(p.date)||!['setup','recurring'].includes(p.kind)||!text(p.period,7)||(p.kind==='recurring'&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.period))||(p.refundOf&&!d.receipts.some(r=>r.id===p.refundOf&&!r.refundOf&&r.saleId===p.saleId&&r.amountCents===-p.amountCents))||(!p.refundOf&&p.amountCents<0))return fail();
 for(const c of d.commissions)if(!partners.has(c.partnerId)||!refs.has(c.referralId)||!receipts.has(c.receiptId)||!cents(c.amountCents)||!date(c.dueDate))return fail();
 for(const s of d.settlements)if(!partners.has(s.partnerId)||!cents(s.amountCents)||s.amountCents<=0||!date(s.date)||!text(s.note))return fail();
 for(const c of d.credits)if(!clients.has(c.clientId)||(c.referralId&&!refs.has(c.referralId))||!cents(c.amountCents)||!['grant','use','reversal'].includes(c.kind)||!date(c.date)||!text(c.note))return fail();
 for(const t of d.tickets)if(!clients.has(t.clientId)||![t.subject,t.body,t.reply,t.createdAt].every(v=>text(v))||!['open','progress','closed'].includes(t.status))return fail();
 for(const a of d.materials)if(!clients.has(a.clientId)||!text(a.name,300)||!['image/png','image/jpeg','image/webp','application/pdf'].includes(a.mime)||!text(a.src,12000000)||!new RegExp('^data:'+a.mime.replace('/','\\/')+';base64,[A-Za-z0-9+/=]+$').test(a.src)||!text(a.createdAt,40))return fail();
 const unique=(list:string[])=>new Set(list).size===list.length;
 if(!unique(d.partners.map(p=>p.clientId+':'+p.program))||!unique(d.referrals.map(r=>r.clientId))||!unique(d.receipts.filter(p=>p.refundOf).map(p=>p.refundOf!))||!unique(d.commissions.map(c=>c.receiptId)))return fail();
 for(const r of d.referrals){const p=d.partners.find(p=>p.id===r.partnerId)!;const s=d.sales.find(s=>s.id===r.saleId)!;if(p.clientId===r.clientId||r.date>s.startDate||(['affiliate','solution'].includes(p.program)&&new Date(s.startDate+'T12:00:00Z').getTime()-new Date(r.date+'T12:00:00Z').getTime()>90*86400000)||(['referral','supplier'].includes(p.program)&&r.rateBps!==0)||(p.program==='affiliate'&&r.rateBps!==1500))return fail();}
 for(const c of d.commissions){const r=d.referrals.find(r=>r.id===c.referralId)!;const pay=d.receipts.find(p=>p.id===c.receiptId)!;if(c.partnerId!==r.partnerId||pay.saleId!==r.saleId||pay.kind!=='recurring'||c.amountCents!==Math.sign(pay.amountCents)*Math.round(Math.abs(pay.amountCents)*r.rateBps/10000))return fail();}
 for(const c of d.credits)if((c.kind==='grant'&&c.amountCents!==25000)||(c.kind==='use'&&c.amountCents>=0)||(c.kind==='reversal'&&c.amountCents!==-25000))return fail();
 return JSON.parse(JSON.stringify(d)) as Workspace;
}
export function clientSnapshot(d:Workspace,clientId:string){
 const client=d.clients.find(c=>c.id===clientId);if(!client)throw new Error(tr("Cliente non trovato."));
 const partnerIds=new Set(d.partners.filter(p=>p.clientId===clientId).map(p=>p.id));
 return {format:'reflaxel-client',version:1,exportedAt:new Date().toISOString(),client:{...client,notes:undefined},sales:d.sales.filter(s=>s.clientId===clientId),projects:d.projects.filter(p=>p.clientId===clientId).map(p=>({...p,internalNote:undefined})),materials:d.materials.filter(a=>a.clientId===clientId),tickets:d.tickets.filter(t=>t.clientId===clientId),credits:d.credits.filter(c=>c.clientId===clientId),partners:d.partners.filter(p=>p.clientId===clientId),referrals:d.referrals.filter(r=>partnerIds.has(r.partnerId)).map(r=>({id:r.id,date:r.date,validated:r.validated,reference:r.clientId.slice(0,8)})),commissions:d.commissions.filter(c=>partnerIds.has(c.partnerId)),settlements:d.settlements.filter(s=>partnerIds.has(s.partnerId))};
}
