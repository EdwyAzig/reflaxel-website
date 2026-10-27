// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { marketingCommitment, type MarketingSelection } from '@/data/marketing';
const euros=(value:number)=>new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
export function MarketingCommitmentSummary({selection}:{selection:MarketingSelection}){
 const commitment=marketingCommitment(selection);
 if(!commitment)return null;
 const mixed=!!selection.plan&&!!selection.channel&&!selection.bundle;
 return <div className="mk-commitment-summary" aria-label={tr("Durata e costo del periodo")}>
  <p>{mixed?tr("Le durate dei tuoi servizi"):tr("Impegno ")+commitment.duration+tr(" mesi")}<span>{tr("Pagamento mensile")}</span></p>
  {mixed&&<ul><li>{tr("Contenuti social:")} {commitment.contentMonths}  {tr("mesi.")}</li><li>{tr("Gestione campagne: minimo")} {commitment.adMonths}  {tr("mesi.")}</li></ul>}
  <dl>
   <div><dt>{tr("Servizi per")} {mixed?tr("le durate indicate"):commitment.duration+tr(" mesi")}</dt><dd>{euros(commitment.services)}</dd></div>
   {!!commitment.adMonths&&<div><dt>{tr("Pubblicità prevista per")} {commitment.adMonths}  {tr("mesi")}</dt><dd>{commitment.media===undefined?tr("Da definire"):euros(commitment.media)}</dd></div>}
   <div><dt>{tr("Totale previsto")} {mixed?tr("dei periodi indicati"):tr("in ")+commitment.duration+tr(" mesi")}</dt><dd>{commitment.total===undefined?tr("Da definire"):euros(commitment.total)}</dd></div>
  </dl>
  <small>{tr("Eventuale IVA secondo il regime applicabile. Attivazione ed extra, se necessari, quotati a parte.")}</small>
 </div>;
}
