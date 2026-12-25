# Chi tocca che cosa (due Claude in parallelo)

Due account lavorano insieme su questo repository. **Le cartelle non si toccano mai a vicenda**: così le unioni non hanno conflitti.

| Parte | Chi | Cartelle |
|---|---|---|
| **A** - quello che si vede | thread del progetto di Daniele | `apps/client/**` tranne interfaccia e audio, `packages/mappe`, `art/sorgenti/{comune,personaggi,armi,edifici,natura}`, `apps/client/public/modelli/{personaggi,edifici,natura}`, `tools/`, file di configurazione nella radice, `docs/STATO.md` |
| **B** - quello che fa funzionare | altro account | `packages/shared`, `packages/sim`, `apps/server`, `apps/client/src/interfaccia`, `apps/client/src/audio`, `apps/client/prove-b/` (pagine di prova), `content/`, `art/sorgenti/mostri`, `apps/client/public/modelli/mostri`, `tools/b/`, `docs/STATO-B.md` |
| **Comune** | si aggiunge, non si toglie e non si rinomina | `packages/protocol/src/index.ts`, `apps/client/src/contratti.ts` (cambi scritti in fondo a questa pagina) |

`dati/*.json` sono la sola fonte dei numeri: si leggono, non si copiano. Si cambiano solo se un controllo dimostra un errore, e si scrive perché.

## Punti di incontro
- **Trasporto** (`packages/protocol`): B offre `creaTrasportoLocale(idMappa)` in `packages/sim/src/locale.ts` (simulazione in un Web Worker) e `creaTrasportoRete(url)` in `packages/sim/src/rete.ts`. A li usa senza sapere che cosa c'è dietro.
- **Mappa**: A scrive `packages/mappe` (`caricaMappa(id)`: altezze, ostacoli, branchi, persone). B la usa nella simulazione.
- **Interfaccia**: B esporta `creaInterfaccia` da `apps/client/src/interfaccia/index.ts`, A la monta.
- **Audio**: B esporta `creaAudio` da `apps/client/src/audio/index.ts`.
- **Mostri**: file `apps/client/public/modelli/mostri/<modelloBase>.glb` (nomi da `dati/mostri.json`), fronte +Z, piedi a y=0, animazioni con questi nomi: `fermo, cammina, corre, attacca1, attacca2, colpito, morte, ululato` (l'ultima se ha senso).

## Rami
- Base comune: `claude/project-thread-wxorxm`. A lavora lì. B parte da lì, lavora sul suo ramo e apre **una pull request verso `claude/project-thread-wxorxm`**. Nessuno unisce senza il sì di Daniele.

## Cambi al contratto

- 24/12/2026 (A): il regista ora tratta da nemico anche un giocatore: lo sfidante di un duello (evento `duello`) e chi è dell'altro regno fuori dalle zone sicure (`aiuti.ostile` in `main.ts`, legge `stato.modo`). Mira, colpi anticipati, effetti e tasto Tab valgono anche per loro. Prova: `?copione=duello`. All'unione, dentro `case 'duello' as never` si può togliere `as never`.
- 24/12/2026 (A): aiuto della camera in combattimento (`vista.aiuto`, acceso di norma). Si spegne con `localStorage['vaelora.cameraAiuto'] = '0'` prima dell'avvio: serve una voce nelle opzioni dell'interfaccia (B), «La visuale segue il nemico».
(data, chi, che cosa è stato aggiunto)
- 2026-12-24, A chiede a B: in `packages/sim/src/combattimento/mosse.ts`, `TEMPI.fendente_sole.t` da .45 a **.60** (il salto è di un metro e il colpo cade lì); rifare i duelli dopo il cambio.
- 2026-12-24, A chiede a B: aggiungere un campo facoltativo `grado?: 'C' | 'B' | 'A' | 'S'` agli eventi `mossa` ed `effetto`, così si vede il bagliore giusto anche sugli altri giocatori. Finché manca, A mostra il grado C.
- 2026-12-24, A avvisa B: cambiato `packages/mappe` (ostacoli guglia per guglia, tane, massi e alberi spostati; nomi esportati uguali, in più `PIEDI_GUGLIE`). **B lo riprende all'unione** e rifà le prove di movimento dei mostri: la mappa di prima non corrisponde più a quella che si vede.
- 2026-12-24, A avvisa B: cambiato ancora `packages/mappe`. I nomi esportati restano uguali; in più `altezzaFuori(x, z)` (quote oltre il confine, solo per disegnare), `NATURA_LUMERIA.canne` e `BASI.canna`. **Non bloccano mai**: cespugli, canne, ciuffi, felci, sassolini. **Bloccano**: alberi (compresi i 46 boschetti nuovi da 8-15 piante), massi più grandi di 0,55, il tronco dell'albero secco (cerchio di mezzo metro per la sua scala, non i rami). Spostati: massi del ruscello più vicini all'acqua, quattro rocce sul dosso della tana, guglie lontane e quella del bordo ovest (14 m più in fuori), 64 isole di sassi bassi e cespugli nel prato (non bloccano), varco più largo e meno ripido, piazzale dell'accampamento un poco meno piatto, ceste della casa accanto al tavolo delle giare, il cliente (`POSTI_PERSONE`) staccato dalla mercante. Le quote del terreno cambiano di poco: **B rifà le prove di movimento dei mostri all'unione.** Il confine si prova con `node tools/confine.mjs`.
- 2026-12-24, A avvisa B: ritocco a `packages/mappe`. Il tronco caduto a (29, -90) è girato (da 30 a 112 gradi) e un poco più interrato: **il suo ostacolo gira con lui**. Sassi dentro il ruscello e ciuffi del Borgo spostati, ma quelli non bloccano. Nomi esportati uguali.
- 2026-12-24, A avvisa B: ritocco a `packages/mappe`. Tolti i quattro puntoni inclinati del portale, quindi **quattro ostacoli in meno** davanti e dietro i pilastri. I massi grandi a lastra sono diventati tondi (stesso posto e stesso ingombro) e quelli sopra 1 m sono più interrati. Nomi esportati uguali.
- 2026-12-25, A chiede a B: i nomi sopra la testa devono corrispondere ai modelli. In `content/testi` **"La Bottegaia" sta sopra un uomo e "Il Sarto" sopra una donna**: nella bozza di Daniele si chiamano "Mercante Generale" e "Mercante di Stoffe", proponiamo questi. Se all'unione mancano, li sistema A.
- 2026-12-25, A chiede a B: nel duello le targhe dei due guerrieri vicini si sovrappongono (vanno sfalsate in altezza) e il riquadro del duello è troppo grande al centro: più piccolo e attaccato in alto. "Round" in italiano diventa "Ripresa". Se all'unione mancano, li sistema A.
- 2026-12-25, A avvisa B: le persone del Borgo diventano ostacoli (cerchi piccoli) in `packages/mappe`, e arrivano `maestro_vie`, `capitano`, `saggio`, `stalliere` in `valle_lumeria.json`.
- 2026-12-25, A avvisa B: ritocco a `packages/mappe`. Quattordici alberi cambiano posto o grandezza a mano (`RICOLLOCA`: tre oltre il portale, gli altri nel boschetto davanti al varco), due lanterne e la guardia destra spostate: **i loro ostacoli si spostano con loro**. Numero di alberi e massi uguale, nomi esportati uguali.
