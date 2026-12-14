# Preparazione alla pubblicazione di Reflaxel

1. **Accessi.** Separare l’identità dello studio dagli account clienti e da REBITES. Collegare le tre voci del sito agli ambienti protetti. Controllare anche gli indirizzi diretti, la scadenza, l’uscita e il comportamento con configurazione assente.
2. **Privacy e cookie.** Usare `privacy-compliance` per ricostruire i flussi del modulo, dell’accesso, delle demo e degli archivi del browser. Verificare su GDPR e Garante quali informazioni servono e quando è richiesto il consenso. Scrivere Privacy, Cookie e Termini sul comportamento effettivo del sito.
3. **SEO tecnico e in pagina.** Usare `seo-audit` per controllare URL pubblici, canonical, hreflang, sitemap, robots, titoli e descrizioni nelle tre lingue. Verificare le pagine riservate, i collegamenti interni e gli stati 404.
4. **Dati strutturati.** Usare `schema` dopo la verifica delle pagine. Confrontare JSON-LD servito e DOM, mantenendo identificatori stabili e informazioni verificabili.
5. **Collaudo.** Compilare la build Netlify e verificare HTTP, accessi autorizzati e negati, navigazione mobile, pagine legali e artefatti SEO. Registrare le configurazioni o le verifiche di produzione ancora necessarie.

Skill installate nel progetto dalle revisioni GitHub `64d38bd2457a813a7c8db1f2f7d0a0cd87bdecb1` (SEO e schema) e `1c15070dc761da6dbd7ea1ab15e042b584ed7ea7` (privacy).

## Configurazione Netlify

- L’account dello studio abilita Gestionale Studio, Creative Studio e Ads Manager. Le tre variabili `REFLAXEL_MANAGEMENT_EMAIL`, `REFLAXEL_MANAGEMENT_PASSWORD_HASH` e `REFLAXEL_MANAGEMENT_SESSION_SECRET` servono in produzione, nello scope Functions. Non usare il prefisso `VITE_`. Il segreto di firma richiede almeno 32 caratteri. Lo script `scripts/configure-rebites-management.mjs` prepara le impostazioni locali senza salvare la password in chiaro.
- L’Edge Function `studio-assets` verifica la sessione prima di servire questi bundle. Le pagine d’ingresso hanno `noindex`. I deploy preview tengono l’accesso dello studio disattivato. La creazione degli account REBITES resta un’integrazione separata e opzionale.
- Gestionale Studio e Ads Manager continuano a salvare i propri archivi nel browser. Per passare da un dispositivo all’altro usare i backup di ciascuno strumento. Creative Studio può usare il workspace cloud già previsto con le sue variabili `VITE_STUDIO_SUPABASE_*` e il suo schema separato. Non importare archivi reali in un browser di prova condiviso.

## Area clienti

- La migrazione `supabase/migrations/20261214090000_client_portal.sql` è stata eseguita dallo SQL Editor del progetto [Reflaxel Software](https://supabase.com/dashboard/project/hspzarphajtvqxayuibr). L’applicazione manuale non ha aggiornato lo storico delle migrazioni CLI. La verifica ha confermato RLS attiva, lettura anonima negata, scrittura disabilitata per i clienti e zero profili presenti.
- Le registrazioni pubbliche sono state disattivate. Il ritorno predefinito è `https://reflaxel.com/it/area-clienti?accesso=password`. Sono già salvati i quattro ritorni, uno senza prefisso e uno per ciascuna lingua. L’URL Supabase e la chiave pubblicabile del portale sono impostati per i deploy di produzione su Netlify. Resta da configurare SMTP per inviti e recupero password. Dopo aver invitato il cliente, abilitare la sua riga in `reflaxel_client_portal` associandola al suo ID Auth. Verificare con due identità che l’una possa vedere soltanto il proprio aggiornamento.
- Il portale mostra il progetto e l’ultimo aggiornamento inserito per quel cliente. L’archivio locale dello studio resta separato e non viene caricato sul portale.

## Dati legali e controlli SEO

- Verificare i dati effettivi del prestatore e del titolare del trattamento. Pubblicare la denominazione, il recapito postale e la partita IVA se applicabile tramite `VITE_LEGAL_OPERATOR`, `VITE_LEGAL_ADDRESS` e `VITE_LEGAL_VAT`. Confermare con il titolare i destinatari, i trasferimenti applicabili, le regole di conservazione e le condizioni commerciali prima di usare i testi in produzione.
- Gli strumenti attuali usano cookie di sessione e memoria locale. Il sito pubblico serve i caratteri dal proprio dominio. Non ci sono script pubblicitari o di profilazione nelle pagine pubbliche collaudate. Se si introduce un tracciatore facoltativo, rivalutare informativa, consenso e rifiuto prima di attivarlo.
- Le pagine pubbliche hanno canonical e alternate reciproche in IT, EN e RO. Il sitemap offre solo gli URL pubblici; accessi, ambienti riservati e demo restano fuori. Verificare i segnali sul dominio dopo la pubblicazione e inviare il sitemap dalla proprietà Search Console già verificata. La build ora fornisce i metadati in HTML; il corpo del sito viene renderizzato da React.

Riferimenti · [GDPR, artt. 6 e 13](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32016R0679) · [Linee guida cookie del Garante](https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876) · [Obblighi informativi del prestatore](https://www.parlamento.it/parlam/leggi/deleghe/03070dl.htm) · [Google Search Central, varianti linguistiche](https://developers.google.com/search/docs/specialty/international/localized-versions) · [Google Search Central, Organization](https://developers.google.com/search/docs/appearance/structured-data/organization)
