# 31. Vaelora su Cloudflare, consumando poco

Parole di Daniele (24/12/2026): "devi ottimizzarlo per nn far consumare tutto il server di cloudflare". Questa scelta vale al posto del server Node con PostgreSQL di docs/21 per tutta la fase di prova. Le regole di docs/21 (il server decide, operazioni con chiave unica) restano. **Non si pubblica niente finché Daniele non lo dice.**

## Come è fatto
- **File del gioco**: statici, serviti da Cloudflare, con nome che contiene l'impronta e memoria nel browser per un anno: chi torna non riscarica niente.
- **Una zona (mappa + canale) = un Durable Object** con la stessa `packages/sim`. Il Worker davanti fa solo smistamento.
- **Salvataggi** nel database SQLite dentro ai Durable Object: un oggetto per conto, uno per zona.

## I numeri (pagine ufficiali lette il 24/12/2026, rilette il 27/12: uguali)
| Voce | Gratis al giorno | Che cosa vuol dire per noi |
|---|---|---|
| Durata | 13.000 GB-s | una zona accesa 24 ore ne usa 0,128 x 86.400 = 11.059: **ci sta una sola zona sempre accesa** |
| Richieste | 100.000, i messaggi in arrivo contano 1 ogni 20 | con 4 messaggi al secondo sono 720 richieste l'ora a testa, più circa 140 per salvare: circa 115 ore-giocatore al giorno |
| Messaggi in uscita | non si pagano | la vista può essere ricca, il limite è la rete del telefono |
| Righe scritte | 100.000 | misurate circa 380 l'ora a testa: circa 260 ore-giocatore al giorno |

**Piano a pagamento** (minimo 5 $ al mese), stesse pagine: 1 milione di richieste al mese, poi 0,15 $ al milione; 400.000 GB-s, poi 12,50 $ al milione; 50 milioni di righe scritte, poi 1 $ al milione; 25 miliardi di righe lette, poi 0,001 $ al milione; 5 GB, poi 0,20 $ al GB al mese. I messaggi WebSocket in arrivo contano uno ogni 20, quelli in uscita e i ping con risposta automatica non si pagano. La durata si conta su 128 MB per oggetto acceso.

Fonti ufficiali lette il 24/12/2026 e rilette il 27/12/2026: developers.cloudflare.com/durable-objects/platform/pricing (aggiornata il 23/12/2026), …/platform/limits (22/12/2026), …/best-practices/websockets, …/workers/platform/limits.

## Quanto costerebbe
Rifatto il 27/12/2026 con `node tools/b/consumo.mjs <giocatori>`: il server vero gira nel motore di Cloudflare **sul nostro computer** (niente conto, niente rete), con giocatori finti che usano il client di rete vero. Nove su dieci cacciano, uno su dieci scambia, compra e vende senza fermarsi mai: un giocatore vero al mercato consuma meno.

**MISURATO in locale**, a testa, per un'ora di gioco, prima e dopo le riduzioni:

| Giocatori | Messaggi in arrivo | Salvataggi e altre chiamate | Righe scritte, prima | Righe scritte, dopo | Righe lette | Dal server |
|---|---|---|---|---|---|---|
| 10 | 1,7 al secondo | 191 | 906 | **598** (-34%) | 729 | 3,8 MB |
| 100 | 1,8 al secondo | 140 | 566 | **378** (-33%) | 523 | 4,5 MB |
| 1.000 | 1,4 al secondo | 132 | 602 | **421** (-30%) | 2.131 | 7,1 MB |

Con dieci giocatori i due al mercato pesano il doppio, quindi le righe a testa sono di più. Con mille il nostro computer era al limite: i messaggi, in arrivo e in uscita, sono meno di quelli veri. Un ingresso con la sua uscita: 8-9 richieste e circa 42 righe, contando la nascita del personaggio. Memoria della stanza con 600-1.000 giocatori: 27-53 MB, misurata il 24/12 (il limite è 128).

**STIMATO** (mai provato su un conto vero): i conti sui prezzi qui sopra. Le differenze dai numeri misurati sono tutte prudenti: 4 messaggi in arrivo al secondo (3,5 di comandi e mezzo di `eco`) invece dei circa 2 misurati, perché chi caccia stretto con il client vero ne manda di più; due ingressi e uscite al giorno, contati come se il personaggio nascesse ogni volta; la durata dei conti presa dai tempi di questo computer con cento giocatori (con mille era ingolfato e i tempi non valgono).

| Uso | Richieste al mese | Righe scritte al mese, prima e dopo | Durata al mese | Costo al mese, prima e dopo |
|---|---|---|---|---|
| 10 amici, 2 ore al giorno | 0,6 milioni | 0,6 -> 0,4 milioni | 28.000 GB-s | piano gratuito (18.000 richieste e 13.000 righe al giorno) |
| 100 insieme, 4 ore al giorno | 10 milioni | 7,1 -> 4,8 milioni | 59.000 GB-s | circa 6 $, uguale (5 più 1 di richieste) |
| 1.000 insieme, 4 ore al giorno | 103 milioni | 75 -> 53 milioni | 92.000 GB-s | circa 45 $ -> **23 $** (5, 15 di richieste, 3 di righe) |
| 1.000 insieme, sempre | 614 milioni | 436 -> 306 milioni | 553.000 GB-s | circa 485 $ -> **354 $** (5, 92 di richieste, 256 di righe, 2 di durata) |

I numeri di prima del 27/12 (17 $ e 160 $ per mille) erano troppo bassi: contavano 3 righe al minuto a testa; quelle vere sono tra 6 e 7 (9 o 10 prima delle riduzioni), perché un ritrovamento raro, uno scambio o una bancarella si scrivono subito e a caccia cambia sempre qualcosa.

**Il messaggio `eco`** (dal 28/12: quattro all'ingresso, poi uno ogni 2 secondi solo mentre si combatte; serve al combattimento fluido). La tabella dei numeri misurati è di prima; rimisurato con 100 giocatori, 3 minuti:

| Intervallo | `eco` al secondo a testa, misurati | Il massimo, se si combatte sempre | Quanto pesa al mese con mille per 4 ore | con mille sempre |
|---|---|---|---|---|
| 2 secondi (com'è) | 0,29 | 0,5 = 90 richieste l'ora | fino a 1,6 $ | fino a 9,7 $ |
| 5 secondi | 0,12 | 0,2 = 36 richieste l'ora | fino a 0,6 $ | fino a 3,9 $ |

Oggi non pesa: con dieci o cento giocatori non cambia il costo. **Proposta**: lasciarlo a 2 secondi e passare a 5 solo se i giocatori saranno centinaia per tutto il giorno; allora si tengono gli ultimi 4 al posto degli ultimi 8, così il ritardo di rete resta calcolato sugli ultimi 20 secondi circa.

Come si conta: una zona accesa un'ora = 0,128 x 3.600 = 461 GB-s, con dieci giocatori o con mille: **conviene un canale pieno, non tanti mezzi vuoti**. La tabella vale per una zona sola; ogni altra zona accesa giorno e notte aggiunge circa 332.000 GB-s al mese (4 $, passati i 400.000 compresi).

**Che cosa è stato ridotto** (senza toccare ritmo e precisione dei movimenti, né la regola "al massimo un minuto perso"):
- registro di aurei e oggetti: 1 riga invece di 2 a ogni scrittura (il contatore automatico di SQLite ne scriveva una sua);
- diario della zona, per scambi e bancarelle: 2 righe invece di 3 a ogni passaggio;
- presenze: 1 riga invece di 2.
Lo controlla `apps/server/src/righe.test.ts`.

**Che cosa si può ancora ridurre, solo se un giorno i giocatori saranno davvero centinaia** (proposte, niente è fatto):
1. **Messaggi**: il client raccoglie in uno solo i comandi partiti insieme (muovi, attacca, abilità). Non aggiunge ritardo se si uniscono solo quelli dello stesso fotogramma.
2. **Registro a caccia**: una riga ogni dieci minuti per il bottino normale, subito per tutto il resto. Toglierebbe quasi metà delle righe di chi caccia, ma il registro sarebbe meno fine: si guadagna solo sopra i 50 milioni di righe al mese.

**Quello che in locale non si può sapere**: quanto dura davvero una chiamata fra due oggetti lontani, quanto regge un processore di Cloudflare con mille persone nella stessa zona, se il limite di 1.000 richieste al secondo conta i messaggi, quanto cresce lo spazio del registro in mesi (fino a 5 GB è compreso).

**Attenzione alle prove in locale**: `wrangler dev` tiene un suo registro di tutto quello che succede. Con 160 collegamenti si ingolfa e le richieste nuove restano appese per minuti: sembra il server che cade, e non lo è. Si spegne con `X_LOCAL_OBSERVABILITY=false`, già messo in tutte le prove e in `npm run avvio` del server. Con mille giocatori le richieste nuove possono restare in coda anche così.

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

## La facciata: pagina principale, ingresso e guida (parte A, 27/12/2026)
Pagine ufficiali rilette il 27/12/2026: i **file fermi** (pagina, immagini, modelli, guida) sono gratis e senza limite anche nel piano gratuito, purché non passino dal Worker; il Worker gratuito ha 100.000 richieste al giorno e 10 ms di calcolo l'una; al massimo 20.000 file da 25 MB l'uno. Attenzione alle **100.000 righe scritte al giorno**: contano anche le cancellazioni, le sveglie e la creazione delle tabelle. Fonti: developers.cloudflare.com/workers/static-assets/billing-and-limitations, …/static-assets/routing/worker-script, …/workers/platform/limits, …/durable-objects/platform/pricing.

**Misurato in locale** (27/12, versione costruita dentro `wrangler dev`, contando ogni chiamata e ogni riga; mai provato su un conto vero):

| Chi arriva | Richieste al Worker prima | adesso | Chiamate agli oggetti prima | adesso | Righe scritte prima | adesso |
|---|---|---|---|---|---|---|
| Guarda la pagina o la guida e se ne va | 0 | **0** | 0 | **0** | 0 | **0** |
| Giocatore nuovo, fino al mondo e all'uscita | 3 | **2** | 15 | **12** | circa 57 | **circa 56** |
| Chi torna e preme "Continua" | 2 | **1** | 11 | **8** | 13 | **12** |
| Chi torna e vuole cambiare personaggio, in più | | 1 | | 3 | | 1 |
| Nome già preso | dentro al mondo | 1 | | 2 | un conto inutile | 1, nessun conto |

- **Il conto nasce solo con il nome.** Regno, classe, corpo e aspetto si scelgono senza chiamare nessuno; "Entra" manda nome e classe insieme alla richiesta di ospite, che prenota il nome e solo se è libero crea il conto.
- **"Continua" non chiede il conto**: usa l'ultimo personaggio ricordato dal dispositivo e apre subito il collegamento. Se il server dice di no si torna al fuoco.
- Delle circa 56 righe di un giocatore nuovo **34 sono le tabelle vuote** del suo conto, create tutte subito. Proposta per la parte B: crearle quando servono. Oggi 100.000 righe bastano per circa 1.700 iscritti nuovi in un giorno.
- Niente contatore dei giocatori collegati, niente notizie dal server, nessuna statistica di visita.

**Configurazione del sito intero**: `npm run costruisci && node tools/sito/cloudflare.mjs` scrive `apps/server/wrangler.sito.json` (non va nel repository) partendo da `wrangler.jsonc`. Svegliano il server solo `/accesso/*`, `/canali`, `/canali/*`, `/zona`, `/zona/*`: la strada nuda e quella con `/*` vanno scritte tutte e due, altrimenti `/zona` riceve una pagina 404 e non entra nessuno (errore trovato provando la versione vera). Un indirizzo sbagliato riceve la pagina 404 ferma. I **canali sono 2** invece di 10: per due o tre amici bastano, e `/canali` sveglia ogni zona che elenca. `_headers`: un anno di memoria per i file con l'impronta nel nome, sempre ricontrollate le pagine.

**Peso, versione costruita, compressa**: prima schermata completa circa 180 KB (pagina 12, caratteri 63, nome in bronzo 14-30, fotografia 68-91); fino alla fine del caricamento 593 KB al computer e 717 KB al telefono. Primo disegno 0,31 s su telefono a 9 Mbit, 0,37 s a 1,6 Mbit. Poi, a riposo e se non è attivo il risparmio dati, si prepara il gioco: 756 KB. Fino al personaggio in piedi altri 7,8 MB, fino al mondo circa 10 MB in tutto. Il sito intero: 1.272 file, 531 MB (505 sono i modelli, già così prima), nessun file oltre 20 MB. **Al primo invio su Cloudflare partono tutti i 531 MB, poi solo i file cambiati.**

**Prima di pubblicare servono, e li decide Daniele**: il sì, il conto Cloudflare, il segreto `EMAIL_PEPE` e un servizio per le e-mail. Senza e-mail si gioca lo stesso come ospiti e con il codice di recupero; "Ho già un conto" con l'indirizzo risponde che l'invio è spento.
