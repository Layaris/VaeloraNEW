# 36. Fluidità e peso dell'ingresso

Quanto lavora il processore a ogni fotogramma, quanto si scarica prima di giocare, e che cosa si è fatto per abbassare tutti e due senza cambiare l'aspetto. Misure del 25/12/2026.

## Come si misura
| Comando | Che cosa dice |
|---|---|
| `node tools/fluidita.mjs` | tempo di processore per fotogramma in Borgo, caccia e duello; programmi della scheda video preparati e quelli nati in gioco |
| `node tools/fluidita.mjs --contro=<altra copia>` | prima e dopo a giri alterni |
| `node tools/fluidita.mjs --memoria=120 --scene=caccia` | memoria creata e crescita in due minuti |
| `npm run folla` | 125 giocatori attorno, in piazza e a caccia: triangoli e disegni per qualità, con i limiti. Esce con errore se si sfora |
| `npm run peso` | megabyte per entrare con una partita normale, per qualità. **Tetto 12 MB**, dentro `npm run controlli` |

Sono tempi del solo processore, su un computer condiviso e carico: la scheda video qui non c'è. Il singolo tempo può sbagliare del 15%; i conteggi (programmi, megabyte) sono esatti. "Telefono" vuol dire processore rallentato 4 volte.

## Prima e dopo: fotogramma
Millisecondi: mediana / 95 su 100 / peggiore. A 60 fotogrammi al secondo ce ne sono 16,7. Nelle prime sei righe il contenuto del gioco è lo stesso: cambia solo questo lavoro.

| Scena | Prima | Dopo | Programmi nati in gioco |
|---|---|---|---|
| Borgo, media | 3,4 / 4,3 / 19 | 2,4 / 3,1 / 12 | 9 → 0 |
| Caccia, media | 2,7 / 3,9 / 42 | 2,5 / 3,8 / 14 | 21 → 0 |
| Duello, media | 2,5 / 4,1 / 41 | 2,3 / 4,3 / 15 | 20 → 0 |
| Borgo, bassa, telefono | 18,7 / 28,9 / 91 | 14,1 / 25,7 / 69 | 6 → 0 |
| Caccia, bassa, telefono | 17,9 / 30,8 / 250 | 13,8 / 27,9 / 81 | 16 → 0 |
| Duello, bassa, telefono | 18,1 / 31,6 / 239 | 15,3 / 29,6 / 71 | 15 → 0 |
| Gioco di oggi, media (Borgo, caccia, duello) | | 4,4 / 5,3 / 9, 4,7 / 6,3 / 15, 4,5 / 7,3 / 17 | 0, 0, 0 |

L'ultima riga è stata presa a macchina più carica e con più contenuto (gente, zone, spadone): non si confronta con le altre.

Memoria a caccia, media, due minuti: da 41,2 a 44,1 MB (prima da 40,2 a 42,6): cresce uguale, non è migliorata. In alta il confronto è stato troppo disturbato per dare un numero.

## Prima e dopo: ingresso
| | Prima | Dopo |
|---|---|---|
| Media, totale | 28,4 MB | **9,5 MB** (bassa 9,5, alta 9,6) |
| Personaggi | 14,2 | 4,3 |
| Mostri | 4,6 | 0 (il più vicino arriva dopo) |
| Mondo | 8,3 | 4,1 (lavoro della mappa) |
| Codice | 1,2 | 1,2 |

## Che cosa rallentava, e la cura
1. **Programmi della scheda video nati in battaglia** (gli scatti peggiori). Ora si prepara tutto dietro la schermata di caricamento, per il bersaglio giusto: `motore.prepara()` e `gioco/provini.ts`.
2. **Posizioni e scheletri ricalcolati anche da fermi.** Un corpo si ricalcola solo se si muove, lo scheletro parte una volta per posa: `grafica/pigro.ts`.
3. **Troppi materiali diversi per cose uguali.** Ombre e copie usano materiali propri: `grafica/ombra.ts`.
4. **Bestie e teli misurati vertice per vertice quando compaiono.** Una misura sola per specie, e solo dove serve.

## Come funziona l'ingresso leggero
- Si entra con il corpo medio. Quello da vicino, la sciabola e le immagini intere arrivano mentre si gioca e prendono il posto **sullo stesso corpo, nella stessa posa**: mai un vuoto (`personaggi/arrivo.ts`). In bassa il corpo da vicino non si scarica.
- `dopo(lavoro)` in `grafica/dopo.ts` è la fila di quello che può aspettare: una cosa per volta, si apre 0,7 secondi dopo l'ingresso. `dopo(lavoro, true)` passa davanti. La gente che arriva dopo si compone a puntini in 0,8 secondi.
- `modelli/leggeri/` nasce da solo (`tools/leggeri.mjs`) dai modelli veri, togliendo i livelli più grandi delle immagini: non si tocca a mano e non si salva. Nella versione finale ogni `.glb` ha accanto un `.glz` compresso, che il gioco apre da solo.
- Gli scatti di prova (`manuale=1`) aspettano che sia arrivato tutto.

## La folla
Una mappa regge 1.000 giocatori: il server manda a ognuno i 120 più vicini, più gruppo, bersaglio, chi colpisce e chi è colpito (docs/21). Quindi si disegnano bene circa 125 giocatori, non 1.000. Prove del 25/12/2026, 125 giocatori finti, armature e armi miste da +0 a +9.

### Prima e dopo
Triangoli e disegni, ombre comprese. Nella caccia ci sono anche la Pietra e circa trenta bestie. "Prima" è lo stesso gioco con un corpo vero per ognuno.

| Scena e qualità | Prima | Dopo | Traguardo |
|---|---|---|---|
| Piazza, bassa | 3,7 milioni / 755 | **193 mila / 79** | 200 mila |
| Piazza, media | 4,3 milioni / 816 | **495 mila / 124** | 500 mila, 120-140 disegni |
| Piazza, alta | 5,4 milioni / 891 | **1,49 milioni / 173** | 1,5 milioni |
| Caccia, bassa | 4,4 milioni / 1.102 | **182 mila / 98** | 200 mila |
| Caccia, media | 5,0 milioni / 1.135 | **496 mila / 150** | 500 mila, 120-140 disegni: **i disegni restano poco sopra** |
| Caccia, alta | 5,8 milioni / 1.169 | **1,44 milioni / 205** | 1,5 milioni |

I 125 giocatori costano una dozzina di disegni in tutto. Nella caccia media gli altri 135 o poco più sono il mondo, la Pietra (13) e le bestie.

Millisecondi di processore a fotogramma, qualità media dove non è scritto altro: mediana / 95 su 100.

| | Prima | Dopo | Senza folla |
|---|---|---|---|
| Piazza | 39,4 / 51,6 | **8,3 / 9,9** | 5,0 / 7,0 |
| Piazza, bassa, telefono | | **36,0 / 57,1** | 24,0 / 43,0 |
| Caccia | 44,8 / 58,7 | **11,6 / 16,2** | |
| Trenta che arrivano e trenta che se ne vanno ogni 4 secondi | | **6,8 / 9,1**, mai sopra 18 dopo il primo decimo di secondo | |

Di quello che resta in più, da 1 a 2 millisecondi (sei sul telefono) sono i nomi sopra le teste (parte B, consiglio in `docs/CONTRATTI.md`).

Memoria con trenta che arrivano e trenta che se ne vanno ogni 4 secondi: da 39,3 a 40,4 MB in 90 secondi, 660 persone nuove; texture ferme, 16 geometrie in più che poi non aumentano. Le misure di prima (circa 4 MB al minuto) contavano il registro dei suoni dei video, che nel gioco vero non c'è.

### Come funziona
1. **Corpi veri solo a chi conta.** Bersaglio, chi ci colpisce, gruppo e poi i più vicini: 2 in media, 3 in alta, 8 in ultra, in bassa solo il bersaglio. Fino a pochi giocatori attorno (2, 4, 6, 10) sono tutti veri. Chi è in sella, seduto o al lavoro tiene il corpo vero, entro un tetto; oltre il tetto è una figura in piedi, e la sella non appare e non sparisce mai davanti agli occhi. Sceglie `Comparse` in `gioco/altri.ts`, quattro volte al secondo, un cambio per fotogramma.
2. **Tutti gli altri sono figure leggere** (`personaggi/folla.ts`): quattro livelli, da 1.700 a 80 triangoli, disegnate tutte insieme. Nascono dai modelli veri con `tools/figure.mjs`, da sole, alla prima costruzione (3,3 MB, arrivano a gioco cominciato solo se c'è gente).
3. **Le mosse sono quelle vere**, cotte una volta in un'immagine, un pezzetto per volta: fermo, passo, corsa, attacchi, abilità, colpito, caduta, saluto. Sciabola, spadone, pugnali, spada del Ninja e arco (senza corda e senza freccia).
4. **I colori sono quelli veri**: serie dell'armatura, regno e grado usano lo stesso codice di `vesti.ts` e `regno.ts`. Da +7 il filo si accende e la lama ha un alone, un disegno solo per tutti; a +9 smalto nero e rosso, viola per Umbrar.
5. **Il cambio non si vede**: chi prende il posto riparte dalla stessa mossa e dallo stesso istante, a puntini in 0,22 secondi.
6. **Ombre**: vere per i più vicini (16 in media, 40 in alta), fatte dalla figura leggera; agli altri una macchia scura.
7. **Effetti altrui**: un tetto alle abilità accese insieme (2, 4, 7, 12) e ai segni di lama, con precedenza a bersaglio, chi ci colpisce e gruppo.
8. **Si stringe da sola**: se la scena attorno è già pesante le figure lontane si semplificano, finché tutto il quadro sta nel tetto. I corpi veri restano solo a bersaglio, gruppo e chi ci colpisce, così le figure a pochi passi tengono la forma buona.

I numeri stanno tutti nella tabella `FOLLA`. **Classe nuova**: una riga in `CORPI` (e in `ARMI` se l'arma ha una forma nuova) di `tools/figure.mjs`; se manca, si vede il Guerriero. Guerriero, Guerriera, Ninja e Ninja donna ci sono già, ognuno anche con la sua armatura pesante: la tinta di serie prende solo l'armatura, mai sciarpa e pelle, e sul Ninja gli orli restano d'argento.

### Che cosa resta
- Da molto vicino (meno di 3 metri) una figura si riconosce: spigoli e volto semplice. Capita quando i corpi veri concessi sono finiti o la scena è già pesante. In bassa si nota di più, da pochi passi: il mondo da solo prende circa 170 mila dei 200 mila triangoli. Ogni alleggerimento del Borgo va dritto alle figure vicine (colonna `minimo` e `scena` in `FOLLA`).
- La prima armatura pesante che compare crea i suoi programmi della scheda video in gioco: uno scatto solo, qui di 30 millisecondi.
- Il Borgo vuoto in media è cresciuto fino a circa 500 mila triangoli: la folla si stringe, ma non può scendere sotto il suo minimo.

## Che cosa resta
- **Minimappa**: qualche secondo dopo l'ingresso si disegna in un colpo solo, qui fino a mezzo secondo di blocco (senza scheda video). Va divisa in pezzi (parte B: come farlo è in `docs/CONTRATTI.md`).
- **Interfaccia**: 0,4-0,6 ms a fotogramma; `fumetti.ts`, `hud.ts` e `scritte.ts` rileggono le misure della pagina.
- **`packages/mappe`**: le funzioni dell'altezza creano molti numeri in memoria a ogni fotogramma.
- **Mostri**: i livelli lontani ripetono le immagini di quello vicino, circa 1,2 MB a specie. Vale la stessa cura del guerriero.

## Che cosa si saprà solo su un telefono vero
I fotogrammi al secondo (anche con 125 giocatori attorno), il calore dopo dieci minuti, il costo della scheda video (ombre, erba, effetti sovrapposti), quanto durano l'avvio e la preparazione dei programmi, se l'arrivo del corpo da vicino si sente, e la memoria massima prima che il telefono chiuda la pagina.
