// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { websitePlans, websitePlanPrice, websiteCare } from '@/data/websiteOffers';
import { pricingPlans } from '@/data/pricing';
import { rebitesPlans } from '@/data/rebitesOffer';
import { marketingBundles } from '@/data/marketingInvestment';
import { contentPlans, adChannels } from '@/data/marketing';
import { promoCount } from './engine';
import type { Workspace, Service } from './types';
export function catalog(d:Workspace):Service[]{
 const confirmed=promoCount(d);
 return [
 ...websitePlans.map(p=>{const price=websitePlanPrice(p,confirmed);return {id:'web-'+p.id,name:tr("Sito ")+p.name,category:tr("Siti web"),setupCents:price.setup*100,monthlyCents:p.id==='commerce'?websiteCare.commerce*100:0,minimumMonths:p.id==='commerce'?3:0,scope:p.scope,promo:!!price.promotionId};}),
 {id:'web-blog',name:tr("Business + Blog / rivista"),category:tr("Siti web"),setupCents:websitePlanPrice(websitePlans[1],confirmed).setup*100,monthlyCents:websiteCare.editorial*100,minimumMonths:3,scope:tr("Blog con database. Contenuti e migrazioni da concordare."),promo:confirmed<5},
 ...marketingBundles.map(p=>({id:'marketing-'+p.id,name:tr("Marketing — ")+p.name,category:'Marketing',setupCents:0,monthlyCents:p.management*100,minimumMonths:3,scope:p.scope+tr(" Budget pubblicitario ")+p.media+tr(" €/mese pagato direttamente alla piattaforma, escluso dal canone qui registrato.")})),
 ...contentPlans.flatMap(p=>([3,6] as const).map(months=>({id:'social-'+p.id+'-'+months,name:tr("Social — ")+p.name+' · '+months+tr(" mesi"),category:'Marketing',setupCents:0,monthlyCents:(months===6?p.price6:p.price3)*100,minimumMonths:months,scope:p.posts+tr(" contenuti/mese. ")+p.note+' '+p.reels+'. Materiali forniti dal cliente; campagne pubblicitarie escluse.'}))),
 ...adChannels.map(p=>({id:'ads-'+p.id,name:tr("Campagne — ")+p.short,category:'Marketing',setupCents:0,monthlyCents:p.management*100,minimumMonths:3,scope:p.description+tr(" Budget pubblicitario escluso e pagato direttamente alla piattaforma.")})),
 ...pricingPlans.filter(p=>p.priceMonthly!==null&&!p.unavailable).map(p=>({id:'software-'+p.id,name:tr("Software — ")+p.name,category:'Software',setupCents:(p.activationFee??0)*100,monthlyCents:(p.priceMonthly??0)*100,minimumMonths:0,scope:p.description})),
 ...rebitesPlans.map(p=>({id:'rebites-'+p.id,name:'REBITES — '+p.name,category:'REBITES',setupCents:p.setupCents,monthlyCents:p.monthlyCents,minimumMonths:0,scope:p.tableOrders==='planned'?tr('Include Lil Bites. Ordini al tavolo e menù dal QR del tavolo in arrivo, non ancora disponibili. Il servizio attuale copre l’asporto.'):tr('Sito e menù del locale, ordini d’asporto e orari di ritiro, comande in cucina, gestione di prodotti, prezzi e disponibilità.')})),
 {id:'custom',name:tr("Progetto su misura"),category:tr("Idee e sistemi"),setupCents:0,monthlyCents:0,minimumMonths:0,scope:tr("Importi e ambito da concordare prima della conferma.")},
 ];
}
