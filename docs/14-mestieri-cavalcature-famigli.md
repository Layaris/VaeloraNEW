# 14. Mestieri, cavalcature, famigli e collezioni

Attività calme e piene di carattere, per le sere in cui non si ha voglia di combattere. Dati in `dati/cavalcature-famigli.json`. Regola comune: **abilità di mano al posto della fortuna**, nessuna percentuale nascosta, niente animali che muoiono o cose che scadono. Unica eccezione, voluta da Daniele: la fusione dei famigli può fallire (14.2).

## 14.1 Cavalcatura
- **Livello 10**: prova di equitazione nella storia, cavallo in prestito per un giorno intero di gioco.
- **Livello 25**: la tua cavalcatura. Solenne: Destriero del Sole (cavallo). Umbrar: Cervo delle Brume. Nome, colore, bardatura.

| Stadio | Livello del personaggio | Prova | Costo in Aurei | Velocità |
|---|---|---|---|---|
| Puledro (1-10) | 25 | 20 Arcieri Disertori in 30 minuti | 100.000 | 9,5 m/s |
| Da viaggio (11-20) | 35 | giro delle tre torri in 12 minuti | 500.000 | 10,5 m/s |
| Da guerra (21-30) | 50 | 100 mostri delle Piane di Cenere in sella in 30 minuti | 2.000.000 | 11,5 m/s |

- **Cresce** con il Ferro Lunare (Miniere Cieche) e una prova al giorno di 3-6 minuti: percorso a ostacoli, bersagli, inseguimento, slalom tra le lanterne.
- **Si cura** dandole da mangiare due volte al giorno; se ha fame va più piano. Non muore mai.
- **Combattimento in sella** contro i mostri: +15% attacco e +20% difesa, attacco base proprio, tre abilità dal 50: *Fendente in Corsa*, *Zoccoli di Tuono*, *Carica del Vessillo*. In PvP si viene disarcionati dopo 3 colpi pesanti.
- **Si richiama** con un fischio (un tasto) e si congeda allo stesso modo. Lo **Stalliere** cura, nutre, cambia nome e bardatura.
- Si sale e si scende in 0,6 secondi, anche in corsa. Animazione vera: niente personaggio che "appare" seduto.
- **Aspetti**: tigre di carta, cervo di ghiaccio, leone di lanterne, drago del raid. Solo estetica.

## 14.2 Famigli (i pet)
Struttura nostra, decisa da Daniele il 24/12/2026; sostituisce quella di prima (dal 45, una sola utilità piccola, specie solo estetica). Specie, percentuali, tetti e livelli **approvati il 25/12/2026** (`docs/35`, 3) e nel gioco: `dati/famigli.json`, regole in `packages/sim/src/famigli`, conti in `packages/shared/src/famigli.ts`.

- **Uno alla volta.** Gli altri restano nella finestra Famigli (tasto P). Si cambia solo fuori dal combattimento.
- **Utilità diverse**, una per specie: più **esperienza**, **raccolta** degli oggetti caduti, **attacco** contro i mostri, e altre (difesa, Aurei, vene e Pietre segnalate).
- **Il primo, semplice, presto**: il Riccio Cercatutto, al 15, dalla missione del Saggio. Legato a te: non si vende e non si fonde. Quelli rari ai livelli alti.
- **Gradi diversi di rarità e di fatica**: dal comune che si ha giocando, al rarissimo dei capi e dei dungeon. Averne uno raro deve essere difficile, e chi lo ha si deve riconoscere da lontano.
- **Fusione**: due famigli diventano uno solo con le utilità di tutti e due. **Se fallisce si perdono i famigli messi dentro** (regola di Daniele: è l'eccezione alla regola "niente si perde" di questo capitolo). Prima di confermare si leggono riuscita, costo e che cosa si perde; il famiglio attivo e quelli bloccati non si possono mettere dentro per sbaglio. Si tiene premuto 2 secondi; il server fa tutto in un colpo solo.
- **Crescono** con una parte dell'esperienza dei mostri che uccidi, in aggiunta alla tua, in tre stadi: Cucciolo (rende metà), Giovane dopo 10 ore di caccia (tre quarti), Adulto dopo 30 (tutto).
- **Contro i giocatori non contano**: il famiglio non li attacca, i suoi vantaggi si spengono per 10 secondi dopo ogni scontro con un giocatore, in duello sparisce.
- **Si nutrono** (**costruito e spento**, docs/29, 180; pesci, erbe e piatti): se hanno fame smettono di aiutare, ma non muoiono e non scadono. Si chiamano, si congedano e si rinominano.
- **Uova**: dalle Pietre, dai mostri con un nome, dai covi, dai capi e dalla pesca; dal Nido, dai dungeon e dalla Compagnia quando ci saranno. Dentro si vede chi c'è, e finché l'uovo è chiuso si vende. Dopo il triplo dei tentativi medi arriva di sicuro. Oggi l'uovo si apre subito; il nido dall'Allevatrice, dove cova qualche ora, è **costruito e spento** (docs/29, 182).
- Hanno carattere (**costruito e spento**, docs/29, 181): un'indole e due abitudini a testa (insegue farfalle, ha paura dei tuoni), dorme vicino al fuoco, reagisce a quello che fai.
- **Dopo, nel negozio**: famigli a tempo (Daniele, 24/12/2026: "poi faremo"). Non si costruisce adesso. Prima va sciolto il nodo con la regola "nessuna forza in vendita" (docs/00): le strade sono in `docs/35`.

## 14.3 Pesca (dal livello 10)
Lanci, aspetti l'affondo, poi un minigioco: un pesce si muove in un cerchio d'acqua e tu tieni la lenza nella zona giusta per 6-10 secondi. Conta la mano, non il livello della canna.
- 45 pesci in 8 ambienti, con ora e tempo preferiti, dimensione vera e record.
- Servono per i piatti, per l'acquario della sala, per le gare del giovedì e per la **Difesa del Faro**.
- **Il Pescatore** vende canna ed esche, e migliora la canna quando hai pescato abbastanza: una canna migliore arriva a pesci più rari, ma il gesto resta tuo. **Esche** diverse chiamano pesci diversi, ed è scritto quali.
- Il pesce si **cuoce al falò**: mangiato dà cure e piccoli effetti a tempo. Alcune **conchiglie** si aprono e possono avere una perla dentro.
- Dalla pesca vengono anche cose cercate da tutti: Mantello del Viandante Senza Nome, Anello del Giuramento, Sale dell'Espiazione (docs/11).
- Ogni tanto sale qualcosa di strano: bottiglie con messaggi di altri giocatori, mappe, un pezzo d'armatura.

## 14.4 Miniera (dal livello 20)
Vene visibili sulla mappa: rame, argento, ferro nero, oro, cristallo, rubino, ambra, granato, frammenti d'eclisse. Colpisci sul bagliore: 5 colpi precisi danno il doppio. Vena condivisa: chi è vicino raccoglie il proprio. Il minerale serve per gioielli, caselle, Ferro Lunare e arredi.
- **Il Minatore** vende il piccone e lo migliora quando hai scavato abbastanza: un piccone migliore apre vene più rare.
- **Raffinare**: il minerale grezzo si porta dal Gioielliere, che lo trasforma in quello lavorato. Riesce sempre, costa Aurei.
- Le vene si consumano e ricompaiono altrove nella stessa zona.

## 14.5 Erbe e cucina (dal livello 15)
Le erbe crescono in posti diversi secondo l'ora e il luogo. Raccogli con un gesto, impari 60 ricette provando combinazioni. Un piatto attivo alla volta, 30 minuti, effetti utili (+10% esperienza, vita, corsa) e **da dividere col gruppo**: la tavolata dà il piatto a tutti i presenti.

## 14.6 Gioielliere e sarto
Con minerali e tessuti si fanno bracciali, collane, orecchini, cinture e tinture. L'artigiano firma il pezzo con il nome. Tre livelli di maestria per ricetta: aumenta il minimo delle Incisioni, non il massimo.

## 14.7 Collezioni e titoli
- **Imprese** (400): esplorazione, guerra, mestieri, dungeon, stranezze. Danno punti, cornici, pose.
- **Titoli** (150): si mostrano sotto il nome, **nessuna statistica**. Alcuni si scelgono in due parole ("Pescatore" + "Senza Paura").
- **Bestiario**, **Libro delle Pietre**, **Guardaroba** (ogni aspetto trovato resta per sempre, anche se vendi l'oggetto), **Album delle carte** trovate nel mondo con illustrazioni nostre.
- **Gioco di carte alla locanda**: 25 carte, partite da 3 minuti tra giocatori, senza soldi veri. Si vincono punti per aspetti.

## 14.8 Casa
Dal 40 una stanza alla locanda, poi una casetta: arredi da missioni e mestieri, trofei, nido, giardino, visite. Non dà forza. È un sistema da fine percorso: si costruisce solo quando tutto il resto è bello.

## 14.9 Quando è fatto
- Una persona che non ama combattere può divertirsi un'ora di fila solo con mestieri ed esplorazione.
- I minigiochi si giocano bene con un pollice, con il mouse e con il gamepad.
