# 36. Fluidità e peso dell'ingresso

Quanto lavora il processore a ogni fotogramma, quanto si scarica prima di giocare, e che cosa si è fatto per abbassare tutti e due senza cambiare l'aspetto. Misure del 25/12/2026.

## Come si misura
| Comando | Che cosa dice |
|---|---|
| `node tools/fluidita.mjs` | tempo di processore per fotogramma in Borgo, caccia e duello; programmi della scheda video preparati e quelli nati in gioco |
| `node tools/fluidita.mjs --contro=<altra copia>` | prima e dopo a giri alterni |
| `node tools/fluidita.mjs --memoria=120 --scene=caccia` | memoria creata e crescita in due minuti |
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

## Che cosa resta
- **Minimappa**: qualche secondo dopo l'ingresso si disegna in un colpo solo, qui fino a mezzo secondo di blocco (senza scheda video). Va divisa in pezzi (parte B).
- **Interfaccia**: 0,4-0,6 ms a fotogramma; `fumetti.ts`, `hud.ts` e `scritte.ts` rileggono le misure della pagina.
- **`packages/mappe`**: le funzioni dell'altezza creano molti numeri in memoria a ogni fotogramma.
- **Mostri**: i livelli lontani ripetono le immagini di quello vicino, circa 1,2 MB a specie. Vale la stessa cura del guerriero.

## Che cosa si saprà solo su un telefono vero
I fotogrammi al secondo, il calore dopo dieci minuti, il costo della scheda video (ombre, erba, effetti sovrapposti), quanto durano l'avvio e la preparazione dei programmi, se l'arrivo del corpo da vicino si sente, e la memoria massima prima che il telefono chiuda la pagina.
