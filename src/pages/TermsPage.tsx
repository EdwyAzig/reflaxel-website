// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { websiteCare } from '@/data/websiteOffers';
import { useContent } from '@/hooks/useContent';
import { marketingMinimumMonths } from '@/data/marketingInvestment';
import { Seo } from '@/components/Seo';
import { LegalContact, LegalLayout } from '@/components/LegalLayout';

export function TermsPage() {
 const {terms}=useContent();
 return <LegalLayout id="page-terms" title={tr('Condizioni commerciali')} intro={terms.subtitle}>
  <Seo title={tr('Condizioni commerciali — RE: Flaxel')} description={terms.subtitle} path="/terms"/>
  <LegalContact terms/>
  <section><h2>{tr("Uso del sito e delle demo")}</h2><p>{tr("Il sito presenta i servizi di RE: Flaxel e permette di chiedere informazioni. L’invio di un modulo non conclude un contratto e non avvia addebiti. Le demo usano dati di esempio. Negli ambienti di prova usa informazioni fittizie e materiali che sei autorizzato a condividere.")}</p></section>
  <section><h2>{tr("Accessi e materiali")}</h2><p>{tr("Gli accessi riservati sono personali e vengono abilitati dallo studio. Proteggi le credenziali e avvisaci se sospetti un accesso non autorizzato. La proposta approvata specifica i diritti d’uso e consegna dei materiali, compresi quelli forniti da terzi.")}</p></section>
  <section><h2>{tr("Offerta, modifiche e assistenza")}</h2><p>{tr("La proposta approvata indica ambito, prezzi e IVA, fatturazione, consegne, assistenza, condizioni di rinnovo o cessazione e costi di servizi esterni. Concordiamo eventuali attività fuori ambito prima di avviarle. Per dubbi o contestazioni, contattaci ai recapiti indicati.")}</p></section>
  <section><h2>{tr("Diritti applicabili")}</h2><p>{tr("Per i contratti con consumatori, quando applicabili, restano fermi i diritti previsti dalla legge. Le informazioni precontrattuali, comprese le condizioni di recesso ove previste, vengono fornite prima che il cliente sia vincolato.")}</p></section>
  <section><h2>{tr("Marketing: durata e pagamento")}</h2><p>{tr("I pacchetti combinati e la gestione delle campagne pubblicitarie prevedono un impegno minimo di")} {marketingMinimumMonths}  {tr("mesi, con pagamento mensile. I piani solo social sono proposti per 3 o 6 mesi, al prezzo previsto per la durata scelta.")}</p><p>{tr("Il riepilogo distingue il compenso per i servizi dal budget pubblicitario previsto, pagato direttamente alla piattaforma. Per social e campagne acquistati separatamente sono indicate le rispettive durate. Attivazione ed extra, se necessari, sono quotati a parte.")}</p><p>{tr("Durata, importi e condizioni definitive sono riportati nella proposta commerciale da approvare prima dell’avvio. Il modulo sul sito serve a richiedere un contatto e non conclude l’acquisto.")}</p></section>
  <section><h2>{tr("Siti web: realizzazione e gestione")}</h2><p>{tr("La promozione Business 750 € anziché 850 € ed E-commerce 950 € anziché 1.250 € è riservata complessivamente ai primi 5 clienti che confermano l’acquisto di uno dei due piani. Si applica solo alla realizzazione; canoni ed extra restano invariati. Il modulo di contatto non prenota un posto: disponibilità e applicazione della promo sono confermate nella proposta. Esauriti i 5 posti, tornano i prezzi di listino.")}</p><p>{tr("La realizzazione è una voce una tantum, riferita all’ambito descritto per il piano scelto. Per i siti vetrina la gestione continuativa è facoltativa; hosting, dominio e manutenzione sono quotati separatamente.")}</p><p>{tr("Blog e riviste con database prevedono")} {websiteCare.editorial}  {tr("€/mese; e-commerce")} {websiteCare.commerce}  {tr("€/mese. Il canone comprende")} {websiteCare.database}  {tr("€ per infrastruttura/database e la restante quota per gestione tecnica e assistenza, con un impegno iniziale di")} {websiteCare.minimumMonths}  {tr("mesi e pagamento mensile. Controlli, backup e interventi inclusi sono definiti nella proposta.")}</p><p>{tr("Dominio, servizi esterni, commissioni del gestore pagamenti e attività oltre l’ambito concordato sono separati. I gestionali e i sistemi con processi aziendali complessi sono quotati come progetti software. Il sito raccoglie una richiesta: prezzi, condizioni e accessi sono confermati prima dell’avvio.")}</p></section>
  {terms.sections.map(section=><section key={section.title}><h2>{section.title}</h2>{section.paragraphs.map(text=><p key={text}>{text}</p>)}</section>)}
 </LegalLayout>;
}

