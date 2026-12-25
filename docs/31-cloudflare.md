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
| Richieste | 100.000, i messaggi in arrivo contano 1 ogni 20 | misurati 3,5 messaggi al secondo a caccia = 630 richieste l'ora a testa, più una al minuto per salvare: circa 145 ore-giocatore al giorno |
| Messaggi in uscita | non si pagano | la vista può essere ricca, il limite è la rete del telefono |
| Righe scritte | 100.000 | salvataggio raggruppato |

**Piano a pagamento** (minimo 5 $ al mese), stesse pagine: 1 milione di richieste al mese, poi 0,15 $ al milione; 400.000 GB-s, poi 12,50 $ al milione; 50 milioni di righe scritte, poi 1 $ al milione; 25 miliardi di righe lette, poi 0,001 $ al milione; 5 GB, poi 0,20 $ al GB al mese. I messaggi WebSocket in arrivo contano uno ogni 20, quelli in uscita e i ping con risposta automatica non si pagano. La durata si conta su 128 MB per oggetto acceso.

Fonti ufficiali lette il 24/12/2026: developers.cloudflare.com/durable-objects/platform/pricing (aggiornata il 23/12/2026), …/platform/limits (22/12/2026), …/best-practices/websockets, …/workers/platform/limits.

## Quanto costerebbe
**Misurato in locale**: 3,3-3,6 messaggi al secondo in arrivo a testa a caccia, 1,9-2,1 in corsa; memoria della stanza con 600-1.000 giocatori 27-53 MB (il limite è 128). **Stimato** (conti fatti sui prezzi qui sopra, mai provati su un conto vero):

| Uso | Richieste al mese | Righe scritte al mese | Durata al mese | Totale stimato |
|---|---|---|---|---|
| 10 amici, 2 ore al giorno | 0,4 milioni | circa 0,1 milioni | 28.000 GB-s | sta nel piano gratuito (circa 14.000 richieste al giorno) |
| 100 insieme, 4 ore al giorno | 8,3 milioni | circa 2 milioni | 55.000 GB-s | circa 6 $ (5 più 1 di richieste) |
| 1.000 insieme, 4 ore al giorno | 83 milioni | circa 22 milioni | 55.000 GB-s | circa 17 $ (5 più 12) |
| 1.000 insieme, sempre | 497 milioni | circa 130 milioni | 332.000 GB-s | circa 160 $ (5, 74 di richieste, 80 di righe) |

Come si conta: una zona accesa un'ora = 0,128 x 3.600 = 461 GB-s, con dieci giocatori o con mille: **conviene un canale pieno, non tanti mezzi vuoti**. Righe: un salvataggio al minuto a testa, fino a 3 righe l'uno (scheda, registro, magazzino), contate tutte: è il caso peggiore. Non è contata la durata dei conti, che si svegliano per pochi millesimi a ogni salvataggio.

**Apertura del programma**: al massimo 1 secondo di calcolo fuori dalle funzioni, altrimenti la pubblicazione viene rifiutata (errore 10021; …/workers/platform/limits, letto il 25/12/2026). Il nostro ne usa circa 0,09, misurati in Node: niente conti lunghi quando un file si apre.

**Da chiarire prima di pubblicare**: Cloudflare indica un limite morbido di **1.000 richieste al secondo per oggetto**. Mille giocatori a caccia mandano circa 3.500 messaggi al secondo a una sola zona, e non è scritto se i messaggi dei collegamenti già aperti contano tutti. Si sa solo con una prova di carico vera, che richiede l'ok di Daniele. Se contassero, due strade che non cambiano il gioco: raggruppare i comandi del client ogni 100 ms, oppure proporre un canale nuovo prima.

## Regole che nascono da qui
1. **Zona vuota = zona spenta.** Senza giocatori nessun timer: l'oggetto va a dormire (WebSocket Hibernation API) e la durata smette di contare. Al rientro il mondo si ricostruisce dal seme.
2. **Il client manda poco**: `muovi` solo quando cambia direzione o ogni 500 ms se continua a correre, mai oltre 10 al secondo. Obiettivo: sotto 4 messaggi al secondo di media.
3. **La simulazione avanza a passi da 50 ms ma il timer scatta ogni 100 ms** e fa due passi insieme: metà dei risvegli, stesso risultato.
4. **Mostri lontani dai giocatori dormono** (oltre 75 m): niente pensieri, niente messaggi.
5. **Un pacchetto solo per giocatore a ogni foto**, binario, solo le differenze. Se il server fatica i pacchetti si diradano da soli (docs/21.6).
   Se il timer resta indietro perché arrivano troppi messaggi, il giro lo fa partire il messaggio: il mondo non si ferma.
6. **Si salva a gruppi**: ogni 60 secondi se è cambiato qualcosa, subito per scambi, potenziamenti e oggetti rari.
7. **Ping con risposta automatica** (`setWebSocketAutoResponse`): non sveglia l'oggetto e non si paga.
8. Niente richieste al Worker durante il gioco oltre al collegamento iniziale.
