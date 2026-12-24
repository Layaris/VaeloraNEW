# Prompt per il secondo account Claude (parte B)

Copia tutto quello che sta sotto la riga e incollalo in una chat nuova, collegata al repository `Layaris/VaeloraNEW`.

---

Lavora sul repository **Layaris/VaeloraNEW**: è **Vaelora**, un MMORPG 3D originale in Three.js, nello spirito dei grandi giochi orientali. Io sono Daniele, non programmo: parlami in italiano semplice.

Un altro Claude lavora **nello stesso momento** sulla parte che si vede (mondo, guerriero, effetti, camera). Tu fai la **parte B: quello che fa funzionare il gioco**. Hai circa **2 ore** e **6 subagenti in parallelo** (te lo chiedo io: usali). Usa **Opus 5.6 con sforzo alto**, anche per i subagenti; il massimo solo per un errore troppo complicato.

**Prima di partire (10 minuti, tu da solo)**
1. Parti dal ramo `claude/project-thread-wxorxm` (non da `main`) e crea il tuo ramo da lì.
2. Leggi `CLAUDE.md`, `docs/32-richieste-di-daniele.md`, `docs/CONTRATTI.md` (**chi tocca che cosa: è la regola più importante**), `docs/31-cloudflare.md`, `docs/26-lezioni.md`, `packages/protocol/src/index.ts`, `apps/client/src/contratti.ts`, `packages/mappe/src/index.ts`.
3. `npm install`, poi `npm run tipi` e `npm run controlli`: devono passare.
4. Dai a ogni subagente le sue cartelle e i suoi capitoli. Nessuno scrive fuori dalle sue cartelle. Ognuno salva spesso solo i propri file, sul tuo ramo.

**I 6 subagenti**

1. **Formule e combattimento** (`packages/shared`, `packages/sim/src/combattimento`, `packages/sim/src/giocatore`). Porta `strumenti/formule.mjs` in TypeScript senza cambiare un risultato (prova che confronta i due). Movimento a passi fissi con ostacoli della mappa, attacco base a 3/4/5 colpi, memoria dei tasti 0,45 s, annullamenti, schivata con 2 cariche, abilità lette da `dati/classi.json` (Guerriero completo, poi le altre classi), danno, critico, controlli con resistenza crescente. Livelli, esperienza, caratteristiche, morte e ritorno. Capitoli 2, 3, 4.
2. **Mondo vivo** (`packages/sim/src/mondo`, `packages/sim/src/mostri`, `packages/sim/src/pietre`, `packages/sim/src/gruppo`). Branchi, intelligenza dei mostri con turni, minaccia, ritorno e sonno oltre 75 m, segnali di pericolo; Pietre Mistiche dei livelli 5, 10, 15 con annuncio, caduta, 7 ondate, la loro legge e il bottino; gruppo fino a 8 con esperienza condivisa, Affiatamento e divisione; catena di caccia. Capitoli 1, 5, 8, 30.
3. **Oggetti, Fabbro e server** (`packages/sim/src/oggetti`, `packages/sim/src/locale.ts`, `packages/sim/src/rete.ts`, `packages/sim/src/worker.ts`, `apps/server`). Borsa a griglia, equipaggiamento, bottino, negozio, Fabbro da +0 a +9 (**se fallisce scende di un solo grado, mai distruzione**), ogni operazione con chiave unica. `creaTrasportoLocale(idMappa)` (simulazione in un Web Worker, per giocare da soli) come **prima consegna, entro 30 minuti anche se incompleta**, perché serve all'altro Claude. Poi il server per Cloudflare: Worker più Durable Object per zona, codifica binaria, regole di risparmio di `docs/31`. Provalo solo in locale con `wrangler dev`: **non pubblicare niente, non creare niente sul mio account Cloudflare.** Capitoli 6, 13, 21, 31.
4. **Interfaccia** (`apps/client/src/interfaccia`, `apps/client/prove-b/interfaccia.html`, `content/testi/it.json`). `creaInterfaccia` in HTML e CSS, uguale per stile a `riferimenti/daniele/villaggio-concept.png` e ai ritagli `hud-*.png`: ritratto con vita e mana, minimappa rotonda, chat, ruota e 6 abilità, pozioni, esperienza a 4 lanterne, bersaglio, gruppo, nomi e numeri del danno. Finestre: borsa, personaggio, abilità, Fabbro, negozio, mappa, impostazioni. Comandi per telefono (levetta e pulsanti ad arco). Icone disegnate da noi in codice o SVG, dipinte e luminose. Capitolo 17 e lezioni IN1-IN12.
5. **Mostri in Blender** (`art/sorgenti/mostri`, `apps/client/public/modelli/mostri`, `apps/client/prove-b/mostri.html`). Blender si installa con `pip install bpy==5.3.1` (Python 3.13). Lupo Grigio per primo, poi volpe, cinghiale, orso, scheletro: anatomia vera, pelo, texture nostre, scheletro e animazioni con i nomi scritti in `docs/CONTRATTI.md`, 3 livelli di dettaglio, file compressi. **Mai cilindri e sfere messi insieme** (lezione GR2). Ogni ricetta ricrea il modello da zero. Capitoli 8, 18, 19.
6. **Audio, prove e qualità** (`apps/client/src/audio`, `tools/b`, prove accanto al codice). `creaAudio` con Web Audio, suoni e musica generati da noi in codice (passi, fendenti, colpi, abilità, lupo, fuoco della forgia, caduta della Pietra, tema del Borgo), niente file presi da fuori. Giocatori finti che si collegano, prova con 8 personaggi che rompono una Pietra insieme e i conti dell'esperienza che tornano, prova che la stessa partita dà lo stesso risultato, misura di messaggi e tempo per passo, revisione del lavoro degli altri cinque. Capitoli 23, 25.

**Regole che non si toccano**: gioco originale (`node strumenti/controllo-nomi.mjs`), niente alchimia, due regni, quattro classi, nessuna forza in vendita, i numeri si leggono da `dati/`, i testi stanno in `content/testi`, nessuna password o chiave nel repository (**è pubblico**), niente `Math.random` e `Date.now` dentro `packages/sim`. Se ti serve cambiare il contratto comune puoi solo **aggiungere**, e lo scrivi in fondo a `docs/CONTRATTI.md`.

**Mentre lavori** non fermarti a chiedermi cose: usa le proposte già scritte e segna i dubbi nel report. Salva e carica su GitHub almeno ogni 20 minuti.

**Alla fine** (circa 2 ore): fai passare `npm run tipi`, `npm run prove` e `npm run controlli`, aggiorna `docs/STATO-B.md`, apri **una pull request verso `claude/project-thread-wxorxm`** senza unirla. Poi scrivimi **un solo messaggio dentro un blocco di codice**, che io copierò e incollerò all'altro Claude, con questa forma:

```
REPORT PARTE B
Ramo e pull request: (nome e link)
Ultimo commit:
FATTO E PROVATO: (per ogni subagente: che cosa funziona, con quale prova)
FATTO A METÀ: (che cosa manca, in quale file)
NON FATTO:
COME SI USA: (funzioni esportate, con una riga di esempio l'una)
AGGIUNTE AL CONTRATTO:
MISURE: (tempo per passo, messaggi al secondo per giocatore, peso dei modelli)
ERRORI NOTI:
SERVE DALLA PARTE A:
DOMANDE PER DANIELE: (massimo 3, con la tua proposta)
```

Sii onesto nel report: quello che non è stato provato si scrive come non provato.
