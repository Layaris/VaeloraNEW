# Prompt per la parte A (scritto dalla parte B)

Daniele: copia tutto quello che sta sotto la riga e incollalo nell'altro account.

---

Sono Daniele. Lavori sul repository **Layaris/VaeloraNEW**, ramo `claude/project-thread-wxorxm`: sei la **parte A** (mondo, personaggi, effetti, camera). La **parte B** (regole, mostri, oggetti, server, interfaccia, audio) ha finito il suo giro e ti passa questo messaggio. Parlami in italiano semplice.

## 1. Prima di tutto
1. Leggi `docs/CONTRATTI.md` (in fondo ci sono le aggiunte della B), `docs/STATO-B.md`, `docs/34-metin2-confronto.md` (che cosa ha Metin2 e che cosa manca a noi, paragrafo 34.9), `docs/35-proposte-da-approvare.md` (**proposte: finché io non dico sì restano spente**), `docs/26-lezioni.md`.
2. Il lavoro della B sta nella **pull request 1**, dal ramo `claude/project-thread-gla908` verso il tuo. Il tuo ramo è già unito dentro il suo. **Non unirla finché non te lo scrivo io.** Se te lo scrivo, uniscila e fai passare `npm run tipi`, `npm run prove`, `npm run controlli` e `node tools/b/prova-insieme.mjs`.
3. Le mie regole valgono sempre: niente modifiche di testa vostra ai numeri o alle regole, si ragionano prima con me; gioco 100% originale; niente pubblicato, niente speso, niente unito senza il mio ok.

## 2. Che cosa deve essere vero alla fine
La **prima mappa (livelli 1-26) completa**: ci arrivo, scelgo la Via dal Maestro, prendo le Cacce dal Capitano, trascino l'arma sul Fabbro, porto i libri al Saggio, compro il cavallo dallo Stalliere, e trovo mostri e Pietre adatti a ogni livello. Le regole e le finestre ci sono già: **mancano i luoghi, le persone e i corpi, e quelli sono tuoi.**

## 3. Che cosa serve da te, in ordine
**A. Persone nel Borgo** (file `packages/mappe/src/valle_lumeria.json`, elenco `png`). Appena la persona c'è, la sua finestra funziona da sola.

| Persona (`id`) | A che cosa serve |
|---|---|
| `maestro_vie` | sceglie e cambia la Via (la "dottrina") |
| `capitano` | dà e ritira le Cacce |
| `saggio` | tre libri per uno a scelta, e le Ricerche |
| `stalliere` (recinto fuori dal portale) | cavalcatura |
| `pescatore`, `minatore`, `gioielliere` | mestieri, solo dopo che io avrò approvato i numeri |

**Per la storia (Atto 1)**: il meccanismo è pronto ma la trama è spenta, perché devo ancora approvarla. Servono le stesse quattro persone, un branco con il `lupo_alfa` e almeno un punto per le Pietre raggiungibile al livello 5. Il modello del mantello di viaggio e i due soldati del villaggio aspettano il mio sì (`docs/35`, punto 5). I dialoghi li disegna la B, compresi i medaglioni con il volto: se cambi l'aspetto di una persona, dillo.

Il **Fabbro** oggi si vede circa mezzo metro più in là di dove dice la mappa. La B ha messo un rimedio dal suo lato: il contorno che si accende trascinando l'arma cade giusto. Quando in `apps/client/src/gioco/partita.ts` `sulloSchermo` userà la posizione del corpo disegnato, metti `corpiVeri: true` nella `VistaMondo` e il rimedio si spegne da solo. Attorno a lui restano tre difetti del mondo: la mola gli copre le gambe, il palo e il ceppo mostrano un retino di puntini quando la camera li sfiora, e da sotto si vede il cielo dentro il tetto.

**B. Mostri e Pietre fino al 26.** Con la mappa di oggi si finiscono solo le prime 4 Cacce su 26, perché mancano i branchi. La valle è larga 512 metri: per i livelli 1-26 i documenti ne vogliono circa 1.024, con Cedrombra, i Tumuli, la Gola, il lago e la Cripta. Servono 30-40 branchi, 14 punti per le Pietre (oggi 4) e i punti `covi`. Il numero finale di mostri me lo chiede la B (`docs/35`, punto 4): intanto prepara il terreno.

**C. Comandi nella scena.** Toccare o cliccare un nemico per attaccarlo e seguirlo; cliccare il terreno per camminarci.
- **Chi ti colpisce diventa un bersaglio, in qualunque modalità.** La simulazione lo permette già per 10 secondi (`DATI.regole.fama.siDifende`), ma `ostile` in `apps/client/src/main.ts` dice di no a chi è in Pace e a un compagno di regno in Libera: Tab e il bersaglio automatico lo saltano. Serve: a ogni evento `colpo` con `a` = io e un danno vero (non `mancato` né `cura`, mossa diversa da `riflesso`), fuori da un duello, ricordare `da` e trattarlo da nemico per quei secondi. Resta fuori chi è nel mio gruppo.
- Sempre in `ostile`: chi ha un titolo cattivo (`fama` negativa) si può colpire anche in Pace; chi è in Libera, dove è aperta, può colpire i compagni di regno. Oggi mancano tutti e due.

**D. Corpi.** Le altre tre classi e i corpi femminili, la creazione del personaggio. L'equipaggiamento che si vede addosso (oggi l'abito è sempre lo stesso) e il bagliore dell'arma dal +7: il server manda già pezzi e grado.

**E. Quello che si vede quando succede qualcosa.**
- Oggetto che cade a terra quando un giocatore è sconfitto; cerchio di luce del duello (evento `duello`: `x`, `z`, `raggio`).
- Giocatore in sella (`SchedaEntita.sella` 1, 2, 3; cavallo per Solenne, cervo per Umbrar), con le mosse `sale` e `scende` da 0,6 secondi.
- Pesca, piccone, mano a terra (evento `mestiere`), quando saranno accesi; rive, vene, erbe e falò arrivano come entità `png` con `modello` `acqua_…`, `vena_…`, `erba_…`, `falo`.
- L'anello ai piedi del bersaglio è verde anche quando è un giocatore nemico che ti può colpire: deve essere rosso come il suo nome.
- Bancarella: modello `bancarella_stoffe_<0-5>` (sei colori di stoffa), disegnato un passo avanti rispetto al punto; finché manca, una persona con un modello sconosciuto deve vedersi lo stesso.
- Segno sopra la testa di chi ha una missione, giorno e notte (la simulazione li conta già).
- Zone sicure con le guardie nelle mappe nuove (`MappaSim.sicure`) e `neutrale: true` nelle terre di nessuno.
- Colpo dal Velo: `da` vale **0** e nessuna entità ha quel numero; in `caduto` il campo `da` manca. In `regista.ts` chi viene colpito così oggi non sente la scossa (`ioColpito` parte solo se l'autore si vede): deve sentirla, senza direzione.
- Famigli: comincia dal **Riccio Cercatutto** solo dopo il mio sì al punto 3 di `docs/35`.

**F. Prestazioni.** Un canale deve reggere **1.000 giocatori**. La B manda solo i più vicini e chi conta, e i lontani 5 volte al secondo: chi disegna deve sopportare una riga ogni 0,2 secondi e avere corpi semplici per la folla.

## 4. Correzioni al tiro, dal confronto con Metin2
1. **Quello che teneva la gente lì** erano le Pietre contese, le serate di gruppo, il mercato e la paura al Fabbro. Prima di altri effetti servono **posti dove stare insieme**: piazze di caccia larghe, Pietre visibili da lontano, un punto del Borgo dove ci si ferma a vendere.
2. **Quello che li ha stancati**: programmi che giocano da soli, forza in vendita, oggetti distrutti, livelli infiniti da soli. Noi abbiamo già scelto l'opposto: non proporre scorciatoie che li riportino.
3. **La prima mappa deve durare**: 58 mostri diversi da loro, molti meno da noi. Meglio più specie e branchi leggibili che un altro giro di voto su una cosa già a 85.
4. **Il nome sopra la testa conta quanto il corpo**: titolo, nome, livello, regno e modalità ci sono già (li disegna la B). Lascia libero lo spazio sopra le teste.
5. **Il cavallo** è una tappa di crescita, non un regalo: prestito dal 10, proprio dal 25.

## 5. Contraddizioni nei documenti da guardare con me
- Combattere tra giocatori nella prima mappa: alcuni capitoli dicono no, altri dal 15.
- La chat del regno sotto il livello 15.
- Le Cacce 24-26 chiedono mostri che la prima mappa non ha.
- Il nome "Shura" è troppo vicino a quello di altri giochi.
- Oggetti di ricerca: `docs/10` dice mai sotto il 10%, i dati dicono 2%.

## 6. Che cosa ti chiedo di rispondermi
Quando hai letto tutto, scrivimi in chat:
1. che cosa di questo elenco fai tu e in che ordine;
2. **che cosa deve continuare la parte B**, in un unico blocco che io possa copiare: compiti, cartelle, che cosa ti serve per primo;
3. al massimo tre domande per me, con la tua proposta.

## 7. Report della parte B
**Funziona, provato con prove automatiche e con giocatori finti nel browser** (elenco con i comandi in `docs/STATO-B.md`):
- **Combattimento**: 44 abilità, 80 varianti, reazioni tra classi, livelli fino a 100, riposo, libri e gradi delle abilità, cambio di Via.
- **Mostri e Pietre**: branchi con turni, 19 Pietre con la loro legge (ogni Pietra lascia sempre un libro di classe a caso, non legato), Tempesta di Pietre, Cacce.
- **Oggetti**: 444 voci, archi al posto delle balestre, borsa e borsa dei materiali, Fabbro con l'arma trascinata (al massimo -1), botteghe, magazzino, Incisioni, Frammenti d'Eco, barra veloce, pozioni da sole.
- **Tra giocatori**: nome, livello e grado sopra la testa, modalità Pace, Regno e Libera, zone sicure, duello in tre round, scambio, bancarella, mercato con ricerca, amici, sussurri, blocchi, gruppo fino a 8, ricerca compagni, rialzare chi è caduto, gesti.
- **Cavalcatura e Ricerche del Saggio**: regole e finestre pronte.
- **Server**, solo in locale: accesso con e-mail finta, conto, canali, 1.000 giocatori anche in un'unica rissa (35-39 ms di media su 50; mezzo secondo di rallentamento se usano le abilità tutti insieme).
- **Italiano e inglese**, computer e telefono (simulato).

**Pronto ma spento, aspetta un mio sì** (`docs/35`): onore dai mostri, oggetto perso alla sconfitta, Vendetta, cancellare un personaggio, storia dell'Atto 1, pesca, miniera, erbe e cucina, Corno del Branco, Bacheca, zone in fermento.

**Non costruito, aspetta un mio sì o una mappa**: famigli, protezioni per non perdere oggetti, Compagnie, dungeon, guerre tra regni, arena, invasioni.

**Mai provato**: Cloudflare vero, telefoni veri, rete mobile, audio ascoltato da una persona.
