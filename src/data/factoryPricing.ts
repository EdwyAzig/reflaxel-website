import { translate as tr, getIntlLocale } from '@/i18n/core';
export type FactoryPlanId='factory';
export type FactoryAddonId='portal';
export type FactorySelection={plan:FactoryPlanId;departments:number;standard:number;fixed:number;entry:'standard'|'pilot';addons:FactoryAddonId[];erp:boolean};
export const factorySetupAmounts={standard:1250,signing:625,acceptance:625,pilot:290} as const;
export const factoryPlans=[{id:'factory',name:'RE: Factory OS',tier:'COMPLETE',base:150,perDepartment:100,description:tr('Un sistema operativo completo, con un canone per reparto.'),features:[tr('Schede commesse digitali'),tr('Avanzamento delle lavorazioni'),tr('Comunicazioni e richieste tra reparti'),tr('Richieste logistiche e muletto'),tr('Workflow e prerequisiti tra reparti'),tr('Gestione del controllo qualità'),tr('Segnalazione problemi e anomalie'),tr('Dashboard del responsabile'),tr('Report e statistiche standard'),tr('Gestione base del magazzino'),tr('Esportazione dei dati nei formati concordati'),tr('Assistenza ordinaria e aggiornamenti di sicurezza')]}] as const;
export const factoryAddons=[{id:'portal',price:79,name:tr('Portale clienti e fornitori'),description:tr('Accessi e processi esterni da progettare con la tua azienda.')}] as const;
export const initialFactorySelection=():FactorySelection=>({plan:'factory',departments:4,standard:4,fixed:0,entry:'standard',addons:[],erp:false});
export function factoryMoney(value:number){return new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);}
export function factoryQuote(selection:FactorySelection){
 const plan=factoryPlans[0],pilot=selection.entry==='pilot'&&selection.departments===2;
 const coreMonthly=selection.departments>12?null:150+100*selection.departments;
 const addonsMonthly=factoryAddons.filter(item=>selection.addons.includes(item.id)).reduce((sum,item)=>sum+item.price,0);
 const monthly=coreMonthly===null?null:coreMonthly+addonsMonthly,hardware=selection.standard*249+selection.fixed*289;
 const activation=pilot?{min:factorySetupAmounts.pilot,max:factorySetupAmounts.pilot}:selection.departments===4?{min:factorySetupAmounts.standard,max:factorySetupAmounts.standard}:null;
 const initial=activation?{min:activation.min+hardware,max:activation.max+hardware}:null;
 const trial=pilot&&monthly!==null?290+2*monthly+hardware:null;
 const paymentSchedule=!pilot&&selection.departments===4?{signing:factorySetupAmounts.signing,acceptance:factorySetupAmounts.acceptance}:null;
 const pilotUpgrade=pilot?{credit:factorySetupAmounts.pilot,signing:factorySetupAmounts.signing-factorySetupAmounts.pilot,acceptance:factorySetupAmounts.acceptance,total:factorySetupAmounts.standard-factorySetupAmounts.pilot}:null;
 return {paymentSchedule,pilotUpgrade,plan,pilot,coreMonthly,addonsMonthly,monthly,annual:monthly===null?null:monthly*12,hardware,activation,initial,trial,from:addonsMonthly>0,integrations:selection.erp};
}
export function parseFactorySelection(params:URLSearchParams):FactorySelection|undefined{
 if(params.get('service')!=='factory'||!['connect','flow','factory'].includes(params.get('factoryPlan')??''))return undefined;
 const number=(key:string,min:number,max:number)=>{const raw=params.get(key);if(raw===null||!/^\d+$/.test(raw))return undefined;const value=Number(raw);return Number.isSafeInteger(value)&&value>=min&&value<=max?value:undefined;};
 const departments=number('factoryDepartments',1,24),standard=number('factoryStandard',0,60),fixed=number('factoryFixed',0,60);
 const entry=params.get('factoryEntry')??'standard';if(entry!=='standard'&&entry!=='pilot')return undefined;
 const addons=(params.get('factoryAddons')??'').split(',').filter(Boolean);if(new Set(addons).size!==addons.length||addons.some(id=>!factoryAddons.some(item=>item.id===id)))return undefined;
 const flag=(key:string)=>{const value=params.get(key);return value===null||value==='0'?false:value==='1'?true:undefined;};const erp=flag('factoryERP');if(params.has('factoryPLC')&&params.get('factoryPLC')!=='0')return undefined;
 return departments===undefined||standard===undefined||fixed===undefined||erp===undefined||entry==='pilot'&&departments!==2?undefined:{plan:'factory',departments,standard,fixed,entry,addons:addons as FactoryAddonId[],erp};
}
export function factoryContactPath(selection:FactorySelection){return '/?'+new URLSearchParams({service:'factory',factoryPlan:'factory',factoryDepartments:String(selection.departments),factoryStandard:String(selection.standard),factoryFixed:String(selection.fixed),factoryEntry:selection.entry,factoryAddons:selection.addons.join(','),factoryERP:selection.erp?'1':'0'})+'#contatti';}
export function factoryActivationLabel(selection:FactorySelection){const activation=factoryQuote(selection).activation;return activation?factoryMoney(activation.min):tr('Da preventivare');}
export function factorySelectionSummary(selection:FactorySelection){
 const quote=factoryQuote(selection),vat=tr('+ IVA');
 return [tr('Configurazione fabbrica')+': RE: Factory OS',tr('Formula')+': '+(quote.pilot?tr('Pilota 60 giorni · 2 reparti'):tr('Avvio standard')),selection.departments+' '+tr('reparti'),tr('Software completo mensile')+': '+(quote.coreMonthly===null?tr('Su preventivo'):factoryMoney(quote.coreMonthly)+' '+tr('/mese + IVA')),...factoryAddons.filter(item=>selection.addons.includes(item.id)).map(item=>item.name+': '+tr('Da')+' '+factoryMoney(item.price)+' '+tr('/mese + IVA')),tr('Totale mensile indicativo')+': '+(quote.monthly===null?tr('Su preventivo'):(quote.from?tr('Da')+' ':'')+factoryMoney(quote.monthly)+' '+tr('/mese + IVA')),quote.pilot?tr('Due mensilità nel pilota')+': '+(quote.from?tr('Da')+' ':'')+factoryMoney(quote.monthly!*2)+' '+vat:tr('Software annuo')+': '+(quote.annual===null?tr('Su preventivo'):(quote.from?tr('Da')+' ':'')+factoryMoney(quote.annual)+' '+vat),tr('Postazioni Standard')+': '+selection.standard+' × '+factoryMoney(249),tr('Postazioni Fisse')+': '+selection.fixed+' × '+factoryMoney(289),tr('Hardware una tantum')+': '+factoryMoney(quote.hardware)+' '+vat,tr('Attivazione software')+': '+factoryActivationLabel(selection)+' '+vat,...(quote.paymentSchedule?[tr('Alla firma')+': '+factoryMoney(quote.paymentSchedule.signing)+' '+vat,tr('Al collaudo concordato')+': '+factoryMoney(quote.paymentSchedule.acceptance)+' '+vat]:[]),...(quote.trial!==null?[tr('Totale pilota con hardware selezionato')+': '+(quote.from?tr('Da')+' ':'')+factoryMoney(quote.trial)+' '+vat,tr('Passaggio a 4 reparti: attivazione residua €960 + IVA, con credito di €290 già versati.'),tr('Dopo il pilota: €335 + IVA alla firma del passaggio e €625 + IVA al collaudo concordato.')]:[]),...(selection.erp?[tr('Integrazione ERP esterno: preventivo una tantum')]:[]),tr('Proposta indicativa da confermare. Add-on da validare per costi, volumi e servizi ricorrenti. Installazione, cablaggio, sviluppi nuovi e integrazioni non sono inclusi nei totali numerici.')].join('\n');
}
