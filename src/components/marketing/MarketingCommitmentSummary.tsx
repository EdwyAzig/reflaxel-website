import { marketingCommitment, type MarketingSelection } from '@/data/marketing';
const euros=(value:number)=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
export function MarketingCommitmentSummary({selection}:{selection:MarketingSelection}){
 const commitment=marketingCommitment(selection);
 if(!commitment)return null;
 const mixed=!!selection.plan&&!!selection.channel&&!selection.bundle;
 return <div className="mk-commitment-summary" aria-label="Durata e costo del periodo">
  <p>{mixed?'Le durate dei tuoi servizi':'Impegno '+commitment.duration+' mesi'}<span>Pagamento mensile</span></p>
  {mixed&&<ul><li>Contenuti social: {commitment.contentMonths} mesi.</li><li>Gestione campagne: minimo {commitment.adMonths} mesi.</li></ul>}
  <dl>
   <div><dt>Servizi per {mixed?'le durate indicate':commitment.duration+' mesi'}</dt><dd>{euros(commitment.services)}</dd></div>
   {!!commitment.adMonths&&<div><dt>Pubblicità prevista per {commitment.adMonths} mesi</dt><dd>{commitment.media===undefined?'Da definire':euros(commitment.media)}</dd></div>}
   <div><dt>Totale previsto {mixed?'dei periodi indicati':'in '+commitment.duration+' mesi'}</dt><dd>{commitment.total===undefined?'Da definire':euros(commitment.total)}</dd></div>
  </dl>
  <small>Eventuale IVA secondo il regime applicabile. Attivazione ed extra, se necessari, quotati a parte.</small>
 </div>;
}
