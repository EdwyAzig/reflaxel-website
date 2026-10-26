# Area clienti pubblica e futuro collegamento Supabase

## Stato pronto per la pubblicazione

- `/area-clienti` e i suoi sotto-percorsi aprono la presentazione pubblica con accessi in preparazione. I vecchi parametri `tab` e `client` non vengono usati per aprire dati o scegliere utenti.
- Email, password e pulsante di accesso sono disabilitati. Nessuna credenziale viene letta, salvata o inviata. Le azioni di contatto aprono il normale indirizzo dello studio, senza invii automatici.
- Il modulo locale è disponibile solo nel server di sviluppo: `/gestionale` e `/gestionale/anteprima-cliente`. Nella build pubblica il suo import è escluso con `import.meta.env.DEV`; `/gestionale/*` rimanda all’ingresso pubblico.
- L’archivio IndexedDB esistente è conservato. Non è stato migrato o cancellato.
- Nessuna registrazione pubblica o accesso fittizio. Aggiungere variabili Supabase non sblocca il workspace locale.

## Punti di collegamento

`src/portal/connection.ts` definisce l’adapter `PortalAuthAdapter`: sessione, accesso email/password, uscita e recupero password. L’implementazione attuale restituisce nessuna sessione e rifiuta accesso/recupero. La pagina usa uno stato pubblico esplicito, separato dall’archivio locale.

`src/portal/routes.ts` separa il percorso pubblico dalla preview di sviluppo. `ClientAccessPage.tsx` e `client-access.css` contengono la presentazione, il form e i pannelli informativi.

## Attivazione futura

1. Creare/configurare il progetto Supabase e installare l’SDK ufficiale nel repository. Il client pubblico futuro userà `VITE_PORTAL_SUPABASE_URL` e `VITE_PORTAL_SUPABASE_PUBLISHABLE_KEY` (esempio a fianco). Il prefisso `PORTAL` evita interferenze con la vecchia integrazione della demo software. Una secret key non va mai in una variabile `VITE_*`.
2. Implementare l’adapter con Supabase Auth (`signInWithPassword`, sessioni, sign out e recupero). Configurare URL di redirect, dominio reale e consegna email prima di offrire il recupero.
3. Associare l’utente autenticato a una membership cliente verificata nel database. Il `clientId` non deve provenire da query string, selettori locali o ruoli modificabili dall’utente. Gli inviti e i privilegi dello studio sono gestiti da un servizio autorizzato.
4. Sostituire l’archivio browser con un adapter remoto dedicato. Creare le tabelle per clienti, progetti, servizi, messaggi, materiali e ledger; applicare RLS per membership e autorizzazioni dello studio. Le note interne devono restare in una risorsa non leggibile dal cliente. Gestire i file in bucket privati con policy e URL autorizzati.
5. Eseguire promo, attribuzioni e movimenti economici sul server con transazioni/idempotenza; migrare i dati tramite backup validati. La conferma di un acquisto non può dipendere solo da codice nel browser.
6. Collegare un vero portale remoto protetto alla sessione, rimuovere lo stato di preparazione e abilitare il form solo dopo la verifica di auth e policy. Non reindirizzare un utente Supabase al gestionale IndexedDB di sviluppo.

## Fonti ufficiali consultate

- [Accesso email/password](https://supabase.com/docs/guides/auth/passwords)
- [Row Level Security e identità autenticata](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Chiavi pubblicabili e chiavi segrete](https://supabase.com/docs/guides/getting-started/api-keys)

## Verifica prima della pubblicazione

Usare `npm run build` e una preview della build, oltre al server dev. Verificare che `/area-clienti?tab=dashboard&client=qualsiasi` mostri solo l’ingresso pubblico, che `/gestionale` e `/gestionale/anteprima-cliente` rimandino a esso, e che l’output non contenga il chunk del gestionale locale. Conservare `public/_redirects` con il fallback SPA per gli URL diretti. Testare separatamente l’anteprima cliente nel server dev.

Verifiche eseguite: `typecheck:management`, `test:management`, build e `test:portal-build` passati. Nella preview della build su porta 5175, le due route del gestionale rimandano all’ingresso e i parametri della vecchia area clienti non aprono alcun workspace. Email e accesso risultano disabilitati. Nel server dev la nuova route dell’anteprima conserva il cliente selezionato. Verificati pannelli informativi e ancoraggio al form in un frame da 390 px (larghezza contenuto 375 px con scrollbar, nessun overflow orizzontale). Nessun dato utente o credenziale inserito nei test.
