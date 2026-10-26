import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { pricingPlans } from '@/data/pricing';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { partnerTerms, programApplicationUrl } from '@/data/partners';
const plans=pricingPlans.filter(plan=>typeof plan.priceMonthly==='number'&&!plan.disabled);
const euro=(n:number)=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(n);
export function AffiliateCalculator(){
 const reduced=useReducedMotion();
 const [clients,setClients]=useState(3);const [planId,setPlanId]=useState('essential');
 const plan=plans.find(item=>item.id===planId)??plans[0];const monthly=plan.priceMonthly??0;
 const perMonth=monthly*clients*partnerTerms.affiliateRate;const total=perMonth*partnerTerms.affiliateMonths;
 return <section className="rf-affiliate-calculator" id="simulatore"><div className="rf-wrap"><div className="rf-section-heading"><div><p className="rf-eyebrow">FACCIAMO DUE CONTI, CON LE REGOLE IN CHIARO.</p><h2>Quanto vale<br/><em>una buona connessione?</em></h2></div><p>Esplora un esempio del programma affiliati. I numeri cambiano con le tue scelte.</p></div><div className="rf-calculator-body"><div className="rf-calculator-controls"><label htmlFor="affiliate-plan">Il piano del cliente</label><select id="affiliate-plan" value={planId} onChange={event=>setPlanId(event.target.value)}>{plans.map(item=><option key={item.id} value={item.id}>{item.name} — {euro(item.priceMonthly??0)}/mese</option>)}</select><label htmlFor="affiliate-clients"><span>Clienti acquisiti</span><strong>{clients.toString().padStart(2,'0')}</strong></label><input id="affiliate-clients" type="range" min={1} max={20} step={1} value={clients} onChange={event=>setClients(Number(event.target.value))}/><div className="rf-range-extremes"><span>1 cliente</span><span>20 clienti</span></div><p>15% sui canoni netti incassati.<br/>Per i primi 12 mesi di ciascun cliente.</p></div><div className="rf-calculator-result" aria-live="polite"><span>COMMISSIONE TEORICA / PRIMI 12 MESI</span><motion.strong key={total} initial={reduced?false:{opacity:.45,y:8}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.25}}>{euro(total)}</motion.strong><div><span>{euro(perMonth)}<small>al mese, su {clients} {clients===1?'cliente':'clienti'}</small></span><span>15%<small>quota affiliato</small></span></div><p>Calcolo indicativo su 12 mesi integralmente incassati, IVA esclusa, prima di eventuali storni. L’adesione è su invito.</p><Link to={programApplicationUrl('affiliate')}>Richiedi un invito <ArrowUpRight size={18}/></Link></div></div></div></section>;
}
