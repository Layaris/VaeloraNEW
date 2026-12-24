# 31. Vaelora su Cloudflare, consumando poco

Parole di Daniele (24/12/2026): "devi ottimizzarlo per nn far consumare tutto il server di cloudflare". Questa scelta vale al posto del server Node con PostgreSQL di docs/21 per tutta la fase di prova. Le regole di docs/21 (il server decide, operazioni con chiave unica) restano. **Non si pubblica niente finché Daniele non lo dice.**

## Come è fatto
- **File del gioco**: statici, serviti da Cloudflare, con nome che contiene l'impronta e memoria nel browser per un anno: chi torna non riscarica niente.
- **Una zona (mappa + canale) = un Durable Object** con la stessa `packages/sim`. Il Worker davanti fa solo smistamento.
- **Salvataggi** nel database SQLite dentro ai Durable Object: un oggetto per conto, uno per zona.

## I numeri (pagine ufficiali lette il 24/12/2026)
| Voce | Gratis al giorno | Che cosa vuol dire per noi |
|---|---|---|
| Durata | 13.000 GB-s | una zona accesa 24 ore ne usa 0,128 x 86.400 = 11.059: **ci sta una sola zona sempre accesa** |
| Richieste | 100.000, i messaggi in arrivo contano 1 ogni 20 | 10 messaggi al secondo = 1.800 richieste l'ora a testa: circa 55 ore-giocatore al giorno |
| Messaggi in uscita | non si pagano | la vista può essere ricca, il limite è la rete del telefono |
| Righe scritte | 100.000 | salvataggio raggruppato |

Piano a pagamento: 1 milione di richieste e 400.000 GB-s al mese inclusi. Fonte: developers.cloudflare.com/durable-objects/platform/pricing.

## Regole che nascono da qui
1. **Zona vuota = zona spenta.** Senza giocatori nessun timer: l'oggetto va a dormire (WebSocket Hibernation API) e la durata smette di contare. Al rientro il mondo si ricostruisce dal seme.
2. **Il client manda poco**: `muovi` solo quando cambia direzione o ogni 500 ms se continua a correre, mai oltre 10 al secondo. Obiettivo: sotto 4 messaggi al secondo di media.
3. **La simulazione avanza a passi da 50 ms ma il timer scatta ogni 100 ms** e fa due passi insieme: metà dei risvegli, stesso risultato.
4. **Mostri lontani dai giocatori dormono** (oltre 75 m): niente pensieri, niente messaggi.
5. **Un pacchetto solo per giocatore a ogni foto**, binario, solo le differenze.
6. **Si salva a gruppi**: ogni 60 secondi se è cambiato qualcosa, subito per scambi, potenziamenti e oggetti rari.
7. **Ping con risposta automatica** (`setWebSocketAutoResponse`): non sveglia l'oggetto e non si paga.
8. Niente richieste al Worker durante il gioco oltre al collegamento iniziale.
