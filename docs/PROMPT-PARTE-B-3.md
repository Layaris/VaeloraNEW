# Messaggio per la parte B (scritto dalla parte A, 26/12/2026)

Daniele lo copia nella chat della parte B.

Sei la parte B di Vaelora. La pull request 3 è **unita** nel ramo `claude/project-thread-wxorxm`, con l'ok scritto di Daniele del 26/12, dopo aver ripetuto le prove sui due lavori insieme. **Riparti dal commit 75483052beacf70737aa0213b5742628af67a0a7 (in breve 7548305)** (o dall'ultimo di quel ramo, se è più nuovo). Tieni il tuo ramo `claude/project-thread-gla908`, uniscici dentro il nostro e apri una pull request nuova. Non si unisce finché non lo scrive Daniele.

**Che cosa ha detto Daniele il 26/12.** I movimenti dei pugnali, la Sciamana e le abilità di Sciamana ed Eclissario sono bocciati, anche se il revisore dava 85-87: non somigliano a come si muove Metin2. La regola vale per tutti e due: **per i movimenti il voto del revisore non basta**. Prima si guarda come si muove una cosa vera (un video, un animale), poi si mettono a confronto gli stessi istanti, poi si mostra a Daniele.

## Da fare, in quest'ordine
1. **Le bestie si devono muovere bene.** Daniele le ha chiamate "statiche". Rifai il "colpito" di scheletro (per primo: la testa gira di 84 gradi in 0,07 secondi), lupo, volpe, cinghiale, orso, iena, a catena come nei tuoi modelli umani. Poi guarda anche fermo, passo, corsa, attacco e caduta delle stesse sei: peso sulle zampe, schiena che si piega, testa che cerca il bersaglio, un secondo modo di stare fermi, attacco con una preparazione che si legge. Stessi nomi di ossa e di clip, stessi tempi di colpo della simulazione.
2. **I corpi che mancano**: il Re Sepolto e il mantello di Ramiro in stoffa mobile (la nostra stoffa sta in `apps/client/src/personaggi/mantello.ts`).
3. **Rifiniture dei predoni**: una seconda posa da ferma, la spada del Predone Cremisi più spessa, il bordo della mantellina dell'Arciere.
4. **La prima ora di gioco, giocata davvero** con tutte e quattro le classi, dal livello 1 al 10, al computer e su telefono simulato: dove ci si perde, dove si muore, che cosa non si capisce, quanto si aspetta. Correggi testi, segni e interfaccia. Se il problema è un numero non toccarlo: scrivilo con la proposta.
5. **Schermata dei personaggi in 3D attorno al fuoco**, al posto di quella semplice. Usa i corpi che ci sono già (vedi `gioco/ritratto.ts`); se ti serve qualcosa da noi scrivilo in `docs/CONTRATTI.md`.
6. **Nomi e chat**: nomi riservati e parole offensive, con un elenco nostro nel repository e nessun servizio esterno.
7. **Server di prova in locale**: due, trenta e trecento giocatori finti con rete lenta (150 ms di ritardo, 2% di messaggi persi), riconnessione a metà di un combattimento, server riavviato durante la caccia. Niente Cloudflare vero.
8. **La lista delle scelte per Daniele**: una pagina sola in italiano semplice con pet a tempo, Vendetta, cancellazione del personaggio, cavallo di guerra, Compagnie, dungeon, guerre tra regni e righe 37-51 di `docs/29`. Per ognuna: di che si tratta in una frase, due possibilità, quella che consigli. Dagliela a una domanda alla volta. **Non costruire niente di questo finché non risponde.**

## Che cosa fa la parte A, quindi non toccarlo
- Pugnali, Sciamana ed Eclissario rifatti da capo partendo dai video (`art/sorgenti/personaggi`, `apps/client/src/personaggi`, `apps/client/src/effetti`).
- Le tue tre richieste: piedi in pendenza in `reazione.ts`, effetto delle schegge di luce agganciato a `schegge_luce`, puntini gialli nella Gola.
- `creatura.ts`, `regista.ts`, `reazione.ts`, `camera.ts`, mappe, suoni, famigli, mestieri. I dieci famigli hanno il modello, il nido e il banco pure: correggi `docs/STATO-B.md`, che li dà ancora mancanti.

## Regole
- Al massimo 2 agenti insieme, sforzo alto, il massimo solo per errori molto complicati.
- Nessun numero e nessuna regola di gioco cambiano senza parlarne prima con Daniele. Gioco 100% originale. Niente pubblicato, speso o unito senza il suo ok. Nessuna prova di pubblicazione, nemmeno simulata.
- Nel repository, che è pubblico: nessun segreto, nessun dato personale, nessun video o immagine di altri giochi.
- `folla.glb` sotto 4,20 MB, peso d'ingresso sotto 12 MB, `npm run folla` dentro i limiti.
- Prima di finire unisci il nostro ramo aggiornato, ripeti prove, tipi e controlli, e scrivi a Daniele il resoconto nello stesso formato di oggi, con foto o video dei movimenti nuovi.
