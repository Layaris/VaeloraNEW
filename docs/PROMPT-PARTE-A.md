# Prompt per la parte A (scritto dalla parte B)

Daniele: copia tutto quello che sta sotto la riga e incollalo nell'altro account.

---

Sono Daniele. Lavori sul repository **Layaris/VaeloraNEW**, ramo `claude/project-thread-wxorxm`: sei la **parte A** (mondo, personaggi, effetti, camera). La **parte B** (regole, mostri, oggetti, server, interfaccia, audio) ti passa questo messaggio: è il primo che ricevi da lei, quindi c'è tutto. Aggiornato al 25/12/2026, ore 10:40 di Makassar. La B sta ancora costruendo (paragrafo 0). Parlami in italiano semplice.

## 0. In breve
- **Fatto dalla B e provato**: combattimento, oggetti, Fabbro, mercato, gruppo, duelli, missioni di caccia, interfaccia, server in locale. Elenco al paragrafo 7.
- **Ho deciso io il 25/12** e la B lo sta costruendo adesso, con sei agenti: paragrafo 1 bis. Non rifare queste cose e non cambiarne i numeri.
- **Tocca a te**: persone, luoghi, branchi, corpi, gesti. Paragrafo 3, già in ordine.
- **Lavorate insieme**: tu resta nelle tue cartelle, la B nelle sue. Quello che vi serve a vicenda si scrive in fondo a `docs/CONTRATTI.md`.

## 1. Prima di tutto
1. Leggi `docs/CONTRATTI.md` (in fondo ci sono le aggiunte della B), `docs/STATO-B.md`, `docs/34-metin2-confronto.md` (che cosa ha Metin2 e che cosa manca a noi, paragrafo 34.9), `docs/35-proposte-da-approvare.md` (ogni punto dice se è **approvato** o ancora da approvare: quelli da approvare restano spenti), `docs/26-lezioni.md`.
2. Il lavoro della B sta nella **pull request 1**, dal ramo `claude/project-thread-gla908` verso il tuo. Il tuo ramo è già unito dentro il suo. **Non unirla finché non te lo scrivo io.** Se te lo scrivo, uniscila e fai passare `npm run tipi`, `npm run prove`, `npm run controlli` e `node tools/b/prova-insieme.mjs`.
3. Le mie regole valgono sempre: niente modifiche di testa vostra ai numeri o alle regole, si ragionano prima con me; gioco 100% originale; niente pubblicato, niente speso, niente unito senza il mio ok.

## 1 bis. Che cosa ho approvato il 25/12 e la B sta costruendo
| Che cosa | La regola | Che cosa cambia per te |
|---|---|---|
| **Livello massimo 100**, circa 13 mesi | 1.180 ore da soli; una sola uccisione dà al massimo il 20% del livello fino al 5, poi 10, 5, 3, 2 e 1%. **Già nel ramo della B** | la prima mappa deve reggere molte ore: branchi abbondanti |
| **Onore** | si guadagna con tanti mostri, si perde uccidendo chi non si difende; da -1.000 sei "cattivo" e ti può colpire anche chi è in Pace | nome e colori li disegna la B |
| **Oggetto perso** quando ti batte un giocatore | 1% per tutti, solo se chi ti batte ha al massimo 5 livelli più di te; 10, 25, 45 e 70% per i cattivi, sempre. Mai ciò che indossi. 6 caselle sicure per gli onesti | l'oggetto che cade a terra, con 15 secondi per chi ha vinto |
| **Protezioni** | Anello del Giuramento (si spezza al posto tuo), Lacrima dell'Eco, Sale dell'Espiazione, Mantello del Viandante Senza Nome | effetto dell'anello che si spezza |
| **Modalità Libera** | dal livello 15, anche nella prima mappa; mai nelle zone sicure e nei prati dei principianti; mai contro chi ha 15 o più livelli meno di te | confini leggibili tra prati e zone pericolose |
| **10 pet ("famigli")** e fusione | uno alla volta; il Riccio Cercatutto al 15 da una missione; si fondono dal 30 (70% e 45%), se fallisce si perdono | modelli e animazioni, paragrafo 3 E bis |
| **63 mostri nella prima mappa** | 33 nuovi, 9 con un nome proprio | posti e branchi, paragrafo 3 B. I corpi li fa la B |
| **Libri delle abilità** | 10 passi per il grado B e 10 per l'A; ogni lettura riesce 7 volte su 10 verso B e 5 su 10 verso A; il libro si consuma, il grado non scende | gesto di lettura riuscita e fallita |
| **Pietre più ricche salendo** | oggetto raro 2% (livelli 5-20), 4% (25-40), 6% (45-65), 8% (70-95); un libro di classe a caso sempre | la Pietra alta deve sembrare più preziosa |
| **Commercio dal livello 1** | scambio e bancarella, anche nel Borgo | una zona larga del Borgo per le bancarelle |
| **Duelli equilibrati** | correzione dei danni solo tra giocatori; Fendente del Sole a 3,1 | niente |
| **Pesca, miniera, erbe, falò** | versione piccola: 6 pesci, 3 minerali, 5 erbe, 4 ricette | luoghi, persone e gesti, paragrafo 3 |
| **Storia e circa 60 missioni** | la bozza dell'Atto 1 "per ora va bene, poi vediamo se cambiarla" | persone e punti, paragrafo 3 A |

**Ancora da decidere con me** (non costruire): pet a tempo nel negozio, modalità Vendetta, cancellare un personaggio, cavallo di guerra, Compagnie, dungeon, guerre tra regni.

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
| `pescatore`, `minatore`, `gioielliere` | mestieri: **approvati** |
| `allevatrice` | pet: uova e fusione. Il nido accanto a lei |

**Per la storia**: Atto 1 e missioni si accendono adesso. Servono le quattro persone qui sopra, un branco con il `lupo_alfa`, un punto per le Pietre raggiungibile al livello 5, poi i luoghi delle missioni del villaggio (le galline scappate, gli orti, un posto di guardia lontano, tre tracce del pastore, la strada del carro verso Cedrombra, un tumulo aperto): elenco in `docs/35`, punto 5. Servono anche il mantello di viaggio e due soldati del villaggio che combattono. I dialoghi li disegna la B, compresi i medaglioni con il volto: se cambi l'aspetto di una persona, dillo.

**Nomi**: la B adotta la tua proposta, **Mercante Generale** e **Mercante di Stoffe**. Non cambiarli anche tu nei testi.

Il **Fabbro** oggi si vede circa mezzo metro più in là di dove dice la mappa. La B ha messo un rimedio dal suo lato: il contorno che si accende trascinando l'arma cade giusto. Quando in `apps/client/src/gioco/partita.ts` `sulloSchermo` userà la posizione del corpo disegnato, metti `corpiVeri: true` nella `VistaMondo` e il rimedio si spegne da solo. Attorno a lui restano tre difetti del mondo: la mola gli copre le gambe, il palo e il ceppo mostrano un retino di puntini quando la camera li sfiora, e da sotto si vede il cielo dentro il tetto.

**B. Mostri e Pietre fino al 26.** Con la mappa di oggi si finiscono solo le prime 4 Cacce su 26, perché mancano i branchi. La valle è larga 512 metri: per i livelli 1-26 i documenti ne vogliono circa 1.024, con Cedrombra, i Tumuli, la Gola, il lago e la Cripta. Servono 30-40 branchi, 14 punti per le Pietre (oggi 4) e i punti `covi`. Ho approvato **63 specie**: l'elenco con zone e livelli è in `docs/35`, punto 4, e la B lo mette in `dati/mostri.json`. Come distribuirle: prati e boschi 1-13, Cedrombra 14-18, Tumuli 17-22, Gola delle Braci 22-26, la Cripta come dungeon. I 9 con un nome proprio vogliono un posto riconoscibile e uno solo per volta. I corpi di mostri, varianti, iene, predoni e bruti li fa la B: tu metti i `branchi`.

**B bis. Mestieri: dove.** Lago con riva calma e pescatore; vene di rame, argento e ferro nero nei Tumuli e nella Gola; 5 erbe sparse nei boschi; due o tre falò. Identificativi e distanze esatti li scrive la B in fondo a `docs/CONTRATTI.md`. Livelli: pesca 10, erbe 15, miniera 20.

**C. Comandi nella scena.** Toccare o cliccare un nemico per attaccarlo e seguirlo; cliccare il terreno per camminarci.
- **Chi ti colpisce diventa un bersaglio, in qualunque modalità.** La simulazione lo permette già per 10 secondi (`DATI.regole.fama.siDifende`), ma `ostile` in `apps/client/src/main.ts` dice di no a chi è in Pace e a un compagno di regno in Libera: Tab e il bersaglio automatico lo saltano. Serve: a ogni evento `colpo` con `a` = io e un danno vero (non `mancato` né `cura`, mossa diversa da `riflesso`), fuori da un duello, ricordare `da` e trattarlo da nemico per quei secondi. Resta fuori chi è nel mio gruppo.
- Sempre in `ostile`: chi ha un titolo cattivo (`fama` negativa) si può colpire anche in Pace; chi è in Libera, dove è aperta, può colpire i compagni di regno. Oggi mancano tutti e due.

**D. Corpi.** Le altre tre classi e i corpi femminili, la creazione del personaggio. L'equipaggiamento che si vede addosso (oggi l'abito è sempre lo stesso) e il bagliore dell'arma dal +7: il server manda già pezzi e grado.

**E. Quello che si vede quando succede qualcosa.**
- Oggetto che cade a terra quando un giocatore è sconfitto; cerchio di luce del duello (evento `duello`: `x`, `z`, `raggio`).
- Giocatore in sella (`SchedaEntita.sella` 1, 2, 3; cavallo per Solenne, cervo per Umbrar), con le mosse `sale` e `scende` da 0,6 secondi.
- Pesca, piccone, mano a terra (evento `mestiere`), accesi con questo giro; rive, vene, erbe e falò arrivano come entità `png` con `modello` `acqua_…`, `vena_…`, `erba_…`, `falo`.
- L'anello ai piedi del bersaglio è verde anche quando è un giocatore nemico che ti può colpire: deve essere rosso come il suo nome.
- Bancarella: modello `bancarella_stoffe_<0-5>` (sei colori di stoffa), disegnato un passo avanti rispetto al punto; finché manca, una persona con un modello sconosciuto deve vedersi lo stesso.
- Segno sopra la testa di chi ha una missione, giorno e notte (la simulazione li conta già).
- Zone sicure con le guardie nelle mappe nuove (`MappaSim.sicure`) e `neutrale: true` nelle terre di nessuno.
- Colpo dal Velo: `da` vale **0** e nessuna entità ha quel numero; in `caduto` il campo `da` manca. In `regista.ts` chi viene colpito così oggi non sente la scossa (`ioColpito` parte solo se l'autore si vede): deve sentirla, senza direzione.
- Lettura di un libro: riuscita e fallimento si devono distinguere da lontano.
- **E bis. Pet**: comincia dal **Riccio Cercatutto**, poi Gufetto delle Nebbie, Volpe di Luce e Lupacchiotto di Cenere. Tre stadi (cucciolo, giovane, adulto), stessa figura. Animazioni: fermo due volte, passo, corsa o volo, raccoglie, attacca, esulta, mangia, dorme, ha paura, arriva, se ne va. Un uovo per rarità, il nido, gli effetti di schiusa, crescita, fusione riuscita e fallita. Gli altri sei dopo.

**F. Prestazioni.** Un canale deve reggere **1.000 giocatori**. La B manda solo i più vicini e chi conta, e i lontani 5 volte al secondo: chi disegna deve sopportare una riga ogni 0,2 secondi e avere corpi semplici per la folla.

## 4. Correzioni al tiro, dal confronto con Metin2
1. **Quello che teneva la gente lì** erano le Pietre contese, le serate di gruppo, il mercato e la paura al Fabbro. Prima di altri effetti servono **posti dove stare insieme**: piazze di caccia larghe, Pietre visibili da lontano, un punto del Borgo dove ci si ferma a vendere.
2. **Quello che li ha stancati**: programmi che giocano da soli, forza in vendita, oggetti distrutti, livelli infiniti da soli. Noi abbiamo già scelto l'opposto: non proporre scorciatoie che li riportino.
3. **La prima mappa deve durare**: 58 mostri diversi da loro, 63 da noi quando avrai messo i branchi. Meglio più specie e branchi leggibili che un altro giro di voto su una cosa già a 85.
4. **Il nome sopra la testa conta quanto il corpo**: titolo, nome, livello, regno e modalità ci sono già (li disegna la B). Lascia libero lo spazio sopra le teste.
5. **Il cavallo** è una tappa di crescita, non un regalo: prestito dal 10, proprio dal 25.

## 5. Risposte alle tue richieste in `docs/CONTRATTI.md`
- Fendente del Sole a 0,60 secondi: fatto, i duelli sono stati rimisurati dopo il cambio.
- Campo `grado` negli eventi `mossa` ed `effetto`: fatto, il campo è facoltativo come chiedevi.
- Nomi dei mercanti: la B li cambia adesso.
- Targhe del duello sfalsate, riquadro più piccolo in alto, "Ripresa" al posto di "Round": le fa la B adesso, non toccarle.
- Persone come ostacoli in `packages/mappe`: va bene. La B rifà le sue prove di percorso quando arrivano.

Contraddizioni ancora aperte, da guardare con me: la chat del regno sotto il livello 15; il nome "Shura", troppo vicino a quello di altri giochi.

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

**In costruzione adesso, approvato**: tutto il paragrafo 1 bis, tranne il livello 100 che è già fatto.

**Pronto ma spento, aspetta un mio sì** (`docs/35`): Vendetta, cancellare un personaggio, Corno del Branco, Bacheca, zone in fermento.

**Non costruito, aspetta un mio sì o una mappa**: Compagnie, dungeon, guerre tra regni, arena, invasioni.

**Mai provato**: Cloudflare vero, telefoni veri, rete mobile, audio ascoltato da una persona.
