# 29. Decisioni aperte

Le proposte **[P]** valgono già: si lavora con quelle senza fermarsi. Daniele può cambiarle quando vuole. **Non mandargli questa lista tutta insieme**: si chiede una cosa alla volta, quando serve davvero, con opzioni e una raccomandazione.

| N. | Decisione | Proposta attuale | Quando chiederla |
|---|---|---|---|
| 1 | Nome del gioco | Vaelora resta (confermato nel vecchio progetto) | mai, salvo suo messaggio. Prima del lancio: verifica del marchio |
| 2 | Quanto è lungo il percorso | livello massimo 100 (deciso il 24/12); circa 850 ore da soli stimate, 480-570 in gruppo. `moltiplicatoreTempo` lo cambia tutto | dopo la tappa 3, quando ha giocato |
| 3 | Bonus del gruppo | +20% in 2 fino a +115% in 8 | tappa 2 |
| 4 | Riuscita e costi del Fabbro | tabella docs/06, fallimento -1 (questo è deciso) | tappa 2 |
| 5 | Limite del danno PvP | duelli di circa 20 secondi a parità | tappa 4 |
| 6 | Perdita di esperienza alla morte | 2% dal livello 15, recuperabile al 75% | tappa 3 |
| 7 | Come guadagna il gioco | gratis, solo aspetti e comodità senza vantaggio | tappa 6 |
| 8 | Colori dei regni | Solenne oro e cremisi, Umbrar viola e azzurro | tappa 4, con le prime immagini di Umbrar |
| 9 | Modelli: se Blender da solo non arriva a 85 | tre strade in docs/19, una con un mese di servizio a pagamento | solo se succede, a fine tappa 1 |
| 10 | Server online | piccolo server a pagamento dalla tappa 2 | quando vuole giocare con amici da casa |
| 11 | iPhone e computer Mac | dopo Android e PC, richiede account a pagamento e un Mac nel cloud | tappa 6 |
| 12 | Voci | solo frasi brevi e versi; voci piene nella storia più avanti | tappa 3 |
| 13 | Differenza di forza nel PvP all'aperto | conta (15% in più = 6-7 vittorie su 10), arena pareggiata | tappa 4 |
| 14 | Genere dei personaggi | due corpi per ogni classe, Sciamana compresa | tappa 1, prima della seconda classe |
| 15 | Bonus dei due regni | Solenne riceve danni divisi per 1,10, Umbrar li infligge moltiplicati per 1,10, solo contro l'altro regno: si annullano | tappa 4 |
| 16 | Musica | scritta da noi con strumenti liberi fino al primo traguardo; poi due esempi da ascoltare, uno con un servizio a pagamento | fine tappa 3 |
| 17 | Voce narrante della storia | circa 12 minuti, attori o voci sintetiche con uso commerciale: si presentano i prezzi | tappa 6 |
| 18 | Equilibrio tra le Vie nei duelli (parte B) | un piccolo fattore di danno solo tra giocatori; numeri in `docs/STATO-B.md` | tappa 4 |
| 19 | Le Pietre contano nel limite del 20% di livello per uccisione? (parte B) | no: altrimenti le prime Pietre danno meno della metà | tappa 2 |
| 20 | Giocatori per canale (parte B) | **deciso il 24/12: nessun limite, obiettivo 1.000.** Limite tolto e misurato (docs/21.16) | - |
| 21 | Missione seguita e pulsante missioni nello schermo (parte B) | si aggiungono quando la simulazione avrà le missioni | mai, salvo suo messaggio |
| 22 | Disegni delle icone dal livello 60 al 95 (parte B) | si usano quelli del 52 finché quelle zone non si giocano; poi una serie nuova ogni tappa | con le zone oltre il 60 |
| 23 | Cacce con premio "pozioni e materiali" senza quantità (parte B) | proposta: 10 Pozioni Rosse e 5 Pozioni Azzurre del livello, più 3 materiali del luogo. Finché non è deciso la caccia dà esperienza e Aurei, senza oggetto | prima delle missioni della prima mappa |
| 24 | Caccia che promette il "Sigillo della Cripta" (parte B) | l'oggetto e la Cripta non esistono ancora: per ora solo esperienza e Aurei | con la Cripta |
| 25 | Sala d'allenamento della Via (parte B): dove sta, a che livello sono le abilità di prova, che cosa si può colpire | proposta: il cortile dei manichini del Maestro; abilità della Via a livello 10 per 3 minuti; colpiscono solo i manichini, niente esperienza né bottino; finisce uscendo dal cortile | quando la mappa ha il Maestro delle Vie |
| 26 | Scambio diretto: limiti nei primi 3 giorni di gioco effettivo (parte B) | manca quanto: proposta 100.000 Aurei al giorno e nessun raro o leggendario. Per ora nessun limite | prima di aprire a persone sconosciute |
| 27 | Tutte le proposte nate dal confronto del 24/12: onore e protezioni, modalità Libera, famigli, mostri, missioni, libri, bottino delle Pietre, commercio, limite per uccisione, livello 100, mestieri | **`docs/35-proposte-da-approvare.md`**, in ordine d'importanza | una alla volta, cominciando dalla 1 |
| 28 | Famigli a tempo nel negozio con esperienza o attacco: vanno contro R2 (forza che scade) e R16 (forza in vendita) | solo raccolta o aspetto (docs/35, 3 bis) | prima di costruire il negozio |
| 29 | **Quanti giocatori si vedono insieme quando un posto è affollatissimo** (parte B). Chi ti colpisce, chi colpisci, gruppo e bersaglio si vedono sempre; oltre il tetto spariscono i più lontani | proposta **120** (è un numero solo: `MASSIME_VISTE`). Con 1.000 a caccia nello stesso punto, ms a passo (media / 99%) e kB/s a testa: 60 = 21,2 / 37,4 e 4,7; **120 = 21,7 / 46,6 e 7,5**; 200 = 31,1 / 68,2 e 10,9; 300 = 31,4 / 53,8 e 15,1; 500 = 39,9 / 66,1 e 22,4. Da 200 in su il traguardo non è raggiunto | da approvare con Daniele |
| 30 | Nella folla (oltre 120 presenze attorno): dei colpi tra altre persone si raccontano solo i 20 più vicini, e chi è lontano si aggiorna 5 volte al secondo, 2 o 3 oltre le 300 (parte B) | proposta: sì. docs/21.4 diceva "a 5, mai a zero" | da approvare con Daniele |
| 31 | Mille persone che si picchiano tutte insieme spalla a spalla (parte B). Oltre 300 persone al tetto, di quelli con cui ci si batte i 40 più vicini si aggiornano 10 volte al secondo e gli altri 5 (`A_RITMO_PIENO`) | adesso il server regge: in media 35-39 ms sui 50 di ogni passo; solo quando usano le abilità tutti nello stesso istante, per mezzo secondo, un passo costa 90-130 ms e i pacchetti si diradano (misure in docs/21.16). Proposta: va bene così | da approvare con Daniele |
| 32 | Ospite dopo 30 giorni (parte B) | non si cancella: non entra più finché non collega un'e-mail. Proposta: cancellarlo dopo altri 60 giorni | prima di aprire al pubblico |
| 33 | "Non leggere più" una persona (parte B): che cosa ferma | fatto con la vita sociale (docs/CONTRATTI.md): messaggi, sussurri, inviti in gruppo, scambi, duelli e amicizie, anche da un altro canale | da confermare con Daniele |
| 34 | Magazzino del conto (docs/06.3): prezzo delle 3 pagine in più e "codice del magazzino" | non fatti: mancano prezzo e regola | tappa 3 |
| 35 | Personaggi (docs/01.1): cambio nome gratis entro 7 giorni, parole offensive, nomi riservati, cancellazione con giorni per ripensarci | i primi tre non fatti: serve la lista delle parole. La cancellazione è pronta ma spenta: servono i giorni (proposta: 7, docs/35 punto 19) | prima di aprire a persone sconosciute |
| 36 | Accesso con passkey, Google e Apple; e-mail vere | non fatti: servono un dominio, conti presso i servizi e una scelta di Daniele. In locale l'e-mail è finta | quando si pubblica la prova |
| 37 | **Mestieri: danno esperienza al personaggio?** (parte B) `docs/30.5` dice 30 su 100 rispetto alla caccia, ma non come | **spento**: per ora danno solo oggetti. Proposta: un pesce, una vena o un'erba riusciti danno il 30% dell'esperienza che si farebbe a caccia nello stesso tempo, mai sotto il livello del mestiere | con la prossima revisione dei livelli |
| 38 | Mestieri: due rive della Valle sono sul ruscello, ma i dati dei pesci dicono solo `lago` (parte B) | finché la parte A non fa il lago, le rive del ruscello si dichiarano `lago`: stessi sei pesci. Il lago vero prenderà il loro posto | quando c'è il lago |
| 39 | **Commercio dal livello 1: che cosa può andare storto con i conti usa e getta** (parte B, 25/12). 1) **Venditori d'oro**: un conto appena nato riceve e passa Aurei e oggetti senza limite, quindi chi viene bloccato ne apre un altro in un minuto. 2) **Tanti conti di una persona sola**: ognuno prende Aurei e oggetti dell'inizio e li passa al personaggio vero. 3) **Truffe**: chi inganna sparisce e ricomincia con un nome nuovo. 4) **Spiazzi del Borgo pieni**: conti vuoti tengono un banco aperto 24 ore da scollegati e tolgono il posto agli altri (ci stanno circa 55 banchi per canale). 5) **Cartelli usati come pubblicità**. | oggi ci sono: registro di ogni passaggio, tassa del 5% sulle vendite, un banco per personaggio, cartello filtrato come la chat, chi è in silenzio non apre. **Proposte, non costruite**: tetto di Aurei al giorno per i conti nuovi (100.000 per 3 giorni, docs/35 punto 8); commercio aperto da subito ma "a metà" finché l'e-mail non è confermata; banco di un conto nuovo che chiude quando esce. Raccomandata la prima: non si vede giocando davvero | prima di aprire a persone che non conosciamo |
| 40 | I 33 mostri nuovi (parte B): dettagli scelti senza chiedere: comportamenti, nomi dei gemelli Umbrar, i tre cinghialetti della Scrofa, quanti branchi e quanti mostri per branco, l'aspetto di ognuno | proposta già nei dati e in `docs/PROMPT-PARTE-A.md` (3 B). "Volpe d'Argento" è anche il nome Umbrar della Volpe Rossa: **proposta, da non applicare finché Daniele non dice sì: il gemello Umbrar della Volpe Rossa si chiamerebbe "Volpe Pallida"** (oggi nei dati resta "Volpe d'Argento"; il regno di Umbrar per ora è spento). Undici specie già presenti dal 15 in su (predoni, lupi ombra e spettrale, sentinella, iena, Spaccaossa e altri) hanno una descrizione ma non ancora una mossa loro | da confermare con Daniele |

## Idee messe da parte
Case complete, chat vocale, traduzione automatica, Server Eco annuale, quinta classe, battaglie navali a Porto Franco. Si riprendono solo dopo il lancio.

## Come si aggiunge una decisione
`numero, domanda in una riga, opzioni con conseguenze, raccomandazione, data`. Quando Daniele risponde si sposta la risposta in docs/00 come regola [D] con la data.
