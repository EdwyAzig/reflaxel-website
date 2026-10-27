// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export const websitePlans = [
 {id:'portfolio',name:tr("Portfolio"),price:550,tag:tr("Per presentarti bene."),description:tr("Una pagina curata per raccontare chi sei, cosa fai e come contattarti."),features:[tr("Una pagina con sezioni e portfolio."),tr("Layout su misura, anche da telefono."),tr("Contatti e collegamenti ai tuoi canali."),tr("Impostazioni SEO di base e pubblicazione.")],scope:tr("Testi e materiali forniti da te. Struttura e revisioni definite prima di iniziare.")},
 {id:'business',name:tr("Business"),price:850,tag:tr("Più spazio al tuo mondo."),description:tr("Un sito completo per organizzare servizi, progetti e richieste. Può diventare anche un blog o una rivista."),features:[tr("Fino a 6 pagine con struttura concordata."),tr("Servizi, progetti e modulo di contatto."),tr("Struttura SEO, metadati e sitemap."),tr("Blog o rivista con gestione articoli, se scelto.")],scope:tr("Contenuti e struttura sono definiti prima dell’avvio. Per il blog concordiamo categorie e modelli; scrittura articoli e migrazioni estese si valutano a parte.")},
 {id:'commerce',name:tr("Commerce"),price:1250,tag:tr("Dal primo sguardo all’ordine."),description:tr("Un e-commerce con catalogo, acquisti e un’area per gestire prodotti e ordini."),features:[tr("Catalogo iniziale fino a 20 prodotti."),tr("Carrello e un checkout configurato."),tr("Area amministrativa per prodotti e ordini."),tr("Configurazione iniziale di spedizioni e pagamenti.")],scope:tr("Materiali e dati prodotto forniti da te. Commissioni del gestore pagamenti, integrazioni avanzate e gestione operativa degli ordini escluse.")},
] as const;
export type WebsitePlanId=typeof websitePlans[number]['id'];
// Shared quota for Business and Commerce. Update only after confirmed purchases.
// The real management system will supply this value when it is connected.
export const websitePromotion={id:'websites-first-five',limit:5,confirmedClients:0,prices:{business:750,commerce:950}} as const;
export function websitePromotionState(confirmedClients:number=websitePromotion.confirmedClients){
 const confirmed=Number.isFinite(confirmedClients)?Math.max(0,Math.floor(confirmedClients)):websitePromotion.limit;
 const remaining=Math.max(0,websitePromotion.limit-confirmed);
 return {remaining,limit:websitePromotion.limit,active:remaining>0};
}
export function websitePlanPrice(plan:typeof websitePlans[number],confirmedClients:number=websitePromotion.confirmedClients){
 const promotion=websitePromotionState(confirmedClients);
 const setup=promotion.active&&plan.id!=='portfolio'?websitePromotion.prices[plan.id]:plan.price;
 return {setup,listPrice:plan.price,saving:plan.price-setup,promotionId:setup<plan.price?websitePromotion.id:undefined};
}
export const websiteGoals=[
 {id:'showcase',label:tr("Presentare la mia attività"),short:tr("Sito vetrina"),detail:tr("Una presenza professionale, senza funzioni che non ti servono.")},
 {id:'editorial',label:tr("Pubblicare articoli"),short:tr("Blog / rivista"),detail:tr("Un sito editoriale con contenuti, categorie e database.")},
 {id:'commerce',label:tr("Vendere online"),short:tr("E-commerce"),detail:tr("Prodotti, acquisti e gestione degli ordini.")},
 {id:'operations',label:tr("Gestire il mio lavoro"),short:tr("Sistema su misura"),detail:tr("Ruoli, magazzino e processi interni: entriamo nel software.")},
] as const;
export type WebsiteGoal=typeof websiteGoals[number]['id'];
export const websiteStyles=[
 {id:'studio',label:tr("Studio & architettura"),brand:'forma / studio',title:tr("Spazio alle tue idee."),subtitle:tr("Progetti che partono dalle persone e prendono forma negli spazi."),image:'/images/websites/web-studio-space.webp',alt:tr("Interno architettonico con legno, travertino e vetro lilla, immagine di concept")},
 {id:'craft',label:tr("Artigiani & materiali"),brand:'materia.',title:tr("Il valore delle mani."),subtitle:tr("Materiali, cura e un modo tutto nostro di fare le cose."),image:'/images/websites/web-craft-materials.webp',alt:tr("Banco artigiano con legno, campioni e strumenti, immagine di concept")},
 {id:'shop',label:tr("Design & commercio"),brand:'cose / belle',title:tr("Oggetti, con carattere."),subtitle:tr("Una selezione di forme e dettagli da portare nei tuoi spazi."),image:'/images/websites/web-shop-objects.webp',alt:tr("Lampada blu e oggetti di design su un piano lilla, immagine di concept")},
] as const;
export type WebsiteStyle=typeof websiteStyles[number]['id'];
export const websiteCare={editorial:79,commerce:99,database:30,minimumMonths:3} as const;
export interface WebsiteSelection{plan:WebsitePlanId;goal:Exclude<WebsiteGoal,'operations'>;style:WebsiteStyle}
export function websiteQuote(selection:WebsiteSelection,confirmedClients:number=websitePromotion.confirmedClients){
 const goal=selection.plan==='commerce'||selection.goal==='commerce'?'commerce':selection.goal==='editorial'?'editorial':'showcase';
 const planId=goal==='commerce'?'commerce':goal==='editorial'?'business':selection.plan==='business'?'business':'portfolio';
 const plan=websitePlans.find(item=>item.id===planId)!;
 const monthly=goal==='editorial'?websiteCare.editorial:goal==='commerce'?websiteCare.commerce:0;
 const infrastructure=monthly?websiteCare.database:0;
 const price=websitePlanPrice(plan,confirmedClients);
 return {plan,...price,goal,monthly,infrastructure,management:monthly-infrastructure,minimumMonths:monthly?websiteCare.minimumMonths:0,initialPeriod:price.setup+monthly*websiteCare.minimumMonths};
}
export function websiteRequestUrl(selection:WebsiteSelection){
 const quote=websiteQuote(selection);
 const params=new URLSearchParams({service:'sites',website_plan:quote.plan.id,website_goal:quote.goal,website_style:selection.style});
 return '/?'+params.toString()+'#contatti';
}
export function parseWebsiteSelection(params:URLSearchParams):WebsiteSelection|undefined{
 const plan=websitePlans.find(item=>item.id===params.get('website_plan'));if(!plan)return;
 const rawGoal=params.get('website_goal');
 const goal=rawGoal==='editorial'?'editorial':rawGoal==='commerce'?'commerce':'showcase';
 const style=websiteStyles.find(item=>item.id===params.get('website_style'))?.id??'studio';
 const quote=websiteQuote({plan:plan.id,goal,style});
 return {plan:quote.plan.id,goal:quote.goal as WebsiteSelection['goal'],style};
}
export function websiteSelectionSummary(selection:WebsiteSelection,confirmedClients:number=websitePromotion.confirmedClients){
 const quote=websiteQuote(selection,confirmedClients);const style=websiteStyles.find(item=>item.id===selection.style)??websiteStyles[0];
 return quote.plan.name+' / '+websiteGoals.find(item=>item.id===quote.goal)!.short+tr(": realizzazione ")+quote.setup+tr(" € una tantum")+(quote.saving?tr(" (listino ")+quote.listPrice+tr(" €, sconto ")+quote.saving+tr(" €; promo primi ")+websitePromotion.limit+tr(" clienti Business/E-commerce, disponibilità da confermare all’acquisto)"):'')+'; '+(quote.monthly?'gestione '+quote.monthly+tr(" €/mese (")+quote.infrastructure+tr(" € infrastruttura/database + ")+quote.management+tr(" € servizi), impegno iniziale ")+quote.minimumMonths+tr(" mesi; avvio e primi ")+quote.minimumMonths+tr(" mesi: ")+quote.initialPeriod+' €':tr("nessun canone di gestione obbligatorio; manutenzione facoltativa, hosting e dominio da quotare separatamente"))+tr("; direzione visiva: ")+style.label+'. Ambito, eventuale IVA ed extra da confermare prima dell’avvio.';
}
