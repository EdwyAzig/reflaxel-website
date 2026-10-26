import { websitePlans, websitePlanPrice, websiteCare } from '@/data/websiteOffers';
import { pricingPlans } from '@/data/pricing';
import { marketingBundles } from '@/data/marketingInvestment';
import { contentPlans, adChannels } from '@/data/marketing';
import { promoCount } from './engine';
import type { Workspace, Service } from './types';
export function catalog(d:Workspace):Service[]{
 const confirmed=promoCount(d);
 return [
 ...websitePlans.map(p=>{const price=websitePlanPrice(p,confirmed);return {id:'web-'+p.id,name:'Sito '+p.name,category:'Siti web',setupCents:price.setup*100,monthlyCents:p.id==='commerce'?websiteCare.commerce*100:0,minimumMonths:p.id==='commerce'?3:0,scope:p.scope,promo:!!price.promotionId};}),
 {id:'web-blog',name:'Business + Blog / rivista',category:'Siti web',setupCents:websitePlanPrice(websitePlans[1],confirmed).setup*100,monthlyCents:websiteCare.editorial*100,minimumMonths:3,scope:'Blog con database. Contenuti e migrazioni da concordare.',promo:confirmed<5},
 ...marketingBundles.map(p=>({id:'marketing-'+p.id,name:'Marketing — '+p.name,category:'Marketing',setupCents:0,monthlyCents:p.management*100,minimumMonths:3,scope:p.scope+' Budget pubblicitario '+p.media+' €/mese pagato direttamente alla piattaforma, escluso dal canone qui registrato.'})),
 ...contentPlans.flatMap(p=>([3,6] as const).map(months=>({id:'social-'+p.id+'-'+months,name:'Social — '+p.name+' · '+months+' mesi',category:'Marketing',setupCents:0,monthlyCents:(months===6?p.price6:p.price3)*100,minimumMonths:months,scope:p.posts+' contenuti/mese. '+p.note+' '+p.reels+'. Materiali forniti dal cliente; campagne pubblicitarie escluse.'}))),
 ...adChannels.map(p=>({id:'ads-'+p.id,name:'Campagne — '+p.short,category:'Marketing',setupCents:0,monthlyCents:p.management*100,minimumMonths:3,scope:p.description+' Budget pubblicitario escluso e pagato direttamente alla piattaforma.'})),
 ...pricingPlans.filter(p=>p.priceMonthly!==null&&!p.unavailable).map(p=>({id:'software-'+p.id,name:'Software — '+p.name,category:'Software',setupCents:(p.activationFee??0)*100,monthlyCents:(p.priceMonthly??0)*100,minimumMonths:0,scope:p.description})),
 {id:'custom',name:'Progetto su misura',category:'Idee e sistemi',setupCents:0,monthlyCents:0,minimumMonths:0,scope:'Importi e ambito da concordare prima della conferma.'},
 ];
}
