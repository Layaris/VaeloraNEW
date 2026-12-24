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
