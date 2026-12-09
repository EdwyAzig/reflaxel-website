# Clienti e account REBITES dal gestionale Reflaxel

Il punto di lavoro è il gestionale studio su `http://127.0.0.1:5174/it/gestionale`. La sezione REBITES mette prima i clienti; il listino è un approfondimento richiudibile. Il pulsante Nuovo cliente REBITES apre l’anagrafica con la creazione dell’account preselezionata. Nei nuovi inserimenti sito e note sono facoltativi e raccolti in un dettaglio.

Gestionale, Ads Manager e Creative Studio richiedono email e password dello studio prima di montare le schermate e leggere gli archivi locali. La stessa sessione vale per tutti e tre; il pulsante Esci dal gestionale la chiude. Dopo l’anagrafica si conferma la creazione dell’account cliente. Non servono un secondo login amministrativo su REBITES o chiavi Supabase nel browser. Il server dello studio usa il progetto Supabase configurato nel backend REBITES. L’account cliente viene creato in Supabase Auth con una password iniziale casuale e l’email confermata dall’operatore; l’operatore deve confermare esplicitamente l’assegnazione prima della creazione.

Email, password iniziale e indirizzo di accesso possono essere copiati e consegnati al cliente. La password è mostrata solo nella risposta della creazione, inizialmente mascherata. Non viene scritta nella scheda cliente, nei backup, nei log o in un file di credenziali. Il browser conserva soltanto ID dell’utente, email e data di creazione. Il cliente entra su `https://bites.reflaxel.com`; il backend REBITES gli presenta il proprio percorso di configurazione del locale se non ne ha già uno.

La scheda cliente ha tre sezioni: Riepilogo, Servizi e preventivi, Incassi del cliente. Canoni concordati e incassi registrati sono presentati separatamente. Gli incassi sono filtrabili per servizio e mese; il totale include gli storni. La registrazione di un incasso dalla scheda propone soltanto gli accordi attivi o completati di quel cliente. Non vengono eseguiti addebiti o rimborsi bancari.

## Server locale e configurazione

La configurazione privata è in `.env.local`, escluso da Git. Le variabili sono `REFLAXEL_MANAGEMENT_EMAIL`, `REFLAXEL_MANAGEMENT_PASSWORD_HASH`, `REFLAXEL_MANAGEMENT_SESSION_SECRET`, `REBITES_SUPABASE_URL` e `REBITES_SUPABASE_SERVICE_ROLE_KEY`. La password dello studio è salvata soltanto come hash scrypt con sale casuale; il segreto di sessione è distinto dalla chiave Supabase.

`scripts/configure-rebites-management.mjs` riceve una riga JSON con email e password da stdin, senza eco sul terminale interattivo. Legge il collegamento Supabase dalla configurazione locale del progetto REBITES adiacente e aggiorna solo le variabili dedicate in `.env.local`. Non stampare o passare queste credenziali come argomenti della shell. Il comando non crea account e non modifica il database.

Le operazioni amministrative sono gestite da `server/rebites-management.mjs`, montato dal plugin Vite sotto `/api/management/rebites/`. La sessione firmata dura due ore e usa un cookie HttpOnly con SameSite Strict; le scritture richiedono la stessa origine. Le origini locali ammesse sono 127.0.0.1 e localhost sulla porta 5174. I tentativi di accesso errati sono limitati. La sessione è legata all’operatore e al progetto Supabase.

L’accesso dello studio verifica le credenziali locali ed è indipendente dalla disponibilità di REBITES. La creazione degli account richiede sia la sessione dello studio sia il collegamento Supabase. Gli utenti esistenti non vengono riassegnati né ricevono una password nuova. Ripetere una richiesta della stessa anagrafica recupera l’account già creato, senza duplicarlo e senza recuperare la password iniziale. Il collegamento alla scheda può essere salvato di nuovo se un errore locale interrompe la persistenza dopo la creazione remota.

Il gestionale e questo endpoint amministrativo rimangono strumenti del server locale; non sono inclusi nella pubblicazione statica del sito. Non è stato aggiunto un endpoint pubblico di provisioning o alterato il backend REBITES. Per un gestionale condiviso ospitato serviranno autenticazione e archivio server del gestionale stesso.

## Verifiche

- `npm run typecheck:management`
- `npm run test:management`
- `npm run test:management-accounts`
- `npm run test:client-workflow`
- `npm run test:workspace-access`
- `npm run test:management-browser`
- `npm run test:i18n`

I test del provisioning e del browser usano utenti dimostrativi e API simulate: controllano autorizzazione, origine, scadenza, duplicati, recupero dopo una risposta persa, password non persistite, cambio piano, incassi del cliente, storni e telefono. Verificano anche il blocco dei tre workspace prima dell’accesso, sessione condivisa, logout e software subito sotto la hero con REBITES per primo. Il collegamento effettivo al progetto REBITES è stato verificato separatamente tramite una lettura amministrativa, senza creare utenti di collaudo nel progetto reale.
