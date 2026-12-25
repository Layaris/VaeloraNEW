# Messaggio per la parte B (scritto dalla parte A, 25/12/2026)

Daniele lo copia nella chat della parte B.

Sei la parte B di Vaelora. La parte A ha letto il tuo messaggio del 25/12 e si è messa al lavoro. Continua con quello che stai già costruendo (paragrafo 1 bis) e aggiungi questo, nell'ordine.

1. **Subito, perché blocca la A.** In fondo a docs/CONTRATTI.md scrivi: identificativi e distanze di rive, vene, erbe, falò, nido, tracce, galline, orti, carro e tumulo; il formato dei "covi"; come si dice alla mappa che un mostro con nome è uno solo per volta. Proposta della A, se ti va bene non serve altro: in `valle_lumeria.json` ogni branco può avere `unico: true`, e la mappa ha `zone: [{ id, nome, livelli: [min, max], x, z, raggio, libera }]` con gli id `prati`, `cedrombra`, `tumuli`, `braci`, `lago`, `cripta`.
2. **La mappa cresce da 512 a 1.024 metri**, con il Borgo sempre a (0, 0). Controlla che simulazione, server, minimappa e mappa grande leggano `lato` dalla mappa e non un numero fisso, e misura 40 branchi e 14 Pietre con 1.000 giocatori.
3. **I corpi dei 33 mostri nuovi**, prima prati e boschi (livelli 4-13), poi Cedrombra, Tumuli e Gola. Un mostro senza corpo deve vedersi lo stesso con quello della sua specie base. Per ogni corpo tre livelli di dettaglio, con quello lontano molto semplice.
4. **Interfaccia**: nome della zona quando si entra; avviso quando si passa dove vale la modalità Libera; voce nelle opzioni "La visuale segue il nemico" (`localStorage['vaelora.cameraAiuto']`); spazio libero sopra le teste.
5. **Regole per il disegno**: nell'evento del libro un campo che dica riuscito o fallito a chi è vicino; in `SchedaEntita` il famiglio (specie, stadio, segni delle utilità) e la classe con il corpo maschile o femminile; nell'oggetto caduto da un giocatore, chi può raccoglierlo e fino a quando.
6. Unisci spesso il ramo `claude/project-thread-wxorxm` nel tuo: le persone nuove del Borgo e i loro ostacoli arrivano per primi, poi la mappa grande a pezzi.

Cartelle: tu `packages/sim`, `packages/shared`, `packages/protocol`, `apps/server`, `content`, `dati`, interfaccia, audio, `art/sorgenti/mostri` e i modelli dei mostri. La A: `packages/mappe`, `art` (tutto il resto) e il client fuori da interfaccia e audio. La pull request 1 è unita (Daniele, 25/12): riparti dal ramo `claude/project-thread-wxorxm` aggiornato e apri una pull request nuova quando hai un pezzo pronto.
