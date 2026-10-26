import { marketingMinimumMonths, marketingBundles, investmentGoals, investmentSectors, investmentBudgets, type MarketingBundleId, type InvestmentGoal, type InvestmentSector, type InvestmentBudget } from './marketingInvestment';
import { parseCreativeBrief, creativeBriefSummary, type CreativeBrief } from './marketingCreative';
export type MarketingTerm=3|6;
export type AdChannelId='meta'|'tiktok'|'google';
export interface ContentPlan {id:string;name:string;posts:string;price3:number;price6:number;note:string;reels:string;featured?:boolean}
export const contentPlans:readonly ContentPlan[]=[
 {id:'presenza',name:'Presenza',posts:'4–6',price3:200,price6:180,note:'Un presidio costante, con un mix concordato di post e contenuti brevi.',reels:'Fino a 1 video breve con montaggio semplice'},
 {id:'crescita',name:'Crescita',posts:'8',price3:290,price6:260,note:'Più spazio a prodotti, lavori, offerte e persone.',reels:'Fino a 2 video brevi con montaggio semplice',featured:true},
 {id:'continuita',name:'Continuità',posts:'12',price3:390,price6:350,note:'Un calendario più ricco, con rubriche e contenuti ricorrenti.',reels:'Fino a 3 video brevi con montaggio semplice'},
 {id:'intensivo',name:'Intensivo',posts:'16',price3:490,price6:440,note:'Una presenza frequente per chi ha molto da raccontare.',reels:'Fino a 4 video brevi con montaggio semplice'},
];
export const contentPrice=(plan:ContentPlan,months:MarketingTerm)=>months===6?plan.price6:plan.price3;
export interface AdChannel {id:AdChannelId;name:string;short:string;tag:string;title:string;description:string;management:number;budgets:readonly number[];centralCpl:number;steps:readonly string[];note:string;source:string;sourceLabel:string}
export const adChannels:readonly AdChannel[]=[
 {id:'meta',name:'Instagram + Facebook',short:'Meta Ads',tag:'FARTI SCOPRIRE, PRIMA DELLA RICERCA',title:'Le immagini giuste, davanti alle persone giuste.',description:'Post, caroselli e video sponsorizzati su Instagram e Facebook, con un obiettivo definito: richieste, messaggi o visite utili.',management:200,budgets:[150,300,450],centralCpl:40,steps:['Definiamo offerta, zona e pubblico.','Adattiamo i materiali e prepariamo gli annunci.','Controlliamo richieste, costi e qualità dei contatti.'],note:'Il budget media è pagato dal cliente a Meta. Le medie giornaliere qui sotto sono esempi su 30 giorni, non limiti di spesa giornalieri della piattaforma.',source:'https://www.facebookblueprint.com/student/path/246731-ads-delivery-optimization',sourceLabel:'Meta Blueprint: pianificare il budget'},
 {id:'tiktok',name:'TikTok',short:'TikTok Ads',tag:'VIDEO CHE SI FANNO NOTARE',title:'Un buon video può aprire una conversazione.',description:'Campagne video per raccontare prodotti e servizi con un linguaggio adatto a TikTok. Si parte da video forniti dal cliente e da un pubblico coerente.',management:250,budgets:[750,1200,1800],centralCpl:60,steps:['Scegliamo obiettivo, pubblico e angolo creativo.','Prepariamo varianti brevi da video già disponibili.','Testiamo le creatività e leggiamo i risultati.'],note:'I minimi ufficiali sono espressi in USD: oltre $20/giorno per gruppo annunci e oltre $50 se si imposta un budget giornaliero di campagna. I vincoli dell’account in EUR vanno verificati prima dell’avvio. Gli importi proposti non sono minimi ufficiali né un budget ottimale garantito.',source:'https://ads.tiktok.com/resources/help/article/budget?lang=en',sourceLabel:'TikTok: budget e minimi ufficiali'},
 {id:'google',name:'Ricerca Google',short:'Google Ads',tag:'ESSERCI QUANDO TI STANNO CERCANDO',title:'La tua offerta, nel momento della ricerca.',description:'Annunci per ricerche legate ai tuoi servizi e alla tua zona. Lavoriamo per ottenere visibilità utile tra i risultati sponsorizzati.',management:250,budgets:[300,600,900],centralCpl:80,steps:['Cerchiamo parole chiave con intenzione commerciale.','Colleghiamo annunci e pagine pertinenti al servizio.','Ottimizziamo ricerche, costi e azioni di contatto.'],note:'Il primo posto non è garantibile: posizione e pubblicazione dipendono dall’asta e dalla qualità. Per gran parte delle campagne Google usa un limite mensile pari al budget giornaliero medio × 30,4. Ads e posizionamento organico SEO sono attività distinte.',source:'https://support.google.com/google-ads/answer/1722122?hl=it',sourceLabel:'Google: come funziona il ranking degli annunci'},
];
export interface MarketingSelection {plan?:string;months:MarketingTerm;channel?:AdChannelId;budget?:number;creative?:CreativeBrief;bundle?:MarketingBundleId;goal?:InvestmentGoal;sector?:InvestmentSector;spending?:InvestmentBudget}
export function marketingRequestUrl(selection:MarketingSelection){
 const params=new URLSearchParams({service:'marketing',months:String(marketingServiceMonths(selection)??selection.months)});
 if(selection.bundle)params.set('marketing_bundle',selection.bundle);
 if(selection.goal)params.set('marketing_goal',selection.goal);
 if(selection.sector)params.set('marketing_sector',selection.sector);
 if(selection.spending)params.set('marketing_spending',selection.spending);
 if(selection.plan)params.set('marketing_plan',selection.plan);
 if(selection.channel)params.set('ad_channel',selection.channel);
 if(selection.budget)params.set('ad_budget',String(selection.budget));
 if(selection.creative){const brief=selection.creative;for(const key of ['scene','palette','style','format','action','brand','title'] as const)params.set('creative_'+key,brief[key]);if(brief.customImage)params.set('creative_image','personal');}
 return `/?${params.toString()}#contatti`;
}
export function parseMarketingSelection(params:URLSearchParams):MarketingSelection|undefined{
 const plan=contentPlans.find(item=>item.id===params.get('marketing_plan'));
 const channel=adChannels.find(item=>item.id===params.get('ad_channel'));
 const creative=parseCreativeBrief(params);
 const bundle=marketingBundles.find(item=>item.id===params.get('marketing_bundle'));
 const goal=investmentGoals.find(item=>item.id===params.get('marketing_goal'));
 const sector=investmentSectors.find(item=>item.id===params.get('marketing_sector'));
 const spending=investmentBudgets.find(item=>item.id===params.get('marketing_spending'));
 if(!plan&&!channel&&!creative&&!bundle&&!goal&&!sector&&!spending)return;
 const rawBudget=Number(params.get('ad_budget'));
 return {...(bundle?{bundle:bundle.id}:{}),...(goal?{goal:goal.id}:{}),...(sector?{sector:sector.id}:{}),...(spending?{spending:spending.id}:{}),plan:bundle?undefined:plan?.id,months:bundle||(!plan&&channel)?marketingMinimumMonths:params.get('months')==='3'?3:6,channel:bundle?'meta':channel?.id,budget:bundle?bundle.media:channel&&channel.budgets.includes(rawBudget)?rawBudget:undefined,creative};
}
/** Prices are monthly; this is the committed service duration, not a one-month subscription. */
export function marketingServiceMonths(selection:MarketingSelection):MarketingTerm|undefined{
 if(selection.bundle)return marketingMinimumMonths;
 if(selection.plan)return selection.months===3?3:6;
 if(selection.channel)return marketingMinimumMonths;
 return undefined;
}
export function marketingCommitment(selection:MarketingSelection){
 const bundle=marketingBundles.find(item=>item.id===selection.bundle);
 const plan=contentPlans.find(item=>item.id===selection.plan);
 const channel=adChannels.find(item=>item.id===selection.channel);
 const duration=marketingServiceMonths(selection);
 if(bundle){const services=bundle.management*marketingMinimumMonths;const media=bundle.media*marketingMinimumMonths;return {duration,adMonths:marketingMinimumMonths,contentMonths:undefined,services,media,total:services+media};}
 if(!plan&&!channel)return undefined;
 const contentMonths:MarketingTerm|undefined=plan?(selection.months===3?3:6):undefined;
 const adMonths=channel?marketingMinimumMonths:undefined;
 const services=(plan?contentPrice(plan,contentMonths!)*contentMonths!:0)+(channel?channel.management*marketingMinimumMonths:0);
 const media=channel?(channel.budgets.includes(selection.budget??0)?selection.budget!*marketingMinimumMonths:undefined):0;
 return {duration,contentMonths,adMonths,services,media,total:media===undefined?undefined:services+media};
}
export function marketingSelectionSummary(selection:MarketingSelection){
 const plan=contentPlans.find(item=>item.id===selection.plan);const channel=adChannels.find(item=>item.id===selection.channel);
 const bundle=marketingBundles.find(item=>item.id===selection.bundle);
 const commitment=marketingCommitment(selection);
 const context=[selection.goal?investmentGoals.find(item=>item.id===selection.goal)?.label:undefined,selection.sector?investmentSectors.find(item=>item.id===selection.sector)?.label:undefined,selection.spending?investmentBudgets.find(item=>item.id===selection.spending)?.label:undefined].filter(Boolean).join('; ');
 const period=commitment?'Pagamento mensile; totale servizi nel periodo: €'+commitment.services+(commitment.adMonths?'; pubblicità prevista nei primi '+commitment.adMonths+' mesi: '+(commitment.media===undefined?'da definire':'€'+commitment.media):'')+'; investimento complessivo previsto: '+(commitment.total===undefined?'da definire':'€'+commitment.total):undefined;
 if(bundle)return ['Pacchetto combinato '+bundle.name+': '+(bundle.management+bundle.media)+' €/mese complessivi ('+bundle.management+' € lavoro + '+bundle.media+' € pubblicità pagata direttamente a Meta); '+bundle.contents+' contenuti/mese; impegno minimo '+marketingMinimumMonths+' mesi; eventuale attivazione da quotare separatamente',period,context,selection.creative?creativeBriefSummary(selection.creative):undefined].filter(Boolean).join(' · ');
 return [context,plan?plan.name+': '+plan.posts+' contenuti/mese, €'+contentPrice(plan,selection.months)+'/mese, impegno '+commitment!.contentMonths+' mesi':undefined,channel?channel.short+': gestione €'+channel.management+'/mese, impegno minimo '+marketingMinimumMonths+' mesi':undefined,selection.budget?'Budget media: €'+selection.budget+'/mese, pagato alla piattaforma':undefined,period,selection.creative?creativeBriefSummary(selection.creative):undefined].filter(Boolean).join(' · ');
}
export function modelAdResults(input:{budget:number;cpl:number;reachable:number;closeRate:number;margin:number;total:number}){
 if(!Number.isFinite(input.cpl)||input.cpl<=0)throw new Error('CPL must be positive');
 const contacts=input.budget/input.cpl;
 const conversations=contacts*Math.min(100,Math.max(0,input.reachable))/100;
 const customers=conversations*Math.min(100,Math.max(0,input.closeRate))/100;
 const contribution=customers*Math.max(0,input.margin);
 return {contacts,conversations,customers,contribution,balance:contribution-input.total,breakEvenCustomers:input.margin>0?Math.ceil(input.total/input.margin):null};
}
