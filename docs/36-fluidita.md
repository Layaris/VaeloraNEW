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
- Chi entra con un'arma diversa da quella di nascita (il Guerriero con lo spadone, il Ninja con l'arco) scarica solo quella: ferro e mosse di nascita arrivano dalla fila, o subito se li si impugna (`nascita` in `personaggi/index.ts`, 27/12/2026).
- `dopo(lavoro)` in `grafica/dopo.ts` è la fila di quello che può aspettare: una cosa per volta, si apre 0,7 secondi dopo l'ingresso. `dopo(lavoro, true)` passa davanti. La gente che arriva dopo si compone a puntini in 0,8 secondi.
- `modelli/leggeri/` nasce da solo (`tools/leggeri.mjs`) dai modelli veri, togliendo i livelli più grandi delle immagini: non si tocca a mano e non si salva. Nella versione finale ogni `.glb` ha accanto un `.glz` compresso, che il gioco apre da solo.
- Gli scatti di prova (`manuale=1`) aspettano che sia arrivato tutto.

## La folla
Una mappa regge 1.000 giocatori: il server manda a ognuno i 120 più vicini, più gruppo, bersaglio, chi colpisce e chi è colpito (docs/21). Quindi si disegnano bene circa 125 giocatori, non 1.000. Prove del 25/12/2026, 125 giocatori finti, armature e armi miste da +0 a +9.

### Prima e dopo
Triangoli e disegni, ombre comprese. Nella caccia ci sono anche la Pietra e circa trenta bestie. "Prima" è lo stesso gioco con un corpo vero per ognuno.

| Scena e qualità | Prima | Dopo | Traguardo |
|---|---|---|---|
| Piazza, bassa | 3,7 milioni / 755 | **221 mila / 100**, 4 corpi veri | 200 mila, 230 mila nel caso estremo |
| Piazza, media | 4,3 milioni / 816 | **540 mila / 165**, 8 corpi veri | 500 mila, 550 mila nel caso estremo |
| Piazza, alta | 5,4 milioni / 891 | **1,49 milioni / 194**, 2 corpi veri | 1,5 milioni |
| Caccia, bassa | 4,4 milioni / 1.102 | **208 mila / 129**, 4 corpi veri | 200 mila, 230 mila nel caso estremo |
| Caccia, media | 5,0 milioni / 1.135 | **501 mila / 179**, 8 corpi veri | 500 mila, 550 mila nel caso estremo |
| Caccia, alta | 5,8 milioni / 1.169 | **1,41 milioni / 229**, 10 corpi veri | 1,5 milioni |

Le figure costano una dozzina di disegni in tutto; ogni corpo vero da tre a sei.

Millisecondi di processore a fotogramma, qualità media dove non è scritto altro: mediana / 95 su 100.

| | Prima | Dopo | Senza folla |
|---|---|---|---|
| Piazza | 39,4 / 51,6 | **8,3 / 9,9** | 5,0 / 7,0 |
| Piazza, bassa, telefono | | **36,0 / 57,1** | 24,0 / 43,0 |
| Caccia | 44,8 / 58,7 | **11,6 / 16,2** | |
| Trenta che arrivano e trenta che se ne vanno ogni 4 secondi, con gli otto corpi veri vicini | | **8,6 / 10,2**, mai sopra 15 dopo il primo fotogramma (bassa 4,3 / 5,9) | |

Di quello che resta in più, da 1 a 2 millisecondi (sei sul telefono) sono i nomi sopra le teste (parte B, consiglio in `docs/CONTRATTI.md`).

Memoria con trenta che arrivano e trenta che se ne vanno ogni 4 secondi: da 39,3 a 40,4 MB in 90 secondi, 660 persone nuove; texture ferme, 16 geometrie in più che poi non aumentano. Le misure di prima (circa 4 MB al minuto) contavano il registro dei suoni dei video, che nel gioco vero non c'è.

### Come funziona
1. **Corpi veri a chi conta e a chi è vicino.** Prima bersaglio, chi ci colpisce e gruppo; poi i più vicini **davanti alla camera, entro 14 metri**: fino a 4 in bassa, 8 in media, 10 in alta, 14 in ultra. Fino a pochi giocatori attorno (2, 4, 6, 10) sono tutti veri. Chi è in sella, seduto o al lavoro tiene il corpo vero, entro un tetto. Sceglie `Comparse` in `gioco/altri.ts`, quattro volte al secondo, un cambio ogni 0,09 secondi, con un margine perché nessuno vada e venga. Il numero scende da solo quando il quadro è già pesante (`tetto` in `FOLLA`).
   - Sono la copia lontana del corpo (`_l2`) con **meno triangoli e gli stessi punti**: gli elenchi ridotti stanno in `snelli.bin` (0,5 MB, nasce con le figure), anche per chi porta un altro taglio di capelli. Un vicino costa circa 6.500 triangoli, arma compresa. In mezzo alla folla anche il proprio corpo usa una copia più leggera: quella di mezzo in media (in alta solo se il quadro è pieno), quella di mezzo snellita in bassa.
   - Il corpo compare **solo già vestito, con la sua arma e con i programmi della scheda video pronti**: prima resta la figura. Così la prima armatura pesante non fa più lo scatto, senza allungare l'ingresso.
2. **Tutti gli altri sono figure leggere** (`personaggi/folla.ts`): quattro livelli, da 2.600 a 80 triangoli, disegnate tutte insieme. Nascono dai modelli veri con `tools/figure.mjs`, da sole, alla prima costruzione (2,9 MB, arrivano a gioco cominciato solo se c'è gente). Hanno volto, capelli e carnagione scelti; il taglio resta quello di base.
   - **Regola della distanza**: una figura si usa solo dove non si distingue dal corpo vero. Tavola `folla-07`: la figura vicina (1.060 triangoli) regge da 8-10 metri e in media arriva fino a circa 12; tenerla fino a 20-25 metri costerebbe altri 20 mila triangoli, oltre il limite. Più in là c'è quella di mezzo (al massimo 260), che ha i suoi colori: le lamiere spianate riflettono meno cielo, l'argento è più scuro e la stoffa tiene la tinta di serie; calzoni, falde e bracciali scuri del Ninja sono corretti sul corpo vero, e polpacci e stivali hanno la loro forma.
   - **Chi è addosso alla camera sfuma** a puntini, lama compresa, da 2,4 a 1,3 metri; mai il bersaglio o chi ci colpisce.
3. **Le mosse sono quelle vere**, cotte una volta in un'immagine, un pezzetto per volta: fermo, passo, corsa, attacchi, abilità, colpito, caduta, saluto. Sciabola, spadone, pugnali, spada del Ninja e arco (senza corda e senza freccia).
4. **I colori sono quelli veri**: serie dell'armatura, regno e grado usano lo stesso codice di `vesti.ts` e `regno.ts`. Da +7 il filo si accende, senza alone attorno alla lama (resta, leggero, solo a +9); a +9 smalto nero e rosso, viola per Umbrar.
5. **Il cambio non si vede**: chi prende il posto riparte dalla stessa mossa e dallo stesso istante, a puntini in 0,22 secondi.
6. **Ombre**: vere per i più vicini (16 in media, 40 in alta), fatte dalla figura leggera; agli altri una macchia scura.
7. **Effetti altrui**: un tetto alle abilità accese insieme (2, 4, 7, 12) e ai segni di lama, con precedenza a bersaglio, chi ci colpisce e gruppo.
8. **Si stringe da sola**: se la scena attorno è già pesante diminuiscono prima i corpi veri dei vicini, poi le figure lontane, finché tutto il quadro sta nel tetto. Le figure più vicine salgono di livello per prime.

I numeri stanno tutti nella tabella `FOLLA`. **Classe nuova**: una riga in `CORPI` (e in `ARMI` se l'arma ha una forma nuova) di `tools/figure.mjs`; se manca, si vede il Guerriero. Guerriero, Guerriera, Ninja e Ninja donna ci sono già, ognuno anche con la sua armatura pesante: la tinta di serie prende solo l'armatura, mai sciarpa e pelle, e sul Ninja gli orli restano d'argento.

### Che cosa resta
- In bassa, dopo i primi quattro, i vicini sono figure: a 5 metri il volto è semplice. Tra 12 e 20 metri la figura di mezzo è ancora impastata, se si ingrandisce: bracciali e stivali d'argento quasi spenti a +8, cintura del Ninja sfocata, orlo beige dietro la gonna della pesante e gonna più bruna del vero.
- **In bassa, ai piedi del Maestro delle Vie, si sfora: 235 mila.** I due abitanti a meno di 4 metri sono disegnati al dettaglio pieno, 13.800 triangoli l'uno, e lì non resta posto per i corpi veri. Con molta gente attorno basterebbe in `paesani.ts` partire dal secondo livello: circa 14 mila triangoli in meno.
- Il Borgo vuoto in media è cresciuto fino a circa 500 mila triangoli: la folla si stringe, ma non può scendere sotto il suo minimo.

## Che cosa resta
- **Minimappa**: qualche secondo dopo l'ingresso si disegna in un colpo solo, qui fino a mezzo secondo di blocco (senza scheda video). Va divisa in pezzi (parte B: come farlo è in `docs/CONTRATTI.md`).
- **Interfaccia**: 0,4-0,6 ms a fotogramma; `fumetti.ts`, `hud.ts` e `scritte.ts` rileggono le misure della pagina.
- **`packages/mappe`**: le funzioni dell'altezza creano molti numeri in memoria a ogni fotogramma.
- **Mostri**: i livelli lontani ripetono le immagini di quello vicino, circa 1,2 MB a specie. Vale la stessa cura del guerriero.

## Che cosa si saprà solo su un telefono vero
I fotogrammi al secondo (anche con 125 giocatori attorno), il calore dopo dieci minuti, il costo della scheda video (ombre, erba, effetti sovrapposti), quanto durano l'avvio e la preparazione dei programmi, se l'arrivo del corpo da vicino si sente, e la memoria massima prima che il telefono chiuda la pagina.
