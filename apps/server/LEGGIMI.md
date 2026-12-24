# Server di Vaelora (Cloudflare, per ora solo in locale)

| Comando | Che cosa fa |
|---|---|
| `npm run avvio -w @vaelora/server` | accende il server su questa macchina, porta 8791. Si ferma con Ctrl+C |
| `npm run prova -w @vaelora/server` | prova completa con due client veri (circa due minuti) |
| `apps/client/prove-b/simulazione.html?rete=ws://localhost:8791/zona` | la pagina di prova collegata al server |

**Non si pubblica senza l'ok di Daniele.** `wrangler dev` lavora in locale e non tocca nessun account.

## Com'è fatto
- `src/index.ts`: smista. `/zona/<mappa>/<canale>`; senza canale sceglie il primo con posto.
- `src/zona.ts`: Durable Object di una zona, solo l'attacco a Cloudflare. `src/stanza.ts`: la zona vera (simulazione, ritmo, limiti, salvataggi), senza Cloudflare.
- `src/conto.ts`: Durable Object di un conto, con SQLite. Un solo personaggio collegato, una sola zona proprietaria, tutti i personaggi dello stesso regno.
- `packages/sim/src/codifica`: i messaggi binari, uguali da una parte e dall'altra.

## Canali e posti (docs/21.8)
- Cambiare canale = collegarsi a `/zona/<mappa>/<canale>`: 3 secondi, mai in combattimento, una volta al minuto. Se non si può, il server chiude con il codice 4006 e dice dove si trova il personaggio: il client ci torna da solo e spiega perché. Chi arriva da `/zona` torna nel canale dov'è già il suo personaggio.
- Chi apre il collegamento ha 20 secondi per entrare. Finché non entra non occupa un posto; al massimo 100 in attesa per canale, poi si chiude il più vecchio.

## Regole di consumo (docs/31)
Senza personaggi nel mondo non c'è nessun timer e l'oggetto dorme. Finché c'è almeno un personaggio il timer gira, l'oggetto NON può dormire e la durata si paga, anche con la Hibernation API. Chi perde la linea resta nel mondo 30 secondi.
Si salva ogni 60 secondi se è cambiato qualcosa, subito per livello, operazioni economiche e oggetti rari. Se la zona cade si perde al massimo un minuto di caccia normale.

## Limiti di sicurezza dell'accesso di prova
L'accesso è un gettone a caso di 256 bit creato dal client e tenuto sul dispositivo. Va bene per provare tra amici, non per il gioco vero:
1. Chi copia il gettone possiede il conto. Non c'è modo di cambiarlo, di revocarlo o di recuperarlo: se si cancellano i dati del browser il personaggio è perso.
2. Chiunque può creare quanti conti vuole: non c'è nessun limite per indirizzo. Prima di aprire al pubblico serve un limite davanti al Worker.
3. I nomi non sono unici: due conti possono avere lo stesso nome.
4. Il gettone viaggia nel primo messaggio, mai nell'indirizzo. In rete vera si usa solo `wss://` (cifrato).
5. Il server non conserva il gettone: il conto si chiama con la sua impronta SHA-256.
Prima dell'apertura vera si passa a docs/21.11 (codice via e-mail, passkey).
