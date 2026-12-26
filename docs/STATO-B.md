# Stato della parte B (regole, mostri, oggetti, server, interfaccia, audio)

Aggiornato il 24/12/2026. Il ramo è `claude/project-thread-gla908`, partito da `claude/project-thread-wxorxm`. Niente è pubblicato e niente è unito.

## Fatto e provato
| Pezzo | Che cosa funziona | Prova |
|---|---|---|
| Formule e combattimento | formule uguali a `strumenti/formule.mjs`; attacco base a più colpi, schivata, 44 abilità, 80 varianti, reazioni tra classi, controlli, livelli, riposo, cambio Via dal 30 | `npx vitest run packages/shared packages/sim/src/combattimento` |
| Mondo vivo | corpi che non si attraversano (GR4), mostri con turni e ritorno a casa, gruppo fino a 8 con ruoli e catena, 19 Pietre con la loro legge, Pietra d'Oro e Muta, Covi e mostri speciali | `npx vitest run packages/sim/src/mostri packages/sim/src/pietre packages/sim/src/gruppo packages/sim/src/prove` |
| Oggetti | 444 voci di catalogo, borsa, bottino, Fabbro (mai oltre -1), botteghe, magazzino, dado, Rinnovo | `npx vitest run packages/sim/src/oggetti` |
| Tra giocatori | scambio diretto, duello con scommessa in tre round, modalità Pace, Regno e Libera, titoli | `npx vitest run packages/sim/src/oggetti packages/sim/src/combattimento` |
| Mestieri | pesca, vene, erbe, cucina, attrezzi, raffinazione, Anello del Giuramento dal Gioielliere e tesori rari dalla pesca. **Accesi il 25/12**, con finestre, 25 icone e 12 modelli nostri. **Nella valle vera dal 25/12**: vene ed erbe si vedono e si raccolgono, le vene sono segnate sulla carta, ogni modello ha la versione leggera da lontano, durante la prova di mano restano solo vita, cerchio e "Smetti", e la prova della Via si combatte dentro il Borgo solo tra chi la fa e la sua Ombra. Manca dalla parte A: la versione da lontano in `cose.ts` e gli attrezzi in mano (docs/CONTRATTI.md, "Mestieri nella valle vera") | `npx vitest run packages/sim/src/mestieri`, `node apps/client/prove-b/mestieri.prova.mjs` (195 su 195), `node apps/client/prove-b/modelli.prova.mjs` (46 su 46) |
| Cavalcatura | prestito dal 10, propria dal 25, fischio, finestra dello Stalliere (la persona manca sulla mappa) | `npx vitest run packages/sim/src/cavalcatura`, `node apps/client/prove-b/sella.prova.mjs` |
| Ricerche del Saggio | un oggetto per consegna, tre al giorno, bonus per sempre; seconda pagina nella finestra del Saggio (la persona manca sulla mappa) | `npx vitest run packages/sim/src/ricerche`, `node apps/client/prove-b/ricerche.prova.mjs` |
| Tempesta di Pietre | sabato e domenica alle 17 italiane, una Pietra ogni 20 secondi per 30 minuti. Se nessuno le rompe, nella Valle ne stanno circa 30 e poi si aspetta | `npx vitest run packages/sim/src/pietre` |
| Zone in fermento | due per mappa, cambiano ogni due ore. **Spente**: manca a che cosa va il 15% | `npx vitest run packages/sim/src/mondo` |
| Gioco da soli | la simulazione gira in un Web Worker e salva nel dispositivo ogni 5 secondi e subito dopo ogni gesto riuscito | `node tools/b/prova-insieme.mjs` (38 su 38 su computer e telefono finto), `node tools/b/prova-bottega.mjs` |
| Server | una stanza per zona e una per conto, solo in locale con `wrangler dev`; rientro, cambio canale, gruppo che resta | `npm run prova -w @vaelora/server`, `node apps/server/prove/rientro-gruppo.mjs`, `node tools/b/prova-due.mjs`; la partita a due nella valle nuova (si vedono, scambio, uovo, caduta e ritorno, schede salvate): `node tools/b/prova-valle.mjs <cartella> 8797 3d`. In locale il primo di un canale entra in 0,7-0,8 secondi, gli altri in meno di 0,15 |
| Accesso e conto | solo in locale: e-mail finta con codice, ospite 30 giorni, codice di recupero, dispositivi, nomi unici, limiti per indirizzo, registro dei movimenti, magazzino del conto, segnala e "non leggere più", pulsante dei canali con quanti ci giocano | `npm run prova:accesso -w @vaelora/server`, `node apps/client/prove-b/accesso.prova.mjs` (52 su 52, computer e telefono finto) |
| Famigli | dieci specie, uno alla volta; raccolta, segnalazioni, esperienza, Aurei, difesa, danno; tre stadi; uova con garanzia; fusione che può fallire; spenti contro i giocatori; finestra con ritratti e uova nostri | `npx vitest run packages/sim/src/famigli`, `node apps/client/prove-b/famigli.prova.mjs` (261 su 261) |
| Missioni della prima mappa | storia (Atti 1 e 2), 22 incarichi e 26 cacce: dialoghi, diario a tre linguette, premi, titoli, tracce, scorta, duello con l'ombra, soldati che aiutano. **Accese il 25/12**; quelle senza luogo restano nascoste e si aprono da sole | `npx vitest run packages/sim/src/missioni`, `node apps/client/prove-b/storia.prova.mjs` (205 su 205 e 3 su 3), `incarichi.prova.mjs` (143 su 143), `avvisi.prova.mjs` (12 su 12) |
| Folla | nessun limite di giocatori per canale; chi colpisce o è colpito si vede sempre. Mille che si combattono in 12 m: 35-39 ms di media sui 50 di ogni passo, con picchi di mezzo secondo più alti (docs/21.16). Mappa finta da 1.024 metri con 40 branchi, 14 Pietre e mille persone a caccia (25/12, macchina divisa con altri): 14-16 ms di media, 25-28 al 99°, meno dei 16-17 della mappa di oggi con mille persone sparse. **Valle vera da 1.024 metri** (25/12, 60 branchi, 14 Pietre, circa 830 mostri, mille persone sparse a caccia): 22-30 ms di media e 35-41 al 99° con la macchina molto carica; nello stesso momento la valle vecchia da 512 ne prendeva 30-31 e 40-43, quindi costa come prima. A macchina libera va rimisurata. Mille in 12 metri restano sopra il traguardo (74-92 ms). Quasi un quinto del passo va nel calcolo dell'altezza del terreno. Un canale con una persona sola ha ora 480 entità invece di 45: circa 0,04 ms a passo. **Apertura del programma del server** (25/12): la valle nuova faceva nascere tutte le piante appena il file si apriva, 1,8 secondi di calcolo; Cloudflare rifiuta un programma che ne chiede più di 1. Ora 0,09 secondi: il server fa nascere solo alberi e massi, uguali uno per uno (`packages/mappe/src/pigra.test.ts`), alla prima stanza che si accende, in circa mezzo secondo. | `packages/sim/src/prove/folla.test.ts`, `veloce.test.ts`, `tools/b/folla.mjs`, `tools/b/impronta-folla.mjs`, `tools/b/giocatori-finti.mjs` |
| Amici e sussurri tra canali | chi gioca in un altro canale si vede tra gli amici, con il canale; i sussurri arrivano; bloccare e togliere valgono da tutti i canali; un'amicizia nuova si salva subito per tutti e due | `apps/server/src/accesso.test.ts`, `apps/server/prove/accesso.mjs` |
| Server sotto assalto | rientri a raffica, lo stesso conto da due dispositivi, gli stessi Aurei e la stessa roba spesi in più posti insieme, messaggi rotti, enormi e a valanga: niente si perde e niente si raddoppia. I limiti di chat, operazioni e segnalazioni sono della persona, non del collegamento: uscire e rientrare non li azzera | `npx vitest run apps/server/src/assalto.test.ts` (`SEMI` e `GIRI` per insistere) |
| Borsa a parte | materiali e cose da consegnare fuori dalle 180 caselle, con la loro linguetta | `npx vitest run packages/sim/src/oggetti`, `node apps/client/prove-b/materiali.prova.mjs` (24 su 24) |
| Vita sociale | menu sugli altri giocatori, equipaggiamento da guardare, amici, sussurri, blocco, richieste degli altri, fumetti | `npx vitest run packages/sim/src/sociale`, `node apps/client/prove-b/sociale.prova.mjs` (145 su 145) |
| Onore, oggetto perso, protezioni | onore dai mostri e perdite nuove; un oggetto che cade battuti da un giocatore, con 15 secondi per chi ha vinto; Taschino Cucito, Anello del Giuramento, Lacrima, Sale, Mantello; annunci e rischio nella scheda. **Accesi il 25/12.** Provato contro complici, uscite mentre si muore e server che cade nel mezzo. Sale e Mantello non si trovano ancora (docs/29, 44) | `npx vitest run packages/sim/src/combattimento apps/server/src/perdite.test.ts`, `node apps/client/prove-b/protezioni.prova.mjs` (126 su 126) |
| Libera e zone | dal 15 anche nella prima mappa, mai in zone sicure e prati, divario di 15 livelli; nome della zona e avvisi quando si entra | `npx vitest run packages/sim/src/combattimento/fama.test.ts`, `node apps/client/prove-b/zone.prova.mjs` (67 su 67) |
| Un regno solo | si parte da Solenne senza sceglierlo; il server rifiuta gli altri; "Regno" non si mostra e si parte in Pace | `npx vitest run apps/server/src/stanza.test.ts`, `node apps/client/prove-b/accesso.prova.mjs` (100 su 100) |
| Aiutarsi | rialzare un compagno, Lacrima dell'Eco, cercare compagni, il capo che chiama tutti a sé | `npx vitest run packages/sim/src/giocatore packages/sim/src/gruppo`, `node apps/client/prove-b/caduta.prova.mjs`, `cerca.prova.mjs` |
| Frammenti d'Eco | si mettono nelle caselle, si fondono tre in uno, si ripara la casella incrinata; toglierli è spento | `npx vitest run packages/sim/src/oggetti`, `node apps/client/prove-b/echi.prova.mjs` |
| Comodità | barra veloce su due pagine, pozioni da sole, dividere una pila, riprendere i punti abilità, mostrare in chat, sei segnalibri per mappa, camminare piano | `node apps/client/prove-b/veloce.prova.mjs`, `maestro.prova.mjs`, `mostra.prova.mjs`, `segnalibri.prova.mjs`, `gesti.prova.mjs` |
| Libri che possono fallire | 10 passi per grado; una lettura riesce 7 volte su 10 verso B e 5 verso A, il libro va sempre, i passi non scendono. La finestra lo dice prima e mostra com'è andata | `npx vitest run packages/sim/src/oggetti/usa.test.ts`, `node apps/client/prove-b/libro.prova.mjs` (106 su 106) |
| Bottino delle Pietre a scaglioni | rari, Cuori, schegge, grado del Frammento e Pietra del Ricordo crescono al 25, 45 e 70 | `npx vitest run packages/sim/src/oggetti`, `node strumenti/bilanciamento.mjs` |
| Gesti | sedersi, salutare, e in due ballo, abbraccio, sfida. Il movimento del corpo manca (parte A): per ora si legge in chat | `npx vitest run packages/sim/src/sociale`, `node apps/client/prove-b/gesti.prova.mjs` |
| Segno sopra chi ha una missione | pergamena oro, azzurra o grigia, anche su minimappa e mappa. Nella mappa manca il Capitano della Guardia | `node apps/client/prove-b/segno.prova.mjs` |
| Pronti ma **spenti** | Bacheca del Borgo e Corno del Branco: mancano incarichi e numeri (`docs/35`, punto 27) | `npx vitest run packages/sim/src/missioni packages/sim/src/oggetti/corno.test.ts` |
| Pronti ma **spenti**, da approvare | modalità Vendetta (10 minuti) e cancellazione del personaggio (7 giorni, codice via e-mail, si può annullare) | `npx vitest run packages/sim/src/combattimento apps/server`, `node apps/client/prove-b/cancella.prova.mjs` (46 su 46) |
| Nomi sopra la testa | tutti, solo i vicini, solo il bersaglio; con Y premuto si vedono tutti | `node apps/client/prove-b/nomi.prova.mjs` (54 su 54) |
| Nomi e parole | un filtro solo con elenchi nostri (`dati/parole-offensive.json`, `dati/nomi-riservati.json`): rifiuta i nomi nuovi, copre con asterischi chat, cartelli e annunci; decide il server | `npx vitest run packages/shared` |
| Prova di carico | 2, 30 e 300 giocatori finti in locale con 150 ms e 2% di perdite, linee tagliate, telefoni spenti, server ucciso: 51 controlli su 51. Corretti gruppi persi e personaggi rimasti nel mondo. Mai provati: Cloudflare vero, 24 ore di fila, combattimenti tra giocatori con rete lenta. Da scegliere: un secondo (docs/21.16) o un minuto (docs/31) di caccia persa | `node tools/b/prova-carico.mjs` |
| Scheletro e Re Sepolto | scheletro (14 specie): mosse rifatte a catena. Re Sepolto (`re_scheletro`): corpo in tre livelli e mosse. I movimenti li giudica Daniele | `npx vitest run apps/client/src/mostri packages/sim/src/mostri` |
| Prima ora | giocata con le quattro classi su computer e telefono simulato; al livello 10 in 66-75 minuti. Corretti: strada automatica, riquadro delle missioni, Fabbro, primi comandi, levetta, avvisi delle Pietre, chi ti ha battuto. Nel browser fino al livello 4, dal 5 al 10 solo simulazione accelerata. Proposte: docs/29, righe 52-55 | `node tools/b/prima-ora.mjs`, `node tools/b/prima-ora-veloce.mjs` |
| Ramiro e pose dei predoni | mantello di stoffa calcolata dentro le mosse; predoni e bruti con più gesti da fermi, diversi tra gemelli; sciabola più spessa; collo dell'Arciere chiuso. Resta la piega del cappuccio da vicino | `npx vitest run apps/client/src/mostri` |
| Scelta dei personaggi attorno al fuoco | 3D, personaggi veri, da 0 a 5, computer e telefono, tastiera; se il 3D non va torna l'elenco semplice (`?fuoco=0`). Aperti: in rete si scaricano 12,75 MB con un personaggio e 17,6 con cinque (12,2 già senza il fuoco; `npm run peso` misura solo il gioco locale); mai provata su telefoni e schede video vere | `node apps/client/prove-b/fuoco.prova.mjs` (64 su 64) |
| Bancarella | dal livello 1, anche nel Borgo in due spiazzi segnati sulla mappa (la finestra ci porta). Si apre con cartello, colore e prezzi, resta 24 ore anche da scollegati, gli altri comprano, tassa del 5%. Sul server: venditore, compratore e banco si scrivono insieme; regge canale spento, padrone in un altro canale e zone che cadono a metà. Chi ha bloccato il padrone non legge il cartello; tra gli amici "bancarella aperta" si vede da tutti i canali | `npx vitest run packages/sim/src/bancarella apps/server/src/bancarelle.test.ts`, `npm run prova:mercato -w @vaelora/server` (14 su 14), `node apps/client/prove-b/bancarella.prova.mjs` |
| Cerca al mercato | filtri per oggetto, tipo, livello, grado, Incisioni e prezzo, prezzo medio di 7 giorni, compera da lontano con il 2% in più. Archivio unico di tutti i canali | le stesse prove del server, `node apps/client/prove-b/mercato.prova.mjs` (214 su 214) |
| Audio | 345 varianti e due musiche a strati, tutto sintetizzato | caricamento e avvio provati; **nessuno di noi può ascoltarlo** |
| Unione con la parte A | il ramo base della sera del 24/12 è già unito nel nostro; il gioco parte con Borgo, Guerriero e interfaccia insieme | tipi puliti; 929 prove passate e 1 saltata; controlli puliti; `npm run costruisci` riesce |

## Grafica: voti del revisore
Soglia per mostrare un pezzo a Daniele: **85 su 100** (sua scelta, 24/12, 11:58 UTC: "si manda a 85 ogni cosa va e poi ti dico"); poi decide lui se correggere ancora.

| Pezzo | Primo voto | Ora | Stato |
|---|---|---|---|
| Interfaccia | 69 | 87 | mandata, aspetta il suo parere |
| Icone degli oggetti (142) | 82 | 88 | mandate, aspettano il suo parere |
| Lupo, Orso, Cinghiale, Volpe | 64, 78, 70, 83,5 | 85,3 | mandati; voto su modello e pose, non sui video |
| Scheletro (Ossuto Errante) | 62 | 85,3 | mandato, al quinto giro |
| Fondo della fucina | 80 | 87 | mandato |
| Maestro delle Vie e Saggio | 70 | 86 | mandati |
| Nomi, grado e modalità (gioco 3D) | 76 | 87 | mandati, aspettano il suo parere |
| Cacce e arma sul Fabbro (gioco 3D) | 81 e 78 | 89 | mandati, aspettano il suo parere |
| Archi | 82 | 88 | mandati |
| Ingresso e creazione del personaggio | - | 87 | mandato |
| Amici, menu e fumetti | - | 88 | mandati |
| Bancarella | - | 88 | mandata |
| Storia: dialogo e finestra Missioni | 82 | 88 | accesa il 25/12; incarichi e Atto 2 aspettano il voto del revisore |
| Cerca al mercato | - | 87 | mandata |
| Icone delle Ricerche | - | 87 | mandate |
| Tutto insieme nel gioco vero | 81 | 86 | mandato un video di 10 secondi; voto sui fotogrammi |

**33 mostri nuovi della prima mappa (25/12)**: dati, nomi, comportamenti e prove fatti (`packages/sim/src/mostri/specie.test.ts`). Corpi: pronti 20 (lupo, volpe, cinghiale, orso, scheletro con pezzi propri, tre livelli di dettaglio; si rifanno con `art/sorgenti/mostri/varianti.mjs` e `varianti.py`), terzo voto 86,5 con 19 approvati; iene 85,5 (Cinerea e Morso di Brace approvate). Le correzioni chieste sono fatte e aspettano il voto, come predoni e bruti (corpi `predone`, `predona`, `bruto`, si rifanno con `umani.py` e `moto_umani.py`). Oltre il tetto di 25.000 triangoli da vicino: Cinghiale di Fango 25.957, Vecchio Grugno 25.845, Lupo Smagrito 25.643, Orecchio Mozzo 25.633, Lupo dalla Criniera Rossa 25.523, Volpe Nerofumo 25.640. Sulla mappa non c'è ancora nessun branco: tabella in `docs/PROMPT-PARTE-A.md`, 3 B.

Le varianti dei mostri (Famelico, Glaciale, Zannuto, Arciere, Guardiano e le altre) non hanno un voto. Dal livello 60 le icone riusano i disegni del 52.

## Misure
- Livello 5 in 12,5–14 minuti di caccia (la curva ne prevede 14,3). Combattimento al livello 5: 1,78 s contro 1,80 previsti.
- Simulazione con 100 giocatori: 0,66 ms medi a passo (il passo dura 50 ms). Mille giocatori: tabella in docs/21.16. Reggono sparsi, a caccia e anche a combattersi tutti insieme in 12 metri (35-39 ms di media sui 50), tranne nel mezzo secondo in cui tutti usano le abilità insieme (90-130 ms). Su Cloudflare vero non è mai stato provato. Consumo e costi stimati su Cloudflare: docs/31.
- Rete per giocatore a caccia: 3,5–3,8 messaggi/s e 31 B/s in salita, 9,8 messaggi/s e circa 595 B/s in discesa.
- Memoria ferma tra 8,1 e 8,8 MB in una partita simulata di 65 minuti.

## Prove sul gioco unito, 24/12
- La mappa nuova ha spostato gli abitanti: le prove ora leggono i posti dalla mappa e girano attorno alle case (`tools/b/strade.mjs`). Il giocatore finto della simulazione restava fermo contro una casa: ora la aggira.
- Ultimo giro (24/12, notte): partita intera 38 su 38 su computer e telefono finto; al primo giro il giocatore finto era caduto prima del livello 2. Due giocatori sullo stesso server 14 su 14.
- Un giro precedente: la partita intera sul telefono finto è riuscita al secondo giro (35 su 35). Al primo (30 su 35) il giocatore finto è stato sconfitto prima del livello 2 e cinque controlli sono saltati: al livello 1 si può ancora essere sconfitti dalle volpi.
- Partita simulata di 30 minuti da solo: 399 mostri, livello 6, una sconfitta.
- **Armi (25/12)**: Sciamana con campana e ventaglio, Eclissario con la sola spada, icone nuove, salvataggi convertiti da soli. Le cadute restano uguali per tutti (la spada pesa 2 su 20 e ora serve a tre classi). **Pugnali e spada del Ninja: accesi il 25/12** con la regola di Daniele delle 08:32 UTC (pugnali 2,5 colpi al secondo e abilità +12%, spada 1,8 e colpo +50%; caccia entro il 5%, duelli 49-54): `docs/35`, punto 29. Mancano le mosse della parte A: con la spada si vedono ancora i pugnali.
- **Magia bianca dell'Eclissario (25/12, approvata 08:30 UTC)**: Via dell'Ombra e Via della Luce, abilità, frasi, titoli e icone nuovi in italiano e inglese; numeri uguali a prima. Mancano gli effetti di luce della parte A (colori in `docs/CONTRATTI.md`).
- **Mischia da 1.000 persone in 12 metri, dove va il tempo (25/12, 10:00 UTC)**: 70 ms in media con il computer carico (passo 54, codifica 17; il traguardo è 25), con 132.000 colpi al secondo. `mappa.altezza` qui non pesa niente: si chiede solo per chi cammina, e nella mischia si sta fermi. Il tempo è diviso tra i colpi (circa un quarto) e il dire a ognuno che cosa vede (circa un quarto), senza una voce sola da togliere: per scendere davvero servono meno persone prese da un colpo o meno persone per canale, cioè una regola.
- **Mischia da 1.000, altre misure (25/12, 11:12 UTC, solo tempo di calcolo)**: a caccia 14 ms a passo; tutti contro tutti in 30 metri 35, in 20 metri 41, in 12 metri 62; con 300 persone in 12 metri 8. Il passo dura 50 ms: solo il mucchio estremo (mille persone che si colpiscono dentro 12 metri) rallenta il gioco, di circa un quarto. Il traguardo interno di 25 vale per la caccia, non per la mischia.

- **Missioni, ritocchi dopo il voto 87 (25/12)**: la scheda del pezzo in premio sta dentro il dialogo (due righe, un tocco la apre intera) e la X resta libera; titoli, segno del ceppo ed etichette dei segni più leggibili.
- **Carta della Valle (25/12)**: minimappa e mappa grande usano la carta dipinta della parte A, scaricata dopo l'ingresso (291 KB). Il conto che teneva occupato il processore e bloccava il gioco non c'è più: aprire la carta non ferma la pagina e il primo disegno costa 1 ms. Senza immagine si disegna dai dati, pezzo più lungo 4,2 ms. Le prove dell'interfaccia non chiedono più una carta finta.
- **Carta, ritocchi dopo il voto 81 (25/12)**: due cartellini non si coprono mai; a carta intera il Borgo è un segno solo con la missione più urgente e la propria freccia sopra a tutto; da vicino si vedono tetti, portale e steccati nitidi; sul telefono di lato la carta è intera senza scorrere e i pulsanti stanno fuori. **Voto 88**; poi tetti caldi e grandi come nel mondo, "Vai qui" pulsante vero sotto la carta, ogni persona col suo segno sempre toccabile.
- **Segni e telefono (25/12)**: i segni delle missioni e delle cose stanno accanto al nome quando sopra c'è il nome di un altro; il tasto per saltare torna a 10 punti dalla terza abilità; due numeri nati insieme non si coprono. Peso d'ingresso misurato: 9,65-9,93 MB su 12.

## Non fatto
- Arti Supreme, elementi e famiglie, missione per il cambio Via dopo il 30, Pietra Corrotta e Primordiale, Patto del Maestro, passaggio del grado, Risveglio, Incisione unica: a ognuno manca almeno un numero o una regola, con la proposta in `docs/35` al punto 23. Le Incisioni senza effetto non escono (`NON_ANCORA` in `packages/shared/src/catalogo.ts`).
- Famigli: cibo, carattere, nido da covare (mancano i numeri); uova di Lucertola, Lince e Draghetto (mancano Nido, dungeon e Compagnia); i dieci modelli, il nido accanto all'Allevatrice e il banco della bancarella ci sono già (parte A). Il negozio non si tocca (`docs/35`, 3 bis).
- Ordini d'acquisto e aste: mancano dei numeri (`docs/35`, punto 26).
- Bancarella e mercato: manca il modello 3D. A Porto Franco e nella capitale non c'è ancora una mappa: per ora si apre solo nel Borgo, circa 55 banchi per canale.
- Server: passkey, Google, Apple, e-mail vere, chat dei minori, banco di regia.
- Non provato: Cloudflare vero, telefoni veri, rete mobile.

## Dubbi da decidere (con la proposta)
1. **Equilibrio tra le Vie nei duelli: fatto il 25/12.** Correzione solo tra giocatori in `dati/regole.json`, `pvp.vie`: tutte tra 47,6 e 53,2% ai livelli 15, 30, 50, 75 e 99 (prima da 21 a 71). Tabella in `docs/35`, punto 24. Da decidere solo se toccare le coppie più sbilanciate (Luce batte Scudo 78 a 22).
2. **Tetto del 20% di livello per uccisione**: taglia anche le prime Pietre (782 punti invece di 1.850 al livello 5). Proposta: Pietre escluse dal tetto.
3. **Punti delle Pietre e dei covi nella Valle: fatto.** La valle da 1.024 metri della parte A ha 14 punti Pietra, 48 branchi e 12 mostri unici.
4. **Prezzi delle botteghe, corredo iniziale e bonus d'insieme**: ora stanno in `dati/oggetti.json`, con gli stessi numeri di prima. Restano da approvare.
5. **Quanti se ne vedono nella folla**: proposta 120 (docs/29, n. 29, con le misure a più valori).
6. **Se il server cade** si perdono fino a 60 secondi di caccia (gli oggetti rari e il Fabbro si salvano subito).

## Giro giocato nel browser (25/12, 12:10 UTC)
Computer e telefono: dal villaggio alla Pietra Mistica tutto riuscito. La sola parte della Pietra è stata ripetuta: 16 su 16 su tutti e due. Prima falliva perché la Pietra era caduta a 700 metri e il giocatore automatico aveva solo 120 secondi per arrivarci a piedi; ora il tempo segue la distanza. Interfaccia 192, zone 107, sfere 36, carta 72, mestieri 195: tutte riuscite. Nota di gioco: un Guerriero di livello 17 da solo può morire contro i guardiani di una Pietra di livello 15.

## Chiusura della pull request 2 (25/12, 17:10 UTC)
Serie completa 1.308 su 1.308 alle 16:47 UTC; ripetuta alle 17:10 con gli ultimi lavori della A: 5 prove delle bancarelle fallite perché nell'Ora del Mercante la tassa è metà, ora partono da un'ora fissa e il file passa 19 su 19. Tipi e controlli puliti, versione finale costruita, interfaccia 192 su 192, accesso 100 su 100, giro giocato 56 su 56 sia al computer sia al telefono (prima degli ultimi commit della A). Resta per il giro dopo: predoni e bruti con il corpo nuovo (Esploratore 88 e Bruto 87 già approvati dal revisore, sul ramo locale `lavoro-mostri`), che nel gioco per ora hanno ancora l'aspetto di prima.

## Giro dopo la pull request 2 (25/12, sera)
- **Dalle istruzioni della parte A**: la Via della Luce manda l'evento `schegge_luce` col colpo base; il titolo della zona aspetta la fine del combattimento; Pescatore, Minatore, Gioielliere e Allevatrice aprono la loro finestra con un pulsante; carta nitida ingrandendo sul Borgo; armi di Eclissario e Sciamana in `docs/CONTRATTI.md`.
- **Predoni e bruti: 16 specie con corpi, vestiti, volti e mani propri** (`predone`, `predone_b`, `predona`, `bruto`, `bruto_b`, `gobbo`, tre livelli di dettaglio). Passo, attacco, "colpito" e caduta nuovi, a catena. Sorgenti in `art/sorgenti/mostri/`. Voto del revisore: predoni 86, bruti 86, fluidità 86.
- **Per la parte A**: tabella del "colpito" per specie e richiesta sui piedi in pendenza, in fondo a `docs/CONTRATTI.md`.
- Serie completa: 1.345 su 1.345 (25/12, 23:10 UTC), dopo gli ultimi lavori della parte A. Nel browser tutte riuscite: interfaccia 192, zone 131, incarichi 251, carta 82, accesso 100, storia 216, nomi 54.
- Restano piccoli: spada del Predone Cremisi troppo sottile di taglio, pose da fermi uguali per tutti, bordo della mantellina dell'Arciere da vicino.
- Mancano ancora: il corpo del Re Sepolto, il mantello di Ramiro che si muove con la stoffa.

## Terzo giro, 26/12/2026: bestie e Cripta
- **Bestie, secondo passaggio**: lupo, volpe, cinghiale, orso e iena rifatti in fermo, corsa, attacchi, caduta, morte, secondo fermo e verso. 50 mosse su 50 con le zampe a posto. Aspettano il giudizio di Daniele. Deboli: secondo attacco di orso e cinghiale, passo di volpe e cinghiale.
- **Cripta di Lumeria giocabile** dalla porta al premio, da soli senza server e in gruppo con il server in locale: browser 78 su 78, server con due giocatori tutto giusto (con nemici indeboliti per fare presto: nessuno l'ha ancora giocata intera a mano). Numeri da confermare (docs/29, 57-62), arte provvisoria.
- **Schermata dei personaggi attorno al fuoco**: finita, revisore 87 prima degli ultimi 11 ritocchi. Prove 72 su 72, accesso 100 su 100. Peso con il server vero: 12,47 MB entrando subito (12,27 senza fuoco, quindi già sopra i 12), fino a 22,5 aspettando tutti e cinque. Mai misurata su una scheda video vera.
- **Compagnie, parte semplice**: carta, 4 firme, inviti, gradi, chat, messaggio del giorno, vetrina, stendardo. Server in locale 30 su 30, browser 556 su 556. Revisore: aspetto 88, codice da correggere sul limite delle firme (in corso). Guerre, sala, livelli e depositi: dopo.
