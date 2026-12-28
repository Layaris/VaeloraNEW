# Server di Vaelora (Cloudflare, per ora solo in locale)

| Comando | Che cosa fa |
|---|---|
| `npm run avvio -w @vaelora/server` | accende il server su questa macchina, porta 8791. Si ferma con Ctrl+C |
| `npm run prova -w @vaelora/server` | prova completa con due client veri (circa due minuti) |
| `npm run prova:accesso -w @vaelora/server` | accesso, dispositivi, recupero, canali, segnalazioni, guasto |
| `node apps/client/prove-b/accesso.prova.mjs [cartella]` | le schermate di accesso contro il server vero, computer e telefono |
| `node tools/b/prova-carico.mjs` | **prova di carico**: 2, 30 e 300 giocatori finti con rete lenta, linee tagliate, telefoni spenti, server ucciso e riacceso; alla fine controlla che niente sia perso o doppio. Con un numero, solo quello |
| `node tools/b/giocatori-finti.mjs ws://127.0.0.1:8820 400 30 --accendi --processi=2 --leggeri` | tanti giocatori finti collegati davvero |
| `node tools/b/server-nodo.mjs 8821` | la stessa stanza senza Cloudflare, per provarne mille |
| `npm run avvio`, poi `http://localhost:5173/?rete=ws://localhost:8791/zona` | il gioco vero collegato al server, con l'accesso. Con `&nome=Aria` si salta l'accesso |

**Non si pubblica senza l'ok di Daniele.** `wrangler dev` lavora in locale e non tocca nessun account.

## Com'è fatto
- `src/index.ts`: smista. `/zona/<mappa>/<canale>`; senza canale sceglie il primo con posto.
- `src/zona.ts`: Durable Object di una zona, solo l'attacco a Cloudflare. `src/stanza.ts`: la zona vera (simulazione, ritmo, limiti, salvataggi), senza Cloudflare.
- `src/conto.ts`: Durable Object di un conto, con SQLite. Un solo personaggio collegato, una sola zona proprietaria, tutti i personaggi dello stesso regno.
- `src/accesso.ts`: le richieste `/accesso/…` (ospite, codice, entra, recupero, conto, dispositivi). `src/impronte.ts`: gettoni e impronte. `src/registro.ts`: che cosa è cambiato tra due schede.
- `src/altrove.ts`: amici e sussurri tra canali. Se le altre zone non rispondono il gioco va avanti e si vede solo chi è qui.
- `src/indice.ts`: Durable Object dei nomi unici, delle presenze (in quale canale gioca ognuno, uno per regno), dei freni per indirizzo e della posta (oggi finta). `src/moderazione.ts`: le segnalazioni.
- `src/bancarelle.ts`: le bancarelle di una zona, chi ce l'ha in un altro canale, le compere da lontano. `src/mercato.ts`: Durable Object unico con tutte le bancarelle (per cercare) e il registro delle vendite. Prova: `npm run prova:mercato`.
- **Diario della zona**: quando due personaggi cambiano insieme (scambio, duello con scommessa, oggetto a terra) le due schede si scrivono in un colpo solo nella zona, poi vanno nei conti. Dopo un guasto si riparte da lì.
- `packages/sim/src/codifica`: i messaggi binari, uguali da una parte e dall'altra.

## Canali e posti (docs/21.8)
- Cambiare canale = collegarsi a `/zona/<mappa>/<canale>`: 3 secondi, mai in combattimento, una volta al minuto. Se non si può, il server chiude con il codice 4006 e dice dove si trova il personaggio: il client ci torna da solo e spiega perché. Chi arriva da `/zona` torna nel canale dov'è già il suo personaggio.
- Chi apre il collegamento ha 20 secondi per entrare. Finché non entra non occupa un posto; al massimo 1.000 in attesa per canale, poi si chiude il più vecchio.

## Regole di consumo (docs/31)
Senza personaggi nel mondo non c'è nessun timer e l'oggetto dorme. Una bancarella aperta non tiene accesa la zona: sta scritta, si vende da lontano senza accendere il mondo, e torna al suo posto quando entra qualcuno. Finché c'è almeno un personaggio il timer gira, l'oggetto NON può dormire e la durata si paga, anche con la Hibernation API. Chi perde la linea resta nel mondo 30 secondi. Un telefono spento non avvisa: dopo 100 secondi senza battito la linea vale come caduta. Il gruppo sta anche nel salvataggio di ognuno: se la zona cade, chi rientra entro 10 minuti ritrova i compagni.
Si salva ogni 60 secondi se è cambiato qualcosa, subito per livello, operazioni economiche e oggetti rari. Se la zona cade si perde al massimo un minuto di caccia normale.

## Accesso (docs/21.11)
- Il gettone è fatto di conto e segreto, dura 30 giorni dall'ultimo uso e viaggia solo nell'intestazione o nel primo messaggio, mai nell'indirizzo. Il server tiene solo l'impronta SHA-256.
- `PROVA=1` (solo in locale, lo mette `npm run avvio`): l'e-mail è finta e il codice torna nella risposta; valgono anche i gettoni a caso dei giocatori finti; si apre `/stato/moderazione`. **Mai accenderlo su un server pubblico.**
- Senza `PROVA` l'accesso con e-mail resta spento finché non c'è il segreto `EMAIL_PEPE` e un servizio che spedisce. Nel repository c'è solo il nome.
- `ORIGINI`: da quali pagine si può chiedere l'accesso.

## Che cosa manca
Passkey, Google, Apple, e-mail vere, banco di regia. Mai provato su Cloudflare vero.
