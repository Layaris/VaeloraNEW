# 24. Le tappe

Ordine deciso per avere presto qualcosa da toccare, rischiare poco e non perdere mai la qualità. Ogni tappa finisce con: prove automatiche verdi, voto del revisore, anteprime per Daniele, una versione giocabile, tre cose da provare. **Una tappa non inizia se la precedente non è approvata**, tranne il lavoro invisibile che si può portare avanti in parallelo.

Le sessioni sono una stima di lavoro con Claude, non una promessa: dopo la tappa 1 si aggiornano con i tempi veri.

## Tappa 0. Verifica tecnica (1-2 sessioni)
**Scopo**: sapere, con misure, se le scelte di docs/19-22 reggono. Nessuna grafica definitiva.
1. Ambiente: rete, Node, Blender (`bpy`), browser di prova. Se un sito serve ed è bloccato, chiedere a Daniele di aprirlo (LEGGIMI, punto 3) in **un solo messaggio** con la lista completa.
2. Stessa scena di carico con WebGPU, con WebGPU in ripiego WebGL2 e con WebGLRenderer: 100 personaggi animati, 3.000 oggetti istanziati, ombre, erba. Tabella con tempi. Scelta scritta in docs/20.
3. Un modello fatto in Blender che attraversa tutta la catena: Blender, GLB compresso, gioco, screenshot.
4. Simulazione condivisa: stesso codice in Node e in un Worker, due client finti che si vedono.
5. Prova sul telefono di Daniele: pagina privata da aprire con un tocco, con contatore di fotogrammi e la risposta "scorre bene / scatta".

**Fatto quando**: c'è un rapporto di una pagina con numeri, scelta del renderer e rischi rimasti.

## Tappa 1. La prova del capolavoro (la più importante)
**Scopo**: un solo pezzo di gioco, piccolo ma bello come dovrà essere tutto. 60 x 60 metri di Borgo di Lumeria e **un** guerriero.
1. Blocchi semplici della piazza, camera, corsa, attacco, schivata: deve già essere piacevole.
2. Guerriero base completo: modello, materiali, capelli, stoffe che si muovono, 12 animazioni.
3. Piazza: forgia, portale, un grande albero, due edifici, bancarella, terreno, pinnacoli, cielo, luce.
4. Tre volpi e un lupo che attaccano. Tre abilità della Via della Lama con effetti finiti.
5. Interfaccia come nell'immagine.

**Fatto quando**: voto 85 o più su entrambe le inquadrature delle bozze, 60 fotogrammi al secondo su telefono medio in qualità media, sì di Daniele. Se dopo tre giri il personaggio non arriva a 85, ci si ferma e si presentano a Daniele le alternative (docs/19).

## Tappa 2. Giocatori, gruppo, esperienza condivisa
**Scopo**: il cuore sociale, subito (richiesta di Daniele: "parti con i giocatori, l'esperienza condivisa").
1. Server che decide, due persone vere nello stesso mondo da dispositivi diversi.
2. Mostri, bottino, borsa, equipaggiamento visibile, livelli da 1 a 15 con la curva di docs/02.
3. Gruppo da 8, riquadri, segnali, divisione, Affiatamento, ruoli, bottino a turno e a dado.
4. Chat, nomi, amici.
5. Prime Pietre Mistiche (livelli 5, 10, 15).
6. Mercante Generale e Fabbro con +0...+9.
7. Farming che diverte da subito (docs/30): branchi da radunare, catena di caccia, bottino con luci e suoni per rarità, riassunto della serata.

**Fatto quando**: 8 personaggi di prova rompono una pietra insieme e i conti tornano; Daniele e un amico giocano mezz'ora.
**Costo da chiedere**: un piccolo server online serve solo per giocare con amici da casa. Fino al suo sì si prova nel cloud e in modalità da soli con compagni guidati dal gioco.

## Tappa 3. Le quattro classi e l'inizio completo (1-26)
Otto Vie, 40 abilità, gradi e libri, Valle completa con Cedrombra, Tumuli e Gola, cacce, storia atti 1 e 2, Cripta, Incisioni, minimappa con cammino automatico, creazione personaggio, tutorial, suoni e musica, versione installabile Android e PC. Farming completo: Covi di gruppo, mostri Dorati, Antichi, Portatori e Smarriti, zone in fermento.
**Fatto quando**: 20 ore di gioco piacevoli e tre persone nuove finiscono la prima ora senza aiuto.

## Tappa 4. Umbrar e la guerra
Radura di Selvargenta, le due capitali, Terre di Confine, duelli, arene, Tre Torri con i Razziatori come terza forza, Fama, rivali, serie, taglie, mosse finali e podio, incursioni, equilibrio tra regni, spettatori. Prima di aprire le arene: `node strumenti/duelli.mjs` e cento duelli veri per Via.
**Fatto quando**: 80 contro 80 con programmi di prova e una serata vera con almeno 10 persone.

## Tappa 5. Compagnie, commercio, mestieri
Porto Franco, bancarelle, ricerca, aste, posta, Compagnie con sala e guerre, cavalcatura, pesca, miniera, cucina, eventi, calendario, Miniere e Rocca.
**Fatto quando**: un mercato simulato di 30 giorni resta stabile.

## Tappa 6. Prova pubblica
Server vero, 300 persone nella prima prova (obiettivo 1.000 per canale), moderazione, segnalazioni, accessibilità, lingue italiana e inglese, iPhone, negozi in prova chiusa. Quattro settimane di sole correzioni.
**Fatto quando**: meno dello 0,5% di sessioni con blocchi, ritorno dopo 7 giorni oltre il 20%.

## Tappa 7. Il mondo grande (45-99)
Una mappa per volta, ognuna con mostri, pietre, dungeon, serie e atto di storia: Cenere, Brina, Brace, Sussurri, Cremisi, Impero. Famigli, maschere, Arti Supreme, Spira, Catacombe, Forgia, Trono.

## Tappa 8. Lancio e stagioni
Stagioni, fortezze, Livelli Leggenda, negozio di soli aspetti, altre lingue se Daniele le vuole, case. Poi una stagione ogni 12 settimane.

**Negozio a pagamento (item shop), da fare qui, verso la fine.** Deciso da Daniele il 30/12/2026:
- **Cambio del nome**: un oggetto del negozio a pagamento («il cambio nome lo faremo con un item ottenibile nell itemshop che faremo piua vanti a pagamento»). Non c'è il cambio gratis nei primi 7 giorni.
- Già pronto: il server cambia il nome dappertutto (amici, Compagnia, mercato, posta), tiene il nome vecchio fermo 30 giorni e regge le cadute a metà (`cambioNome` in `dati/regole.json`, spento; `apps/server/src/conto.ts`, `rinomina.test.ts`; docs/29, 183).
- Manca: l'oggetto "Pergamena del Nome" (nome provvisorio) che apre la richiesta e si consuma solo se il cambio riesce, la pagina del negozio, il pagamento, il prezzo. Il prezzo e il servizio di pagamento li sceglie Daniele.
- Restano le regole di docs/13: niente forza, niente casse a sorpresa, prezzo in euro. Nessuna riga di codice di pagamento prima del suo sì.

## Che cosa non si fa prima del tempo
Niente negozio, altre lingue oltre a italiano e inglese, case, iPhone, seconda mappa, terza classe finché la tappa 1 non è approvata. Niente server a pagamento prima della tappa 2. La tentazione di "aggiungere ancora una funzione" si annota in docs/29.

## Lista del mattino (inizio di ogni sessione)
1. Leggi `docs/STATO.md` (dove eravamo, prossimo passo) e `docs/26-lezioni.md`.
2. Fai **un** passo intero, non tre a metà.
3. Prova, misura, scatta, revisore.
4. Aggiorna `docs/STATO.md`, salva con un messaggio chiaro, di' a Daniele che cosa vede di nuovo.
