// i18n: explicit source copy
import { Seo } from '@/components/Seo';
import { translate as tr } from '@/i18n/core';
import { LegalContact, LegalLayout } from '@/components/LegalLayout';

const sections = [
 ["Richieste e proposte",["Usiamo nome, email e le informazioni che scegli di inviare, come azienda, recapito, messaggio e servizio richiesto, per rispondere, preparare una proposta o dare assistenza. I riepiloghi dei simulatori e i dati di provenienza, se presenti, accompagnano la richiesta. Il conferimento dei campi obbligatori serve per poter rispondere.","Se scegli di cercare l’azienda, inviamo solo la partita IVA al servizio VIES della Commissione europea. I dati restituiti sono modificabili e accompagnano la richiesta soltanto se la invii.","La base giuridica è l’esecuzione di misure precontrattuali richieste da te o del contratto in corso. Per le comunicazioni professionali e la sicurezza del sito possiamo trattare i dati strettamente necessari in base al nostro legittimo interesse. Gli obblighi di legge applicabili restano una base distinta."]],
 ["Accessi e sicurezza",["Gli accessi riservati usano email, informazioni di autenticazione e, nell’area clienti, le abilitazioni e gli aggiornamenti associati all’account. L’hosting può registrare dati tecnici come l’indirizzo IP, l’orario e la richiesta per erogare e proteggere il servizio. Il sito non decide automaticamente se accettare o respingere un preventivo."]],
 ["Destinatari e trasferimenti",["Possono accedere le persone autorizzate dello studio e i fornitori necessari al servizio. Usiamo Netlify per ospitare il sito e ricevere moduli, un servizio email per gestire le risposte e, quando abilitato, Supabase per accessi e dati delle aree riservate. Aprendo WhatsApp o altri collegamenti esterni si passa al servizio del relativo fornitore.","Se un fornitore tratta dati fuori dallo Spazio economico europeo, il trasferimento richiede un meccanismo previsto dal GDPR, come una decisione di adeguatezza o garanzie appropriate. Puoi contattarci per le informazioni sui trasferimenti applicabili e per ottenere copia delle garanzie pertinenti."]],
 ["Conservazione",["Le richieste sono conservate per il tempo necessario a gestirle e a documentarne l’esito. I dati dei progetti e degli account seguono la durata del rapporto e i tempi richiesti per assistenza, obblighi legali o gestione di contestazioni. I dati tecnici seguono le esigenze di sicurezza e i tempi dei servizi utilizzati."]],
 ["Diritti e reclami",["Puoi chiedere accesso, rettifica, cancellazione e limitazione dei dati. Nei casi previsti puoi chiedere la portabilità, opporti al trattamento o revocare un consenso prestato. Puoi presentare un reclamo al Garante per la protezione dei dati personali o all’autorità competente."]],
] as const;
export function PrivacyPage() {
 return <LegalLayout id="page-privacy" title={tr("Informativa privacy")} intro={tr("Come trattiamo i dati quando visiti il sito, ci scrivi o usi un’area riservata.")}>
  <Seo title={tr('Privacy Policy — RE: Flaxel')} description={tr("Come trattiamo i dati quando visiti il sito, ci scrivi o usi un’area riservata.")} path="/privacy"/>
  <LegalContact/>
  {sections.map(([heading,paragraphs])=><section key={heading}><h2>{tr(heading)}</h2>{paragraphs.map(text=><p key={text}>{tr(text)}</p>)}</section>)}
 </LegalLayout>;
}
