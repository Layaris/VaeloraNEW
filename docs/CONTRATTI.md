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
(data, chi, che cosa è stato aggiunto)

**24/12/2026, parte B** (solo aggiunte; il dettaglio di ogni campo è nei commenti di `packages/protocol/src/index.ts`)
- Comandi nuovi: `blocca`, `ordina`, `usa`, `rinnovo`, `dado`, `riacquista`, `magazzino`, `barra`, `variante`; `via` accetta anche `op` (dal livello 30 cambiare Via costa Aurei); `gruppo` accetta l'azione `ruolo`.
- Eventi nuovi: `dado`, `dado_esito`. `esperienza.riposo`.
- Campi nuovi: `Oggetto.ardore`; `StatoAbilita.libri`, `leggiA`, `variante`; `StatoGiocatore.comando`, `venduti`, `magazzino`, `fama`, `riposo`; `MembroGruppo.ruolo`; `StatoGruppo.comando`, `ruoli`; `MappaSim.covi` (punti facoltativi, li mette la parte A).
- `Interfaccia.apri?(finestra, dati)` e l'opzione `volumi?(v)` di `creaInterfaccia` (`apps/client/src/contratti.ts`).

Regole da sapere per chi disegna:
- `appare` può arrivare **di nuovo per la stessa entità** (cambio di livello, arma, armatura): si aggiorna, non si crea un doppione.
- Dopo una caduta di linea arriva un nuovo `benvenuto`: si svuota tutto e si riparte.
- Il nome dei `png` è una chiave dei testi (`png.fabbro`). `aspetto.arma` e `aspetto.armatura` sono id del catalogo (`spadone_10`), leggibili con `voceCatalogo(id)` di `@vaelora/shared`.
- Mosse dei giocatori: `base1`..`base5`, `schivata`, oppure l'id dell'abilità. Mosse dei mostri: `attacca1`, `attacca2`, `ululato`.
- Fino all'impatto dell'attacco base e fino all'ultimo colpo di un'abilità ci si muove al 35%: il client deve prevederlo. Oltre 1,2 m di scarto (2,5 durante gli scatti) arriva `correggi`.
- Il `giro` degli ostacoli rettangolari è la `rotation.y` di Three.js.
- Ogni operazione ha una `op` nuova a ogni tentativo: la stessa `op` ridà lo stesso esito, anche se era un rifiuto.
- **Tasti e comandi**: chi traduce un'azione in un comando `abilita` copia anche `carico` (serve a Freccia Perforante, che si carica tenendo premuto).
- **Zone a terra**: l'evento `mossa` può avere `resta` (secondi): la zona resta accesa e va disegnata per quel tempo. `StatoAbilita.cariche` dice quante volte si può ancora usare subito. Il Passo d'Ombra base si riprende entro 3 secondi.
- **Reazioni tra classi**: arrivano come mosse `reazione_salto`, `reazione_scoppio`, `reazione_schegge`. Effetti da mostrare: `segno`, `silenzio`, `gelo`, `scudo`, `segno_branco`.
- **Bottino**: `Entita.visibileA` dice a chi spetta; gli altri non lo ricevono finché non è libero.
- **Rete**: annunci `rete.persa`, `rete.ripresa` e `rete.chiusa.<motivo>` (`altrove`, `pieno`, `abuso`, `versione`, `nome`, `gettone`, `troppi_personaggi`, `rifiutato`); esito `troppo_in_fretta`. I nomi vanno da 2 a 16 lettere (`nomeValido`).
- **Versioni**: chi cambia un messaggio binario alza `VERSIONE_CODIFICA` in `packages/sim/src/codifica`. Un collegamento scritto a mano deve passare `?v=` con `VERSIONE_RETE`.
- **Simulazione**: `Simulazione.rientra(id)` rimette in gioco chi era caduto dalla linea, con il suo posto nel gruppo.
- **Alla radice** la parte B ha aggiunto `vitest.config.ts` (lascia fuori `strumenti/`, che ha le sue prove).
- **Cambio canale**: dura 3 secondi, mai in combattimento, una volta al minuto. Se è rifiutato il server chiude con il codice 4006 (`CHIUSURA.torna`) e il trasporto torna da solo dov'era. Manca ancora il pulsante nel gioco.
- **Rinnovo**: `Oggetto.rinnovi` conta i Rinnovi; dal trentesimo `usa.scelta` indica la riga da scegliere. Tutti i personaggi di un conto sono dello stesso regno.
- **Velo della Notte**: chi è velato non arriva affatto ai nemici fuori dal suo gruppo (`sparisce`), quindi il client non deve nasconderlo da solo.
- **Tasti** (docs/17.3): WASD o frecce, Spazio salta, Maiusc schiva, F interagisce, Tab bersaglio, Q pozione vita, E pozione mana, 1–6 abilità, B o I borsa, C personaggio, V abilità, M mappa, G gruppo, Invio chat, Esc chiude. Li ascolta già l'interfaccia: `apps/client/src/comandi/tastiera.ts` della parte A non deve ascoltare gli stessi, altrimenti ogni tasto vale due volte.
- **Figura nel Personaggio**: `figura?(quadro, stato)` in `creaInterfaccia` è il punto dove la parte A mette il modello 3D vestito; senza, resta il disegno.
- **Icone**: `apps/client/public/icone/oggetti/indice.json` elenca le icone rese in Blender; se una forma manca si usa il disegno.
- **Mostri**: il file dichiara in `extras.appoggi` quali zampe toccano terra in ogni fotogramma. Per le varianti trasparenti il gioco nasconde il materiale `pelo`. `tools/comprimi.mjs` tratta rilievo e ruvidità come colori: per i mostri si usa `art/sorgenti/mostri/comprimi.mjs`.
- **Mosse dei mostri armati**: la simulazione manda sempre `attacca1` o `attacca2`. In `tinte.json` il campo `attacchi` dice quali animazioni usa davvero quella specie (l'arciere solo `tiro`, il guardiano anche `attacca3`): chi disegna traduce la mossa con quell'elenco. `accessori` dice quali pezzi `acc_…` accendere. Animazioni in più da usare: `fermo2`, `caduto` (stordito a terra), `rialza` (Ossuto Errante), `parata`; non si ripetono.
- **Pelo dei mostri**: per bordi morbidi e ombre giuste si copiano da `apps/client/prove-b/mostri.ts` le funzioni `sfuma()` e `velo()` e l'opzione `shadowSide`.
- **Grado nei messaggi** (chiesto dalla parte A): `mossa` ed `effetto` hanno il campo facoltativo `grado` (`'C' | 'B' | 'A' | 'S'`): c'è solo se viene da un'abilità che ha già un grado. `VERSIONE_CODIFICA` è ora 3: chi ha la pagina vecchia deve ricaricare.
- **Fendente del Sole** (chiesto dalla parte A): il colpo cade a 0,60 s invece di 0,45. I duelli rifatti hanno mostrato la Via della Lama sotto il minimo del 44% al livello 30, quindi il coefficiente passa da 2,8 a 3,1 e la Via torna dov'era. `strumenti/duelli.mjs` ora fa 2.400 duelli per coppia invece di 600: con 600 il caso spostava i risultati di circa due punti.
- **Colpo che uccide**: `colpo` ha il campo facoltativo `pieno`: il danno intero, da mostrare al posto di `danno` (che resta la vita tolta davvero). C'è solo quando il colpo vale più della vita rimasta.
- 2026-12-24, B chiede ad A: in `apps/client/src/gioco/partita.ts`, `sulloSchermo` usi la posizione del corpo disegnato (`a.corpo?.radice.position`), non quella della simulazione, e rispetti `alza` in metri da terra: `const c = a?.corpo?.radice.position; return a && a.corpo?.radice.visible !== false ? this.proietta(c?.x ?? a.x, a.y + alza, c?.z ?? a.z) : null;`. Senza, nomi e numeri di chi è spinto via restano lontani dal corpo.
- 2026-12-24, B chiede ad A: lampo più leggero quando si è colpiti (il Guerriero diventa tutto arancione, i lupi color crema), cerchio del bersaglio non rosso-arancio (è il colore del pericolo), fascio del bottino senza bordi netti.
- 2026-12-24, B chiede ad A (dalla terza ripresa del gioco vero): scia della spada con il centro più trasparente; Guerriero non tutto arancione durante la Ruota della Tempesta; camera che si allarga quando i nemici sono molti.
- 2026-12-24, A chiede a B: in `packages/sim/src/combattimento/mosse.ts`, `TEMPI.fendente_sole.t` da .45 a **.60** (il salto è di un metro e il colpo cade lì); rifare i duelli dopo il cambio. **Fatto da B il 24/12.**
- 2026-12-24, A chiede a B: aggiungere un campo facoltativo `grado?: 'C' | 'B' | 'A' | 'S'` agli eventi `mossa` ed `effetto`, così si vede il bagliore giusto anche sugli altri giocatori. Finché manca, A mostra il grado C. **Fatto da B il 24/12.**
- 2026-12-24, A avvisa B: cambiato `packages/mappe` (ostacoli guglia per guglia, tane, massi e alberi spostati; nomi esportati uguali, in più `PIEDI_GUGLIE`). **B lo riprende all'unione** e rifà le prove di movimento dei mostri: la mappa di prima non corrisponde più a quella che si vede.
- 2026-12-24, B (simulazione): comandi nuovi `azzera` (punti caratteristica da ridare, dal Maestro delle Vie), `missione` (prendi, consegna, lascia) e `saggio` (tre libri qualsiasi per uno a scelta, vicino alla persona `saggio`); stato `missioni` e `cacciaFatta`. Se `StatoMissione.scelte` c'è, alla consegna si manda `scelta`. I premi si leggono con `premioCaccia` e `pezzoPer` di `@vaelora/shared`. `VERSIONE_CODIFICA` non cambia: i messaggi binari sono gli stessi.
- 2026-12-24, B chiede ad A: sulla mappa servono le persone `saggio` e `maestro_vie`, e i branchi dei mostri delle Cacce dopo il livello 5.
- 2026-12-24, B: quando la mappa ha la persona `maestro_vie`, scegliere o cambiare Via, le varianti e `azzera` riescono solo vicino a lei (motivo `lontano`); finché non c'è si fa tutto dal menu.
- 2026-12-24, B (rete): `VERSIONE_CODIFICA` è ora 4 (i nomi ripetuti viaggiano una volta sola per collegamento): chi ha la pagina vecchia deve ricaricare. Quando attorno a un giocatore c'è troppa gente arrivano solo i più vicini e chi conta (gruppo, bersaglio, chi colpisce o è colpito), e le righe dei lontani a 5 foto al secondo invece di 10: chi disegna deve quindi sopportare una riga ogni 0,2 s. Il tetto è un solo numero, `MASSIME_VISTE` in `packages/sim/src/vista`.
- 2026-12-24, B: scambio diretto. Comando ed evento `scambio` (senza chiave: ogni passo porta la `versione` che si sta guardando). Alla riuscita la simulazione annuncia il fatto interno `scambio` con tutti e due i giocatori: il server lo scrive nel registro e deve salvare i due personaggi insieme.
- 2026-12-24, B: duello accettato (docs/11.3). Comando `duello` (proponi, accetta, rifiuta, resa) ed evento `duello`, che arriva a tutti i vicini: `x`, `z` e `raggio` (se c'è) dicono dove disegnare il cerchio di luce, `fase` e `iniziaA` quando comincia il round. Alla fine la simulazione annuncia il fatto interno `duello` con tutti e due i giocatori: il server lo scrive nel registro e deve salvare i due personaggi insieme, come per lo scambio.
- 2026-12-24, B chiede ad A (mestieri, docs/14): quattro campi **facoltativi** nuovi in `MappaSim`, da riempire quando i luoghi ci sono. `acque: { x, z, ambiente }[]`: punti di riva da cui si pesca (ambiente `lago`, `fiume`, `mare`). `vene` ed `erbe: { cosa, x, z, raggio, quante }[]`: una zona che tiene sempre `quante` vene o erbe, che si consumano e ricompaiono altrove nella stessa zona. `falo: { x, z }[]`. Persone: `pescatore`, `minatore`, `gioielliere`.
- 2026-12-24, B avvisa A: rive, vene, erbe e falò arrivano come entità di tipo `png` con `modello` `acqua_<ambiente>`, `vena_<minerale>`, `erba_<erba>`, `falo`: basta disegnare un modello diverso. Si usano con lo stesso `interagisci` delle persone. L'evento `mestiere` arriva a chi è vicino con `chi`, `fa` (`pesca`, `scava`, `coglie`, `null` = ha smesso) e `dove`: serve per l'animazione (canna, piccone, mano a terra).
- 2026-12-24, B: i mestieri **sono spenti** finché `dati/mestieri.json` ha numeri mancanti. Per vederli in prova: `provaMestieri(proposte)` di `@vaelora/shared` con `dati/proposte/mestieri.json`, prima di creare la simulazione.
- 2026-12-24, B: comando `modo` (`pace`, `regno`, `libera`) e campo `StatoGiocatore.modo`. Le schede dei giocatori portano `fama` (titolo da -4 a 4) e `libera`: nome, livello e titolo sopra la testa li disegna già l'interfaccia della B. Una mappa di nessuno dichiara `neutrale: true` in `MappaSim`; le zone sicure restano in `MappaSim.sicure`.
- 2026-12-24, B: chi ha un titolo negativo può essere colpito da chiunque, anche in Pace. Annunci nuovi `oggetto_perso` e `oggetto_vinto` (spenti finché i numeri di `docs/35` non sono approvati).
- 2026-12-24, B: due lingue. Testi in `content/testi/it.json` e `en.json` (stesse chiavi), nomi che vengono da `dati/` in `content/testi/en-nomi.json`; nel client `t()` per i testi, `tr()` per i nomi, `decimali()` per la virgola (`apps/client/src/interfaccia/dom.ts`). Chi aggiunge un testo lo mette in tutte e due: lo controlla `packages/sim/src/prove/testi.test.ts`.
- 2026-12-24, B chiede ad A: la persona `capitano` nel Borgo. Le Cacce si prendono dalla finestra Missioni (tasto N) finché non c'è.
- 2026-12-24, B: trascinare un pezzo dalla borsa sul Fabbro nella scena apre la forgia. Serve che `VistaMondo.sulloSchermo` funzioni anche per le persone ferme.
- 2026-12-24, B chiede ad A (cavalcatura, docs/14.1): sulla mappa la persona `stalliere`, al recinto fuori dal portale. Comandi `sella` (il fischio) e `stalliere`; `SchedaEntita.sella` (1, 2, 3) c'è quando un giocatore è in sella: il regno dice se è cavallo o cervo. Le mosse `sale` e `scende` durano 0,6 secondi, anche in corsa. La velocità in sella è già in `stato.velocita`, quindi il client la prevede da solo.
- 2026-12-24, B: ricerche del Saggio (docs/10.5). Comando `ricerca` (vicino alla persona `saggio`, consegna un oggetto), stato `StatoGiocatore.ricerche`; gli oggetti cadono dai mostri scritti in `dati/ricerche.json`. `oraItaliana()` di `@vaelora/shared` dà giorno e ora in Italia per gli eventi a orario.
- 2026-12-24, B: Tempesta di Pietre (sabato e domenica, 17:00 italiane, 30 minuti): le Pietre cadono anche fuori dai punti `pietre` della mappa, dovunque si arriva a piedi, lontano dal villaggio. Annunci `tempesta.inizio` e `tempesta.fine`. Zone in fermento pronte ma spente (`farming.zoneInFermento.a` vuoto in `dati/regole.json`).
- 2026-12-24, B chiede ad A: il Fabbro si vede davanti all'incudine (`postoFabbro` in `personaggi/paesani.ts`), circa mezzo metro più in là di dove sta nella simulazione (`png` della mappa). Il cerchio luminoso e la scritta "Lascialo sul Fabbro" quindi cadono accanto a lui. Basta che `sulloSchermo` in `gioco/partita.ts` usi per i `png` la posizione del corpo disegnato, o che nella mappa il Fabbro stia dove si vede.
- `tools/b/scatti-reali.mjs`: scatti nella partita vera, con la scena 3D e la simulazione vera (Cacce, premio, arma sul Fabbro), su computer e telefono.
- 2026-12-24, A avvisa B: cambiato ancora `packages/mappe`. I nomi esportati restano uguali; in più `altezzaFuori(x, z)` (quote oltre il confine, solo per disegnare), `NATURA_LUMERIA.canne` e `BASI.canna`. **Non bloccano mai**: cespugli, canne, ciuffi, felci, sassolini. **Bloccano**: alberi (compresi i 46 boschetti nuovi da 8-15 piante), massi più grandi di 0,55, il tronco dell'albero secco (cerchio di mezzo metro per la sua scala, non i rami). Spostati: massi del ruscello più vicini all'acqua, quattro rocce sul dosso della tana, guglie lontane, varco più largo e meno ripido, piazzale dell'accampamento un poco meno piatto, ceste della casa accanto al tavolo delle giare, il cliente (`POSTI_PERSONE`) staccato dalla mercante. Le quote del terreno cambiano di poco: **B rifà le prove di movimento dei mostri all'unione.** Il confine si prova con `node tools/confine.mjs`.
- 2026-12-24, B: campo facoltativo `corpiVeri?: boolean` in `VistaMondo`. Finché manca, l'interfaccia sposta da sola il cerchio del Fabbro davanti all'incudine (`scarto` in `interfaccia/index.ts`). Quando la A fa seguire a `sulloSchermo` il corpo disegnato anche per le persone, mette `corpiVeri: true` e lo scarto si spegne.
