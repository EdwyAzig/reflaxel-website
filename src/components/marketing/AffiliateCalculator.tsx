// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { pricingPlans } from '@/data/pricing';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { partnerTerms, programApplicationUrl } from '@/data/partners';
const plans=pricingPlans.filter(plan=>typeof plan.priceMonthly==='number'&&!plan.disabled);
const euro=(n:number)=>new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
export function AffiliateCalculator(){
 const reduced=useReducedMotion();
 const [clients,setClients]=useState(3);const [planId,setPlanId]=useState('essential');
 const plan=plans.find(item=>item.id===planId)??plans[0];const monthly=plan.priceMonthly??0;
 const perMonth=monthly*clients*partnerTerms.affiliateRate;const total=perMonth*partnerTerms.affiliateMonths;
 return <section className="rf-affiliate-calculator" id="simulatore"><div className="rf-wrap"><div className="rf-section-heading"><div><p className="rf-eyebrow">{tr("FACCIAMO DUE CONTI, CON LE REGOLE IN CHIARO.")}</p><h2>{tr("Quanto vale")}<br/><em>{tr("una buona connessione?")}</em></h2></div><p>{tr("Esplora un esempio del programma affiliati. I numeri cambiano con le tue scelte.")}</p></div><div className="rf-calculator-body"><div className="rf-calculator-controls"><label htmlFor="affiliate-plan">{tr("Il piano del cliente")}</label><select id="affiliate-plan" value={planId} onChange={event=>setPlanId(event.target.value)}>{plans.map(item=><option key={item.id} value={item.id}>{item.name} — {euro(item.priceMonthly??0)}{tr("/mese")}</option>)}</select><label htmlFor="affiliate-clients"><span>{tr("Clienti acquisiti")}</span><strong>{clients.toString().padStart(2,'0')}</strong></label><input id="affiliate-clients" type="range" min={1} max={20} step={1} value={clients} onChange={event=>setClients(Number(event.target.value))}/><div className="rf-range-extremes"><span>{tr("1 cliente")}</span><span>{tr("20 clienti")}</span></div><p>{tr("15% sui canoni netti incassati.")}<br/>{tr("Per i primi 12 mesi di ciascun cliente.")}</p></div><div className="rf-calculator-result" aria-live="polite"><span>{tr("COMMISSIONE TEORICA / PRIMI 12 MESI")}</span><motion.strong key={total} initial={reduced?false:{opacity:.45,y:8}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.25}}>{euro(total)}</motion.strong><div><span>{euro(perMonth)}<small>{tr("al mese, su")} {clients} {clients===1?tr("cliente"):tr("clienti")}</small></span><span>15%<small>{tr("quota affiliato")}</small></span></div><p>{tr("Calcolo indicativo su 12 mesi integralmente incassati, IVA esclusa, prima di eventuali storni. L’adesione è su invito.")}</p><Link to={programApplicationUrl('affiliate')}>{tr("Richiedi un invito")} <ArrowUpRight size={18}/></Link></div></div></div></section>;
}
