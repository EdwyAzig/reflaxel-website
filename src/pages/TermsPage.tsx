// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { websiteCare } from '@/data/websiteOffers';
﻿import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { marketingMinimumMonths } from '@/data/marketingInvestment';
import { Seo } from '@/components/Seo';

export function TermsPage() {
  const t = useContent();

  return (
    <div className="pt-28 pb-16 min-h-screen section-muted" id="page-terms">
      <Seo
        title={tr("Condizioni commerciali — RE: Flaxel")}
        description={tr("Sintesi delle condizioni commerciali: prezzi indicativi, IVA, inclusioni, supporto, formazione e attivazione.")}
        path="/terms"
      />
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{t.terms.title}</h1>
        <p className="text-slate-600 mb-8">{t.terms.subtitle}</p>

        <div className="card-light p-8 space-y-6 text-slate-700 leading-relaxed">
          <section className="space-y-2"><h2 className="text-lg font-semibold text-slate-900">{tr("Marketing: durata e pagamento")}</h2><p>{tr("I pacchetti combinati e la gestione delle campagne pubblicitarie prevedono un impegno minimo di")} {marketingMinimumMonths}  {tr("mesi, con pagamento mensile. I piani solo social sono proposti per 3 o 6 mesi, al prezzo previsto per la durata scelta.")}</p><p>{tr("Il riepilogo distingue il compenso per i servizi dal budget pubblicitario previsto, pagato direttamente alla piattaforma. Per social e campagne acquistati separatamente sono indicate le rispettive durate. Attivazione ed extra, se necessari, sono quotati a parte.")}</p><p>{tr("Durata, importi e condizioni definitive sono riportati nella proposta commerciale da approvare prima dell’avvio. Il modulo sul sito serve a richiedere un contatto e non conclude l’acquisto.")}</p></section>
          <section className="space-y-2"><h2 className="text-lg font-semibold text-slate-900">{tr("Siti web: realizzazione e gestione")}</h2><p>{tr("La promozione Business 750 € anziché 850 € ed E-commerce 950 € anziché 1.250 € è riservata complessivamente ai primi 5 clienti che confermano l’acquisto di uno dei due piani. Si applica solo alla realizzazione; canoni ed extra restano invariati. Il modulo di contatto non prenota un posto: disponibilità e applicazione della promo sono confermate nella proposta. Esauriti i 5 posti, tornano i prezzi di listino.")}</p><p>{tr("La realizzazione è una voce una tantum, riferita all’ambito descritto per il piano scelto. Per i siti vetrina la gestione continuativa è facoltativa; hosting, dominio e manutenzione sono quotati separatamente.")}</p><p>{tr("Blog e riviste con database prevedono")} {websiteCare.editorial}  {tr("€/mese; e-commerce")} {websiteCare.commerce}  {tr("€/mese. Il canone comprende")} {websiteCare.database}  {tr("€ per infrastruttura/database e la restante quota per gestione tecnica e assistenza, con un impegno iniziale di")} {websiteCare.minimumMonths}  {tr("mesi e pagamento mensile. Controlli, backup e interventi inclusi sono definiti nella proposta.")}</p><p>{tr("Dominio, servizi esterni, commissioni del gestore pagamenti e attività oltre l’ambito concordato sono separati. I gestionali e i sistemi con processi aziendali complessi sono quotati come progetti software. Il sito raccoglie una richiesta: prezzi, condizioni e accessi sono confermati prima dell’avvio.")}</p></section>
          {t.terms.sections.map((s) => (
            <section key={s.title} className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/">
            <Button variant="outline">{t.terms.backHome}</Button>
          </Link>
          <Link to="/privacy">
            <Button variant="outline">{tr("Privacy Policy")}</Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}

