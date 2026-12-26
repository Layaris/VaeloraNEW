# 33. Come si vede un'abilità del guerriero

Studio del 24/12/2026, chiesto da Daniele. Qui ci sono solo principi, scritti con parole nostre. Nessuna immagine studiata entra nel repository o nel gioco: gesti, forme, colori, simboli e nomi sono nostri.

## Che cosa rende forte un'abilità
1. **Tre tempi**: raccolta (il corpo si chiude e si abbassa), una tenuta brevissima, scarico in due o quattro fotogrammi. Poi una posa finale larga, tenuta 0,2-0,3 secondi.
2. **Un'idea sola per abilità**: un disco che gira, una sfera attorno al petto, una terra che si spacca. Si riconosce da lontano, anche senza leggere il nome.
3. **Due colori, uno caldo e uno freddo**, con il cuore più chiaro. Un colore solo sembra povero.
4. **La luce segue il gesto**: nasce dalla lama o dal corpo, poi va a terra. Dopo l'impatto resta qualcosa per circa un secondo.
5. **Il potenziamento della lama si vede sempre**: una guaina di luce più larga e più lunga del metallo.

## I gradi: stesso gesto, stessa area, più strati
| Grado | Colore | Cuore | Strati in più |
|---|---|---|---|
| appena imparata | quello dell'abilità | nessuno | nessuno |
| C bronzo | più caldo | appena | nessuno: si vede bene la forma base |
| B argento | filo azzurro, coda nel colore dell'abilità | medio | orbite sottili, fili di luce verticali, scintille |
| A oro | oro pieno | forte | fiore di petali a terra |
| S regno | bordo che cambia da solo: rosso e azzurro per Solenne, viola e verde acqua per Umbrar | molto forte | sigillo a terra, seconda onda, copia di luce |

L'area colpita non cambia mai con il grado (docs/03.3): in PvP non ci sono sorprese.

## Dove sta nel codice
`apps/client/src/effetti/grado.ts` (colori e cuore), `Effetti.corona` in `abilita.ts` (gli strati), forme nuove `raggi`, `raggiera`, `orbita`, `globo` in `forme.ts`. Per provarle: `?grado=1..4` insieme a `node tools/striscia.mjs`.

## Come si giudica
- Con gli effetti spenti si capisce l'abilità dalla posa.
- Il volto e la sagoma si vedono in ogni fotogramma tranne quello dell'impatto.
- I quattro gradi, uno accanto all'altro, si distinguono in un secondo.
- Nessuna macchia bianca più grande della testa del personaggio (lezione CO2).

## Il bagliore del Fabbro: arma e armatura da +1 a +9
Chiesto da Daniele il 25/12/2026: "un luccichio particolare", con un disegno nostro. Il +9 è la sua bozza: `riferimenti/daniele/dettagli/variante-incandescente-fronte.png` e `-retro.png` (vedi anche docs/06 "Aspetto", docs/18 e docs/19). La prima versione, tutta riflessi oro e azzurro, l'aveva dimenticata: è stata respinta e rifatta.
1. **Una parte ferma e una che si muove.** La parte ferma dice il grado in uno scatto qualunque, anche di spalle a 6 metri. Sopra corre il luccichio: un riflesso che percorre il metallo e poche stelle.
2. **Una firma per grado**, da riconoscere in un secondo:

| Grado | Arma, sempre accesa | Armatura, sempre accesa |
|---|---|---|
| da +1 a +6 | +1 filo chiaro e piatto che da bruno diventa acciaio, +2 guardia ed elsa, +3 intreccio inciso; poi il piatto si schiarisce ancora a ogni grado. Niente stelle né aloni | un pezzo grande nuovo a specchio per grado, e quello che aspetta resta scuro: +1 bracciali e spille, +2 gambe intere, +3 spallacci, +4 fibbia e borchie della cintura, +5 petto, +6 falde. Di spalle: +1 bavero, +2 cintura, +3 spallacci, +4 emblema, +5 punte e bordi, +6 falde. Sugli stivali si accende la piastra, mai i profili: niente righe gialle |
| +7 | filo del taglio d'acciaio chiaro, poche scintille | contorno sottile d'oro chiaro su bracciali, spallacci e schinieri, qualche granello di luce vicino a lama e bracciali. Anche falde e stivali sono d'oro: l'argento arriva solo a +8 |
| +8 | energia argento e azzurra che scorre nel cesello, filo acceso, alone | profili e rilievi del metallo accesi d'argento azzurro, tanta polvere di luce attorno, dai piedi alla testa |
| +9 Solenne | campo nero, luce solo sulle incisioni e sui due fili, dalla brace all'arancio chiaro, alone, fiammelle | **nera e cremisi**: metallo nero lucido, rosso cremisi su spallacci, teli e piani bassi, oro consumato solo sulle creste di fibbia, bracciali, spallacci e gambe, bronzo scuro su bordi e falde, emblema e cintura di spalle arroventati per intero, più vivi del +8, brace solo nel fondo dei solchi, bordi sottili e interrotti; orli strappati dei teli che ardono, corna degli spallacci arroventate in punta, con una fiamma sottile che nasce dentro il ferro e ne segue il verso, punte di luce su gomiti e ginocchia, faville da tutta la figura. La cosa più luminosa resta il filo della lama |
| +9 Umbrar | lo stesso disegno, viola e ghiaccio | lo stesso, con i fregi d'argento |

3. **A +9, da fermi**, un cerchio di figure nostre si stende a terra, tenue, e sparisce al primo passo: nuvole, onde e raggi di sole in oro per Solenne, spicchi di luna e fiocchi di gelo per Umbrar. Nessuna lettera di nessun alfabeto. Mai rosso: il rosso a terra vuol dire pericolo.
4. **Volto, capelli e pelle restano com'erano.** Arde il fondo dei solchi, le creste restano metallo. Niente bianchi bruciati: chi è molto acceso si ferma e tiene la sua tinta.
5. **Più la lama corre, più l'alone si fa sottile**: nei colpi comanda la scia dell'abilità.
6. **L'abilità vince sulla lama, non sull'armatura.** Quando un'abilità accende la lama o il corpo, il bagliore della lama le lascia il posto; quello dell'armatura resta almeno al 70%. Certe abilità possono restare accese sempre: se spegnessero anche l'armatura, il premio del Fabbro non si vedrebbe mai. I due numeri sono in `SOTTO_ABILITA`.
7. **Quando il grado sale** parte un lampo di meno di un secondo; quando scende il bagliore cambia e basta.
8. **Più brillante a ogni passo** (Daniele, 25/12: "le armature diventano più brillanti di colore up dopo up"). Dallo studio dei video:
   - Il riflesso cresce a ogni potenziamento, piano all'inizio e forte alla fine: circa 0, 5, 10, 15, 30, 40, 50, 65, 80, 100 su 100, da +0 a +9. Il metallo passa da opaco e scuro a quasi specchio chiaro. Si schiarisce il colore stesso, non solo il bordo.
   - Cambia solo il metallo: stoffa, cuoio, pelle e capelli restano uguali, ed è per questo che il metallo stacca.
   - I riflessi scorrono quando il personaggio si muove o gira la camera.
   - Da +7 c'è polvere luminosa anche nell'aria attorno al corpo, sempre più fitta, di una tinta sola per grado.
   - Noi: a ogni grado sale la chiarezza di tutto il metallo **e** si accende a specchio un pezzo nuovo, così un grado si distingue dal precedente senza etichetta. `METALLO` ha tre numeri per grado: chiarezza dei pezzi che aspettano, dei pezzi accesi, specchio. `PEZZI` dice quale grado accende che cosa. Il pezzo si trova dall'osso che lo muove e dall'altezza, una volta per modello: vale per ogni armatura.
   - A +8 il metallo vira all'argento azzurro. A +9 il metallo è nero lucido e brilla per contrasto: poche creste d'oro e poca brace su un campo scuro. I panni sono scuri, con la luce solo su orli e ricami.
   - **Brillante vuol dire metallo che riflette, non righe luminose.** A ogni grado il disegno dell'armatura si legge ancora; niente contorni spessi e tutti uguali, da insegna al neon.
   - **Si misura**: `python3 strumenti/chiarezza.py <cartella>` confronta gli stessi ritagli (lama, fibbia, bracciale, ginocchiera, schiniere, emblema). Da +0 a +8 la chiarezza sale sempre; a +9, che è nero apposta, conta lo stacco fra riflessi e fondo, vicino a quello di +7; i punti bruciati al bianco restano sotto il 2% a ogni grado.
   - Ogni armatura parte **opaca** a +0: la brillantezza la aggiunge il Fabbro, non la trama.
   - Vale per ogni materiale che contiene metallo: i pezzi nuovi, come gli spallacci, la prendono da soli.
9. **Costa poco.** Riflesso, brace e orli stanno nel materiale che c'è già; stelle, aloni, punte, fiammelle e rune di tutti sono un disegno solo. Da 15 metri cala, a 25 è spento. In qualità bassa restano il materiale e pochissime stelle.

Tutti i numeri sono in una tabella sola in cima a `apps/client/src/effetti/potenziamento.ts` (`METALLO`, `PEZZI`, `GRADI`, `TINTE`, `RUNE`, `QUANTE`). Per provarlo: `?piuArma=9&piuArmatura=8`, anche con `&regno=umbrar`.

## Gli effetti del Ninja: undici sagome sottili
Il Guerriero riempie l'aria, il Ninja la taglia: righe e archi affilati, e il corpo si legge sempre. Tre strati sempre uguali: sotto il fumo d'ombra, in mezzo la scia col colore della Via (verde acqua per il Pugnale, blu notte per l'Arco), sopra la lama di luce col colore del **grado**: bronzo, argento, oro, i due colori del regno. Ogni scia ha un filo chiaro sottile, l'orlo saturo e la coda scura sfilacciata. Col grado crescono misura e strati (`CRESCE`).

| Abilità | L'idea sola | Primo colpo (s) |
|---|---|---|
| Lame Gemelle | cinque tagli incrociati, l'ultimo è la croce grande | 0,25, poi ogni 0,10 |
| Passo d'Ombra | righe orizzontali e fumo, il corpo sparisce, anello raso terra all'arrivo | 0,20 |
| Pioggia di Lame | ventagli di pugnali d'argento con una scia sottile, tutto attorno, fino al bordo dell'area | 0,30, poi ogni 0,10 |
| Velo della Notte | fili verticali sottili, solo blu notte, che salgono ai lati e dietro; davanti resta aperto e il Ninja si vede. Poi il corpo si spegne nel blu | 0,35 |
| Veleno Lunare | una piccola falce di luna sopra la spalla, una goccia chiara che corre sul filo delle due lame, poi vapore verde sottile | 0,35 |
| Lama Volante | una lama sola che mulina, archi pieni lungo la strada | 0,25 |
| Freccia Perforante | una perla di luce sul pugno che tiene l'arco, poi una freccia sottile con la coda lunghissima che attraversa tutti | 0,35 |
| Raffica | cinque frecce sottili a ventaglio, con la coda lunga | 0,30, poi ogni 0,05 |
| Cielo di Frecce | cinque frecce salgono, poi pioggia fitta che si pianta nel cerchio | 0,45 |
| Occhio del Falco | due palpebre di luce piccole sopra la testa, la pupilla e lo sguardo dritto | 0,35 |
| Respiro del Vento | giri d'aria blu che salgono attorno al corpo; il colore del grado solo in qualche favilla sopra le spalle | 0,35 |

- **25/12, 17:50, dopo il secondo studio chiesto da Daniele** («simili ma più belle»): tutte più grandi e luminose. Quello che è cambiato: `esplode` (l'arrivo: cuore chiaro, lingue basse e profonde, nuvola accesa, anello che corre, alone che resta), disco e anelli che salgono mentre si tende l'arco, frecce più grosse con la testa di luce, nuvole verde acqua al Passo d'Ombra e alla Pioggia di Lame, fiamme blu che chiudono il Velo della Notte, mano che spazza una nuvola nel Veleno, luce sotto i piedi e tratti d'aria finché dura il Respiro del Vento.
- Le lingue di luce sono **scure e sature** (`linguaAcqua`, `linguaNotte`): con il colore chiaro sembravano di latte. Niente bolle di vetro attorno al Ninja: sembrano di plastica.
- Il corpo torna quando il server lo ha davvero spostato, al massimo 0,48 s dopo la partenza, e torna sempre anche se la mossa si interrompe (`ninja.test.ts`).
- Su terra chiara la luce che si somma diventa bianca: righe e tagli **coprono** quello che c'è dietro, così il blu resta blu.
- **Al quarto grado** la base resta il colore della Via; il primo colore del regno sta solo sulla lama ed è profondo (niente bianco sommato, niente blu dentro il rosso: diventerebbe rosa); il secondo sta solo su pochi orli. La lama rossa è stretta e netta: sfumata sul blu darebbe il viola. I colori di `grado.ts` non cambiano.
- **Niente matite di plastica**: ogni riga ha due orli sottili, dentro è trasparente e scura, la punta è un ago. Il colore del grado sta su una riga ogni tre o verso la punta, mai su tutta la coda.
- **Niente rosso a terra**: al quarto grado cerchi e soffi del Ninja restano del colore della Via (`cerchio` in `ninja.ts`). Il rosso a terra vuol dire pericolo.
- **Niente mezzaluna davanti all'arco**: sembrava un secondo arco.
- **26/12, effetti rifatti con le regole di docs/39**: undici sagome nostre in `ninja-forme.ts` (falce, girandola, freccia, luna, occhio, scoppio, nuvola, figura a fette, segno a terra, fili, nastro), un programma solo e due disegni in tutto, spenti quando nessuno usa un'abilità. Lame Gemelle è una grande X, Passo d'Ombra una figura tagliata a fette, Pioggia di Lame una girandola piatta, Velo un bozzolo che si chiude dall'alto, Veleno una luna in piedi, Lama Volante una ruota di tre lame; Perforante una lancia con anelli d'aria, Raffica cinque code aperte a mano, Cielo di Frecce pioggia sul segno, Occhio del Falco un occhio piumato, Respiro del Vento due nastri. Cuore bianco un terzo di secondo, orlo del colore del grado. Quanto scritto sopra su lingue, corone e anelli vale come storia.
- **Scie dei pugnali**: un arco largo e trasparente per lama, dalla spalla alla punta (`BRACCIO`, `AMPIA`, `RESTA` in `scia.ts`); le altre armi non cambiano.
- **Il nemico si vede sempre**: i tagli sono trasparenti dentro e sul bersaglio crescono poco col grado. I potenziamenti sono più piccoli degli attacchi.
- Nessun programma nuovo: tre tipi di particella in più (riga, taglio curvo, lama) nel disegno che c'era già. Colori e tempi in cima a `apps/client/src/effetti/ninja.ts`. Per provarle: `?classe=ninja&bersagli=lupo_grigio&grado=4`.
