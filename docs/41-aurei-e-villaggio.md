# 41. Gli Aurei come gli Yang, le persone del villaggio, quello che ci manca

Chiesto da Daniele il 29/12/2026 (15:57-15:58 UTC, `docs/32`). Studio fatto su pagine pubbliche: serve a capire **come funziona**, nomi e testi restano nostri. **DECISO: il 30/12/2026 alle 02:19 UTC Daniele ha scelto "Sì, tutto" ai prezzi di questo capitolo.** Dal 30/12/2026 sono accesi il Fabbro nuovo, il carro, le stelle, le pagine del magazzino, i fuochi, la posta, le tinture e i titoli. Restano spenti: famiglie di mostri, Libro delle Creature, aste e ordini, seconda parte delle Compagnie. Matrimonio e affitto della sala non sono costruiti. Alchimia esclusa.

## 41.1 Come funzionano gli Yang
1. **Una moneta sola** per tutto: mostri, missioni, roba venduta alle botteghe e tra giocatori.
2. **Il Fabbro è il pozzo principale.** Un passo costa poco all'inizio e tantissimo alla fine: 600, 1.200, 2.500, 5.000, 10.000, 20.000, 30.000, 45.000, 75.000 (oggetti dal livello 1 al 20), fino a 150.000 per l'ultimo passo degli oggetti dal 45 al 61. Se fallisce l'oggetto si rompe: **da noi no**, perde un grado.
3. **Ogni persona del villaggio si paga**: viaggio 1.000 ogni 5 livelli, punti azzerati 5.000 + 1.000 per livello, magazzino in più 500, matrimonio 1.000.000, gilda 200.000, terreno della gilda 400.000 più un affitto di 5.000.000 al giorno, cavallo 100.000, piccone 80.000, canna 5.000.
4. **Le cose rare le fissano i giocatori** con le bancarelle: il gioco non dà un prezzo.
5. **L'errore da non copiare**: ne sono nati così tanti che è servita una seconda moneta (1 Won = 100.000.000 Yang).

## 41.2 I prezzi in Aurei (decisi il 30/12/2026)
Il nome resta Aurei. Cambia dove si spendono.

| Passo del Fabbro (livello 15) | +1 | +2 | +3 | +4 | +5 | +6 | +7 | +8 | +9 |
|---|---|---|---|---|---|---|---|---|---|
| Fino al 29/12/2026 | 300 | 600 | 1.000 | 1.600 | 2.500 | 4.000 | 6.000 | 9.000 | 14.000 |
| **Dal 30/12/2026** | 300 | 600 | 1.000 | 3.000 | 7.000 | 15.000 | 30.000 | 45.000 | 75.000 |

Fino al +3 non cambia: chi comincia ha pochi Aurei (docs/29, riga 91). Il fattore di livello è rimasto quello di prima (al 26 circa tre volte). Fallire toglie un grado e non rompe mai. I numeri stanno in `dati/potenziamento.json`.

| Servizio | Da loro | Da noi | Da che livello | Stato |
|---|---|---|---|---|
| Carro verso un luogo della Valle | 1.000 ogni 5 livelli | uguale (al 10: 2.000; al 26: 5.000) | 10 | acceso |
| Pagine in più del magazzino | 500 | le tre di oggi restano gratis; poi 50.000, 200.000, 800.000, 3.000.000 | 15 | accese |
| Lettura delle stelle: per un'ora +10% o -10% di Aurei dai mostri, una volta ogni 8 ore | sì | 1.000 ogni 5 livelli; esce bene 6 volte su 10 | 20 | accesa |
| Matrimonio | 1.000.000 | idea: 1.000.000 in due | 25 | non costruito |
| Fondare una Compagnia | 200.000 | 200.000 (già così) | | com'era |
| Affitto della sala della Compagnia | 5.000.000 al giorno | idea: circa 20.000 a testa al giorno, per il fattore di livello | | non costruito |
| Azzerare i punti | 5.000 + 1.000 per livello | resta il nostro: gratis fino al 30, poi 2.000 per livello | | com'era |
| Cose belle (tinture, titoli, aspetti), con Aurei e materiali | un'altra moneta, a pagamento | da 40.000 a 300.000 e materiali che avanzano; mai forza | | tinture e titoli accesi |

Fuochi d'artificio dal Mercante Generale (dal livello 1): 500, 1.500 e 15.000. Lettere del Messo (dal 10): 50, oppure 500 più l'1% se portano qualcosa.

**Titoli dall'Araldo** (dal livello 15, `dati/villaggio.json`, `titoli`): solo la scritta sopra il nome. Si comprano una volta, restano per sempre, si mettono e si tolgono gratis; nella stessa finestra ci sono anche quelli guadagnati giocando.

| Titolo | In inglese | Aurei | Con |
|---|---|---|---|
| Stivali Consumati | Worn-Out Boots | 40.000 | 40 Zanne, 5 Schegge |
| Mano Larga | Open Hand | 40.000 | 60 Zanne, 1 Pergamena |
| Fibbia Lucida | Polished Buckle | 80.000 | 60 Fibbie, 10 Schegge |
| Voce della Piazza | Voice of the Square | 120.000 | 80 Fibbie, 2 Pergamene |
| Ospite d'Onore | Guest of Honour | 120.000 | 80 Zanne, 10 Schegge, 2 Pergamene |
| Cuore di Brace | Heart of Embers | 200.000 | 100 Fibbie, 15 Schegge, 3 Pergamene |
| Un Pezzo di Cielo | A Piece of Sky | 300.000 | 150 Fibbie, 40 Schegge |
| Ultima Luce Accesa | Last Light Burning | 300.000 | 150 Fibbie, 20 Schegge, 4 Pergamene |

**Tinture dalla Mercante di Stoffe** (`dati/tinture.json`): otto colori, 40.000 (quattro), 120.000 (due), 300.000 (due), più materiali della serie, Schegge e Pergamene. Il colore si vede addosso alla propria figura prima di pagare. Sta sul pezzo: chi cambia armatura non lo porta con sé. Toglierlo è gratis.

**Misurato il 30/12/2026 con quello che è acceso davvero**: `node tools/b/mercato-30-giorni.mjs --semi=2 --scena= --prove=prima,oggi,accesi` (1.000 persone finte, 30 giorni; come si comporta la gente è un'ipotesi):

| | Aurei nati ogni 100 spesi (ultima settimana; l'obiettivo di docs/13 è 115 al massimo) | In tasca a testa | In tasca a chi sta in mezzo |
|---|---|---|---|
| Prima (fino al 29/12) | 343 | 6.200.000 | 1.500.000 |
| Solo il Fabbro nuovo | 326 | 6.300.000 | 1.500.000 |
| **Tutto quello che è acceso** | **244** | 4.800.000 | 591.000 |

Dove vanno adesso, su 100 Aurei spesi: Fabbro 28, pozioni 17, pagine del magazzino 15, Pergamene del Rinnovo 12, cavalcatura 9, titoli 7, tinture 5, carro 5, stelle 1.

**Attenzione: il 144 scritto nella proposta del 29/12 non è questo.** Contava anche l'affitto della sala e i punti azzerati, che nel gioco non ci sono, e cose belle fino a 25 milioni l'una; quelle decise si fermano a 300.000, e chi è ricco le finisce presto. Rifatta oggi, quella prova dà 128. Quindi: la direzione è giusta, chi sta in mezzo ha meno della metà di prima, ma chi è ricco continua ad accumulare. Il passo che manca sono cose belle molto più care (da 700.000 in su) e un'uscita per le Compagnie: da proporre a Daniele, dopo aver visto i giocatori veri. I prezzi di Fibbie, Schegge e Pergamene scendono come prima (circa -44% in tre settimane); le Zanne stanno ferme.

Quanto costa in media arrivare a un grado, tentativi falliti compresi (al 26 si guadagnano circa 170.000 Aurei all'ora):

| | +5 | +7 | +9 |
|---|---|---|---|
| Livello 15, prima | 9.000 | 44.000 | 357.000 |
| **Livello 15, adesso** | 18.000 | 159.000 | 1.630.000 |
| Livello 26, prima | 27.000 | 132.000 | 1.072.000 |
| **Livello 26, adesso** | 54.000 | 478.000 | 4.900.000 |

Numeri di `node strumenti/bilanciamento.mjs` (40.000 prove, con l'Ardore della Forgia). In ore di caccia, un +9 passa da 6 a 29 al livello 20 e da 7 a 34 al 30; un +7 da meno di un'ora a circa tre. I duelli non cambiano: nessun numero di forza è stato toccato.

**Chi giocava già**: salvataggi e server restano buoni. Gradi, magazzino e borsa non cambiano; chi ha un pezzo a +4 o più paga il prezzo nuovo dal prossimo colpo. Tinture e titoli nuovi mancano finché non si comprano.

## 41.3 Le persone del primo villaggio

| Da loro | Da noi oggi | Manca |
|---|---|---|
| Venditori di armi, armature, varie | Maestro d'Armi, Mercante di Stoffe, Mercante Generale: sei serie, livelli 1-26 | niente; dal 29/12 ogni riga dice quanto il pezzo è meglio del proprio |
| Fabbro | Fabbro | niente |
| Magazziniere | Custode, tre pagine; pagine in più accese | una parola segreta |
| Stalliere, pescatore | Stalliere, Pescatore, Minatore, Gioielliere, Allevatrice | niente |
| Studioso (ricerche), otto maestri | Saggio, Maestro delle Vie | niente |
| Capitano, guardie | Capitano e guardie | le guardie non difendono: non attaccano i criminali |
| Chi teletrasporta, il vecchio | **il Carrettiere**, sei fermate, acceso | niente |
| L'anziana | **la Veggente**: la fortuna, accesa | il matrimonio |
| Il guardiano (gilde) | **l'Araldo delle Compagnie**, in piazza: Compagnie e titoli | niente |
| Cassetta della posta | **il Messo**, in piazza, acceso: una lettera, e volendo Aurei e un oggetto, anche a chi non gioca adesso. 50 Aurei la lettera, 500 più l'1% se porta qualcosa; dal livello 10; quaranta lettere a testa, le vuote se ne vanno dopo 30 giorni | niente |
| Chi organizza i duelli | duello a richiesta | **il Maestro d'Arena**: tornei e spettatori |
| Chi amministra il mercato | mercato e bancarelle | niente |
| Chi fa pozioni dalle erbe | cucina al falò | niente: troppo vicino all'alchimia |
| Una quindicina di persone con una storia | 22 incarichi, dati da chi ha già un mestiere; dal 29/12 venticinque persone parlano in piazza con frasi loro, si rispondono e commentano chi passa (`dati/voci.json`, testi `voci.*`, `interfaccia/voci-borgo.ts`; solo colore) | paesani con un incarico proprio |

## 41.4 Il resto che ci manca (guardato nel codice il 29/12)

| Cosa | Da loro | Proposta |
|---|---|---|
| **Famiglie di mostri** | bonus contro animali, orchi, demoni, non morti | **fatta, SPENTA** (`dati/famiglie.json`, `accese`): 141 mostri in sei famiglie; da accese l'Incisione "forte contro una famiglia" può uscire su arma, elmo, bracciali e orecchini, e il bersaglio mostra la sua famiglia |
| Trasformarsi in un mostro | sfere e libri | sì, solo aspetto e una mossa, a tempo |
| Album delle carte dei mostri | carte che cadono, premi a serie | **fatto, SPENTO** (`dati/creature.json`, `acceso`): il Libro delle Creature, tasto L o dalla finestra Missioni. 45 pagine con la figura vera del mostro: incontrato a seppia, conosciuto a colori con la sua storia, studiato con la cornice d'oro. Sei titoli, nessuna forza. Conta anche ai compagni vicini |
| Vestiti e acconciature sopra l'armatura | negozio a pagamento | sì, in Aurei e materiali |
| Missioni da un libro che cade | sì | sì |
| Eventi a orario | quiz, ultimo in piedi, feste | sì, prima il quiz e l'ultimo in piedi |
| Guerra di Compagnia, terreno, sala | sì | costruita, SPENTA: aspetta le scelte sulle Compagnie |
| Abilità in sella | dal 50 | dopo, con le mappe alte |
| Minerali nei gioielli | bonus a tempo | dopo |
| Tesori dalla pesca | anelli, chiavi | sì, piccoli |
| Fuochi d'artificio | sì | **accesi** (`dati/villaggio.json`, `fuochi`): dal Mercante Generale, 500, 1.500 e 15.000 Aurei; si vedono con `?copione=canti&canto=fuochi_festa` |
| Le altre mappe e gli altri regni | tante | dopo la Valle: per ora solo Solenne (Daniele, 25/12) |
| Lingue dei regni | sì | con il secondo regno |

## 41.5 Fonti
Wiki ufficiale in inglese: pagine Yang, Yongan, Blacksmith, Storekeeper, Teleporter, Old Man, Old Lady, Guardian, Guilds, Stable Boy, Warrior/weapons (`en-wiki.metin2.gameforge.com`); `gameforge.com/en-GB/games/metin2-trading.html`; `metin2sp.pl/en/maps-and-kingdoms`. I prezzi di acquisto delle armi nelle loro botteghe **non** li abbiamo trovati.
