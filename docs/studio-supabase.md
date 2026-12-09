# Reflaxel Studio — attivazione Supabase

SDK ufficiale installato e integrato per OTP, sessioni e logout. Adapter Data API e Storage implementati. Nessun progetto Supabase reale è stato creato o modificato: servono il progetto scelto, la sua configurazione Auth e il collaudo delle policy prima di aprire accessi ai clienti.

## Schema iniziale

In un progetto di sviluppo, controllare prima le tabelle e le policy Storage esistenti. Applicare `supabase/studio-schema.sql` nel SQL Editor, poi eseguire `supabase/studio-security-check.sql`. È un bootstrap per una nuova installazione, non uno script da rieseguire sopra tabelle esistenti.

- `studio_workspaces`: un documento per azienda, proprietario e revisione.
- `studio_members`: editor e reviewer per singolo workspace.
- `studio_reviews`: riscontri immutabili con utente Auth, progetto e revisione.
- Bucket privato `studio-assets`: immagini e font con percorso `workspaceUUID/sha256.estensione`.
- Funzioni interne nello schema non esposto `private` per membership e integrità.

Le policy verificano l’utente Auth e i ruoli nel database. Non usano metadati modificabili dall’utente. Il proprietario gestisce gli accessi; l’editor modifica i documenti ma non assegna ruoli; il reviewer legge e registra riscontri. Le tabelle non sono leggibili dagli utenti anonimi. I riscontri non sono modificabili o eliminabili tramite API, neppure dal proprietario.

Gli oggetti sono privati e immutabili. Non si usano URL pubblici: il browser li legge con il token della sessione e ricostruisce le immagini in memoria. La rimozione di un workspace non cancella automaticamente gli oggetti Storage; l’eventuale pulizia resta un’attività amministrativa sul server.

Il bootstrap aggiornato ammette PNG/JPEG/WebP e font WOFF2/TTF/OTF. Se lo schema precedente è già installato, controllare bucket e policy e valutare il solo setup additivo `supabase/studio-font-storage.sql`: aggiunge i MIME e le estensioni dei font mantenendo bucket privato, ruoli e immutabilità. Non è stato applicato al progetto reale. Non rieseguire il bootstrap per aggiungere i font.

I font sono parte del Business DNA del solo cliente. L’adapter li carica nello Storage privato e li reidrata con il documento; non conserva i file inline nel JSON remoto. Le note della moodboard vengono filtrate per azienda. I test HTTP simulati includono font, deduplicazione e riapertura, ma la configurazione Storage reale va verificata nel progetto scelto.

## Configurazione Auth

1. Abilitare Email Auth e configurare SMTP per la consegna delle email ai clienti.
2. Creare gli utenti dello studio e dei clienti dal pannello Auth. L’app usa `shouldCreateUser: false`: richiedere un codice non crea account.
3. Nel template **Magic Link** mostrare il codice `{{ .Token }}`, ad esempio `<p>Il tuo codice per Reflaxel Studio: {{ .Token }}</p>`. L’interfaccia richiede un codice, non un link. Configurare scadenze e limiti delle richieste nel pannello Auth.
4. Impostare `.env.local` e riavviare Vite, oppure ricostruire il sito:

```dotenv
VITE_STUDIO_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_STUDIO_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Usare soltanto una chiave pubblicabile. Le chiavi `sb_secret_*` e i JWT `service_role` non sono accettati e non devono essere inseriti in variabili `VITE_*`. Sono supportate anche le precedenti chiavi `anon` con ruolo JWT `anon`.

La configurazione Studio è separata dal futuro portale generale `/area-clienti`, che mantiene il proprio comportamento attuale.

## Utilizzo

Aprire **Cloud e accessi**, accedere e scegliere **Carica il cliente attivo**. Il primo caricamento crea un workspace vuoto di proprietà dell’utente, carica le immagini private e infine salva il documento. Se l’upload si interrompe, i materiali locali restano disponibili; il workspace remoto può rimanere vuoto fino al tentativo successivo.

Le immagini inline diventano riferimenti Storage nel database. Gli asset globali del workspace vengono copiati come privati del cliente. Non vengono caricati altri clienti, dati contabili, campagne o conoscenza del gestionale.

Il caricamento cloud è esplicito. Gli aggiornamenti confrontano la revisione di partenza e rifiutano le scritture concorrenti. Aggiornare l’elenco non adotta automaticamente una nuova versione come base. Per un workspace già presente bisogna aprire la versione condivisa e scegliere se importarla o conservare intenzionalmente il lavoro locale per sostituirla. Non è previsto un merge automatico.

**Apri nello Studio locale** scarica prima un backup e sostituisce soltanto l’azienda con lo stesso ID. Riporta i riscontri della revisione cloud attuale nel verbale locale. I salvataggi successivi restano locali fino a un nuovo caricamento. I token sono conservati soltanto in memoria: ricaricare la pagina richiede un nuovo accesso.

Il proprietario può assegnare o revocare accessi usando l’UUID di un utente Auth già creato. Queste operazioni non inviano email. La revoca della membership viene verificata dalle policy alle richieste successive, senza dipendere da ruoli conservati nel JWT.

Un reviewer può approvare o richiedere modifiche sulla versione condivisa. Il backend verifica identità, presenza del progetto e revisione corrente. Una nuova revisione conserva gli esiti precedenti come storici.

## Verifiche richieste sul progetto reale

- Eseguire `supabase/studio-security-check.sql`: tre tabelle con RLS, bucket privato e booleani finali tutti `false`.
- Eseguire `supabase/tests/studio_rls.sql` con pgTAP su un database di sviluppo. Le fixture vengono annullate con rollback. Con CLI installata, consultare prima `supabase --help` e `supabase test --help` per il comando DB supportato.
- Provare account proprietario A, proprietario B, editor e reviewer, inclusi accessi negati a workspace diversi e modifiche vietate ai reviewer.
- Verificare upload/download Storage con gli stessi account. Policy Storage generali già presenti possono combinarsi con quelle nuove: nessuna deve esporre `studio-assets`.
- Verificare due browser sulla stessa revisione, riscontri su versioni vecchie e revoca degli accessi.
- Eseguire gli advisor Supabase di sicurezza e prestazioni dopo l’applicazione.

`node scripts/test-studio-cloud.mjs` verifica SDK Auth e contratto HTTP usando risposte simulate: OTP, rifiuto delle chiavi segrete, upload privato, deduplicazione, isolamento degli snapshot, conflitti di versione e logout. Non sostituisce i test RLS nel database.

Riferimenti: [Email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage](https://supabase.com/docs/guides/storage/security/access-control).
