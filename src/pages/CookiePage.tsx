// i18n: explicit source copy
import { Seo } from '@/components/Seo';
import { translate as tr } from '@/i18n/core';
import { LegalLayout } from '@/components/LegalLayout';

const sections = [
 ["Strumenti necessari","Il sito pubblico non installa strumenti di analytics pubblicitari o cookie di profilazione. La scelta della lingua resta nel browser per ricordare la preferenza. Il cookie reflaxel_studio_session mantiene l’accesso agli ambienti dello studio per un massimo di due ore e viene rimosso all’uscita."],
 ["Area clienti, demo e strumenti dello studio","L’area clienti, quando attiva, conserva nel browser la sessione Supabase fino all’uscita o alla sua scadenza. La demo locale usa memoria di sessione e archivio del browser per mantenere lo stato della prova. Gli strumenti dello studio possono tenere impostazioni e documenti in IndexedDB o nella memoria del browser fino alla cancellazione o al ripristino."],
 ["Collegamenti esterni e scelte","I servizi aperti su altri domini, come REBITES e WhatsApp, applicano le loro informative. Puoi cancellare i dati del sito dal browser. Questa operazione chiude le sessioni e può rimuovere bozze o documenti salvati solo su quel dispositivo. Se introdurremo strumenti non necessari, li descriveremo e chiederemo il consenso prima di attivarli, quando richiesto."],
] as const;
export function CookiePage() {
 return <LegalLayout id="page-cookie" title={tr("Cookie e archiviazione nel browser")} intro={tr("Quali dati vengono salvati sul dispositivo e a cosa servono.")}>
  <Seo title={tr('Cookie Policy — RE: Flaxel')} description={tr("Quali dati vengono salvati sul dispositivo e a cosa servono.")} path="/cookie"/>
  {sections.map(([title,text])=><section key={title}><h2>{tr(title)}</h2><p>{tr(text)}</p></section>)}
 </LegalLayout>;
}

