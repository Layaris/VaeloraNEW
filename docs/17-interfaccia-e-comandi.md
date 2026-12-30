# 17. Interfaccia e comandi

La base è l'immagine `riferimenti/daniele/villaggio-concept.png`: cornici di metallo scuro con filo d'oro, fondi neri caldi, icone dipinte e luminose. È elegante, ricca, ma lascia vedere il mondo.

## 17.1 Dov'è ogni cosa (PC)
| Zona | Che cosa c'è |
|---|---|
| Alto a sinistra | ritratto rotondo con livello, vita rossa e mana blu con numeri, potenziamenti attivi sotto; più sotto i riquadri del gruppo |
| Alto al centro | bersaglio selezionato; barra larga del boss |
| Alto a destra | minimappa rotonda con cornice dorata, nome del luogo, canale (CH1), coordinate, + e - |
| Destra | missione seguita (massimo 3), si chiude |
| Basso a sinistra | chat con schede |
| Basso al centro | ruota delle azioni, 6 abilità con numero e grado, pozione rossa e blu con quantità |
| Basso a sinistra | le 4 sfere dell'esperienza, un quarto di livello ciascuna, con la percentuale (sul telefono solo le sfere) |
| Basso a destra | personaggio, gruppo, borsa, missioni, impostazioni |

## 17.2 Telefono
- **Sinistra**: levetta che nasce dove appoggi il pollice. **Destra**: attacco grande (88 px), attorno 5 abilità ad arco (64 px), schivata, pozione; scorrendo su un'abilità si mira. Il resto dello schermo gira la camera.
- Distanza minima 10 px tra pulsanti, zone sicure per tacca e barra di sistema, disposizione spostabile, per mancini, tre grandezze.
- Vita e mana in alto a sinistra piccoli ma leggibili, minimappa a destra, chat ridotta a una riga.
- Finestre a tutta altezza, chiusura con un gesto, massimo una alla volta. Si gioca in orizzontale; borsa, chat, mercato e Compagnia funzionano anche in verticale.
- Vibrazione breve su critico, schivata perfetta, potenziamento.

## 17.3 Tasti di base (PC, tutti modificabili)
Dal 30/12/2026 (Daniele: "controlla se i comandi sono uguali a quelli di Metin2") i tasti di partenza sono **quelli classici**. Quelli di prima si chiamano "Tasti moderni" e tornano con un clic (finestra Comandi, tasto H, o Impostazioni). Gli elenchi veri stanno in `interfaccia/impostazioni.ts` (`SCHEMI`), la prova in `interfaccia/tasti.test.ts`.

| Azione | Classici (di partenza) | Moderni | Nel gioco di riferimento |
|---|---|---|---|
| Muoversi | W A S D, frecce | uguale | uguale |
| Attaccare | **Spazio** (tenuto) o clic sinistro | clic sinistro | Spazio o clic |
| Corri da solo | **Bloc Num** | Bloc Num | Bloc Num |
| Bersaglio | Tab | Tab | Tab |
| Raccogli, parla | **Z**, o il tasto sotto Esc | F | il tasto sotto Esc, o Z |
| Abilità | **1 2 3 4 F1 F2** (vanno anche 5 e 6) | 1-6 | 1-4 e F1-F4 |
| Pozioni vita e mana | **F3 F4** | Q E | nelle stesse caselle, a scelta |
| Barra veloce, pagine | 7 8 9 0, **Maiusc+1, 2** | 7 8 9 0, T | Maiusc+1-4 |
| Gira la visuale | **Q E** o clic destro | clic destro | Q E o clic destro |
| Avvicina, allontana | **R F** o rotella | rotella | R F o rotella |
| Alza, abbassa | **G T** o clic destro | clic destro | G T |
| Cavalcatura | **Ctrl+H** o Ctrl+G | R | Ctrl+H o Ctrl+G |
| Personaggio, borsa, abilità, missioni, mappa | C I V N M | uguali (anche B borsa) | C I V N M |
| Famigli, Libro delle Creature | P, J | P, L | P, J |
| Compagnia, amici | **Alt+G** (o O), **Alt+M** (o K) | O, K | Alt+G, Alt+M |
| Gesti, tutta la chat, chat | **B**, **L**, Invio (o Ctrl+M) | J, nessuno, Invio | B, L, Invio o Ctrl+M |
| Mostra i nomi | **Alt** | Y | Alt |
| Aiuto con tutti i tasti | **H** | H | H |
| Schiva, salta, cammina piano, gruppo | Maiusc, X, Y, U | Maiusc, Spazio, X, G | non ci sono |

Non copiati, e perché: Ctrl+Q e Ctrl con un numero li prende il browser prima del gioco; nutrire e mandare via il cavallo, la caccia automatica e il tasto O dell'alchimia riguardano cose che da noi non ci sono. Fonti lette il 30/12: elenco dei tasti su defkey.com e la guida ufficiale ceca.

Si può giocare anche tutto con il mouse (clic sul terreno per andare), come chiede chi viene dai classici.

**Clic e tocco sul mondo** (`gioco/tocco-scena.ts`): clic o tocco su un nemico = lo raggiunge e lo colpisce finché cade; si smette muovendosi. Clic a terra = ci cammina, con un segno d'oro (sul telefono si cammina solo con la levetta). Clic o tocco su una persona o un oggetto = ci va, poi parla o raccoglie. Tenendo premuto: colpisce chi è a tiro, altrimenti cammina verso il puntatore. Se trova un ostacolo prova a girarci attorno, poi si ferma. Un giocatore che si può colpire ha l'anello **rosso** ai piedi.
**Gamepad**: levette movimento e camera, A salto, B schivata, X attacco, Y interagisci, dorsali con le abilità, croce per pozioni e segnali, menu a ruota.

## 17.4 Le finestre
| Finestra | Contenuto essenziale |
|---|---|
| Personaggio | modello 3D da girare, 9+5 posti, statistiche con spiegazione al tocco, tetti raggiunti, preset |
| Abilità | due rami, grado, passi fatti, quante volte riesce una lettura e tempo alla prossima, varianti, breve anteprima animata |
| Borsa | 4 pagine 5 x 9, ordina, filtra, confronta, blocca |
| Mappa | mondo e zona, filtri, tocco per andare, compagni, calendario dei capi |
| Missioni | storia, cacce, bacheca, settimanali, "portami lì" |
| Fabbro | si apre lasciando l'oggetto **sulla persona del Fabbro** (docs/06.4) o parlandogli; oggetto al centro, prima e dopo, probabilità scritta, costo, Ardore, aiuti |
| Incisioni | prima e dopo affiancati, "Tieni" / "Cambia" |
| Mercato, bancarella, aste | ricerca, prezzo medio, ordini |
| Gruppo, ricerca gruppo | docs/01 |
| Compagnia | membri, sala, abilità, guerre, registro |
| Bestiario, Libro delle Pietre, Guardaroba, Imprese | collezioni |
| Calendario | eventi di oggi e della settimana, entra |
| Impostazioni | grafica, audio, comandi, interfaccia, accessibilità, account |

## 17.5 Regole di buona interfaccia (nate dagli errori già fatti)
1. Con una finestra aperta spariscono i pulsanti di combattimento, la minimappa piccola e i nomi 3D dietro. Fondi pieni, mai testo su sfondo trasparente.
2. Ogni finestra sta almeno 16 px dentro lo schermo e non copre vita e mana.
3. Nomi sopra le teste a grandezza fissa sullo schermo, mai sovrapposti: si vede il più vicino. Sotto la minimappa spariscono.
4. Messaggi importanti su targhetta scura, uno alla volta, massimo 2 righe, 3 secondi, sopra tutto.
5. I numeri del danno nascono sulla testa di chi li riceve, davanti a tutto, e **un colpo si legge sempre**: gialli grandi quelli che dai, critici arancioni quasi il doppio con lampo e scritta, rossi quelli che prendi, piccoli e grigi quelli degli altri (Daniele, 28/12/2026).
6. Massimo due tocchi per le 10 azioni più usate.
7. Ogni icona ha un nome al tocco lungo. Ogni parola del gioco è cliccabile e spiegata.
8. Colori: vita #C8321E, mana #2F6FE0, oro #D9A441, fondo #14110E, testo #F1E7D3. Contrasto minimo 4,5 a 1.
9. Caratteri con licenza libera, uno decorato per i titoli e uno semplice per i testi, minimo 14 px su telefono.
10. Movimenti tra 120 e 200 ms. Suono piccolo e fisico per ogni gesto.
11. Icone di abilità e oggetti: dipinte a partire dai modelli veri (scatto da Blender più pittura), stessa luce da sinistra, bordo comune. Mai icone prese da altri giochi.

## 17.6 Come si costruisce
Interfaccia in HTML e CSS sopra il canvas 3D, con componenti propri e un piccolo archivio di stato (zustand). Nomi e numeri 3D disegnati nella scena in un solo gruppo. L'interfaccia si aggiorna massimo 10 volte al secondo, salvo barre e ricariche. Testi in file di lingua fin dal primo giorno: **italiano e inglese** al lancio (Daniele, 24/12/2026: "inizialmente"). Altre lingue solo dopo, quando lo dice lui.

## 17.7 Quando è fatto
- Le schermate sono state confrontate con l'immagine di riferimento e approvate su telefono piccolo (6 pollici), tablet e PC.
- Una persona nuova trova e indossa un oggetto in meno di 15 secondi.
- Nessuna scritta tagliata, coperta o sovrapposta in 30 schermate di prova, in italiano e in inglese, più una prova con testi allungati del 30%.

## 17.8 Sopra la testa, menu sui giocatori, barra veloce
Richiesta di Daniele del 24/12/2026: mancavano nei documenti. I numeri nuovi sono in `docs/35`.

**La targhetta sopra la testa di un giocatore**, dall'alto in basso:
1. Compagnia: sigla e stemma piccolo (quando le Compagnie ci sono).
2. **Titolo della Fama** (docs/11.6), con il suo colore: chi è onorato e chi è violento si capisce prima di avvicinarsi.
3. **Livello e nome**, sulla stessa riga. Accanto, il simbolo del regno.
4. Simbolo piccolo quando è in modalità Libera (docs/11.10).

Con il Mantello del Viandante Senza Nome la riga 2 non si vede. Il rosso di chi si può colpire resta.

Regole:
- **Anche il proprio personaggio** ha la targhetta. Si può spegnere.
- Nome rosso solo per chi in quel momento puoi attaccare o può attaccarti. Il gruppo ha il suo colore.
- Il colore non è mai l'unico segno: c'è sempre anche la parola o il simbolo (daltonismo).
- Restano le regole di 17.5: grandezza fissa, mai sovrapposte. Se c'è folla restano nome e livello, il resto compare sul bersaglio.
- Impostazione: tutti i nomi, solo i vicini, solo il bersaglio. Su computer un tasto tenuto premuto li mostra tutti.
- Un titolo d'impresa (docs/14.7) può prendere il posto della riga della Fama solo se la Fama non è negativa.

**Toccando un giocatore** (tasto destro su computer, tocco lungo sul telefono) si apre un menu: sussurra, scambia, invita nel gruppo, sfida a duello, aggiungi agli amici, **guarda l'equipaggiamento**, profilo, invita nella Compagnia, blocca, segnala. Le voci non ancora pronte non si mostrano.
- Guardare l'equipaggiamento mostra i pezzi indossati con grado e Incisioni, mai la borsa. Si può spegnere per sé.

**Richieste degli altri**: nelle impostazioni una casella per ognuna (scambio, gruppo, duello, amicizia, Compagnia, sussurri): da tutti, solo da amici e Compagnia, da nessuno.

**Barra delle abilità** (30/12): ogni abilità si mette sul tasto che si vuole. Al computer si trascina da una casella all'altra direttamente in basso (le due si scambiano), o fuori per toglierla; un clic la usa. Dalla finestra Abilità (V) si trascina quella nuova; sul telefono si tocca l'abilità e poi la casella.

**Barra veloce**: oltre alle 6 abilità e alle 2 pozioni, caselle per tonici, piatti, pergamene, famiglio e sella, su più pagine. Ci si trascina l'oggetto dalla borsa; la casella mostra quanti ne restano.

**Finestra Famigli** (docs/14.2, tasto P o l'impronta tra i pulsanti, dal livello 15): quello che segue, gli altri, che cosa fa ognuno adesso e da Adulto, quanto manca a crescere, nome, blocco, chiamare e mandare a riposare, le uova da aprire. La fusione mostra riuscita, costo e **che cosa si perde se fallisce**, e parte solo tenendo premuto due secondi. Quello che segnala il Gufetto si vede sulla minimappa e sulla mappa.

**Taschino e rischio** (25/12/2026): nella borsa sei caselle sicure in cui si trascina quello che non si vuole perdere; se si è cattivi il taschino si vede spento e dice perché. La scheda del personaggio ha un riquadro solo: la percentuale grande (rossa per i cattivi), che cosa può cadere e che cosa mai, e le protezioni divise per pericolo: se ti batte un giocatore (Taschino, Anello), se ti batte un mostro (Lacrima), il tuo titolo (Mantello, che non protegge). Chi è sotto zero legge come si torna. Dove un altro giocatore può attaccarti davvero, sotto la mappa resta un cartellino rosso "Possono attaccarti". Quando cade qualcosa lo leggono tutti e due. L'onore guadagnato con i mostri si vede sommato, ogni tanto, non a ogni mostro.

**Nome della zona** (25/12/2026): entrando in una zona della mappa (`MappaSim.zone`) compare il suo nome con i livelli per circa tre secondi, sotto gli annunci importanti. Se la mappa non ha zone non compare niente.

**La visuale segue il nemico**: voce delle impostazioni, accesa di norma (`localStorage['vaelora.cameraAiuto']`, `1` o `0`).

**Camminare piano**: un tasto passa da corsa a passo, per le scene, le feste e le foto. Sul telefono basta spostare poco la levetta.
- **In piazza** (B, 26/12/2026): con più di 8 giocatori sullo schermo la targhetta degli altri sta su una riga (stendardo, sigla, regno, nome, livello) e torna intera a 6 o meno. Restano interi il proprio nome, il gruppo, il bersaglio e chi può colpire.
