# 37. Come si muovono Ninja, spadone, cavaliere ed Eclissario

Studio del 25/12/2026 su circa quindici video, chiesto da Daniele ("vediti anche altri video se devi vedere qualche altra cosa su cosa sei incerto cosi aggiorni i documenti"). Come nel capitolo 33: solo principi, con parole nostre. Nessuna immagine studiata entra nel repository o nel gioco. Numeri, aree e nomi delle abilità restano quelli del capitolo 03.

## Regole che valgono per tutti
1. **Il corpo si vede sempre.** Lampi grandi, ma brevi: due o tre fotogrammi pieni, poi l'effetto cala e la posa torna leggibile. La sagoma sparisce solo se l'abilità è una sparizione.
2. **La posa finale resta 0,3 secondi**, bassa e larga, sul lato opposto a dove è partito il colpo.
3. **Il bersaglio reagisce sempre**: scatto indietro a ogni colpo, caduta o volo all'ultimo della serie.
4. **Il colore cambia nel tempo**: il cuore chiaro dura un attimo, il colore dell'arte resta come fumo o scia per 0,5-1 secondo.
5. **Un segno per volta**: prima la scia, poi il lampo, poi l'anello a terra. Tutti insieme diventano una macchia.

## Spadone: la serie di colpi
- I piedi lavorano più delle braccia: ogni colpo è un passo o un mezzo giro, il busto arriva fino a mostrare la schiena.
- La lama non riparte da ferma: finisce un arco dietro il corpo, e da lì comincia il colpo dopo.
- Il ginocchio davanti si piega molto, il busto pende verso il bersaglio. Mai in piedi dritti.
- **L'ultimo colpo**: mani sopra la testa, un ginocchio si alza, poi tutto cade a terra in una posa molto bassa con la lama davanti ai piedi. Il ritorno in guardia è lento: è lì che si sente il peso.
- Tempo di ogni colpo: salita metà del tempo, taglio un sesto, tenuta e ritorno il resto.

## Ninja con i pugnali (rifatto il 25/12, 17:40, dopo la bocciatura di Daniele)
**Superato dal capitolo 39 per presa, guardia e serie.**
Daniele: «i pugnali si muovono male», «cammina in modo strano, mette i pugnali in un modo veramente strano». Guardata una serie rallentata quattro volte, le cinque abilità e la corsa. **La regola di prima («sta sempre basso») era sbagliata: è quella che lo faceva sembrare rattrappito.**

**La serie (circa 4 secondi alla velocità lenta, noi la stringiamo sui nostri tempi)**
1. **Il corpo sale e scende a ogni colpo.** In piedi e lungo, poi profondo e chinato, poi di nuovo alto. Tra la testa più alta e la più bassa ci sono almeno 45 centimetri. Le ginocchia si raddrizzano davvero.
2. **Il busto gira tutto**, da spalla a spalla: a tratti si vede la schiena. Le anche partono prima, le spalle dopo, le mani per ultime.
3. **Le braccia si aprono lunghe**, quasi distese. Mentre una lama taglia, l'altra è dalla parte opposta e bilancia. Le due mani non stanno mai vicine davanti alla pancia per più di un istante.
4. Ordine delle altezze: taglio alto che scende, tutte e due aperte di lato all'altezza delle spalle, su con le mani sopra la testa, giù profondo con la mano che arriva al ginocchio, un salto con il ginocchio al petto, tutto lungo sulla punta, giù chinato in avanti su una gamba sola, ultimo taglio largo in piedi e ritorno lento in guardia.
5. Le gambe lavorano: si salta su un piede, l'altro resta sollevato dietro. Mai due piedi incollati a terra per tutta la serie.
6. Le scie sono ventagli stretti e trasparenti verde acqua, uno per mano, spesso ad altezze diverse.

**Fermo, camminata, corsa**
- Fermo: quasi dritto, peso su una gamba, braccia **morbide lungo i fianchi**, lame che continuano l'avambraccio e guardano indietro e in basso. Niente gomiti larghi, niente mani davanti al petto.
- Camminata: un camminare **normale**, sciolto. Le braccia dondolano dalla spalla al contrario delle gambe. Le lame stanno vicine alla coscia, ferme rispetto alla mano.
- Corsa: busto poco avanti, falcata lunga, la gamba dietro si stende. Le braccia oscillano larghe e naturali, le lame seguono l'avambraccio e puntano dietro. Mai le due mani bloccate all'indietro e mai a pugno davanti.

**Idee per le abilità, con mosse e disegni nostri**
| Da vedere | Che cosa funziona | La nostra |
|---|---|---|
| affondo alle spalle | raccolta corta (0,3 s) con una perla di luce, affondo con tutto il corpo, anello che si apre sul bersaglio, posa finale girata con il braccio aperto | Passo d'Ombra |
| scatto | sparisce in una nuvola chiara con strisce, ricompare dietro **bassissimo**, le lame aperte, seconda nuvola all'arrivo | Passo d'Ombra: due sbuffi più grandi |
| giravolte | si alza con le braccia aperte, poi **ruote e capriole vere** in mezzo ai nemici, nuvola larga verde acqua a terra | Lame Gemelle: gli ultimi due tagli in ruota; Pioggia di Lame: salto con giro a testa in giù mentre le lame partono |
| nube | passo indietro, braccio che spazza in avanti, nuvola che resta un secondo | Veleno Lunare |
| sparizione | fiamma chiara che sale da terra e chiude il corpo in un uovo di luce, poi il corpo sbiadisce | Velo della Notte |

**Come è fatto adesso (25/12, 18:10)**
- Le due lame sono a presa rovesciata, uguali a destra e a sinistra: escono dal mignolo. Col braccio lungo il fianco guardano indietro e in basso, da sole, senza storcere il polso.
- I gomiti sempre piegati nascevano da un limite: il pugno non poteva allontanarsi abbastanza dalla spalla. Ora il braccio si distende (`ARRIVA` in `pugnali.py`).
- Camminata, corsa e fermo si scrivono con tre numeri per braccio: quanto va avanti dalla spalla, quanto piega il gomito, quanto sta in fuori. La lama segue l'avambraccio.
- Serie: 1 alto che cade, 2 braccia aperte ad ali in piedi, 3 salto e doppio taglio fino a terra, 4 giro in volo col ginocchio al petto, 5 tuffo su una gamba sola e taglio largo tornando su.
- Ogni abilità ha la sua mossa con lo stesso nome (`lame_gemelle`, `passo_ombra`, `pioggia_lame`, `velo_notte`, `veleno_lunare`, `lama_volante`). `acrobazia()` fa girare il corpo intero: ruota e capriola.
- Per guardarle: `?classe=ninja&livello=50&copione=mosse`.

| Abilità nostra | Corpo | Luce |
|---|---|---|
| **Lame Gemelle** | si abbassa, cinque tagli alternati, chiude con un giro su un piede | due archi sottili verde acqua per taglio, l'ultimo è un anello pieno inclinato |
| **Passo d'Ombra** | posa rasoterra, sparizione, riapparizione già nel colpo | al via tratti orizzontali verde acqua e uno sbuffo di fumo. Sul bersaglio altri tratti, un taglio ad anello raso terra e fumo che resta un secondo. Il corpo non si vede per 0,25 secondi: si vedono solo i due sbuffi |
| **Pioggia di Lame** | giro sulle punte, braccia aperte, poi inginocchiato | lame d'argento a raggiera, raso terra |
| **Agguato alle spalle** (colpo critico del Passo d'Ombra) | affondo lungo da terra, poi strappo indietro | una perla di luce raccolta nel pugno, che cresce per 0,5 secondi, poi un cono di raggi oltre il bersaglio |
| **Velo della Notte** | mani giunte, si raddrizza | bolla di fili verticali che si chiude dall'alto, poi il corpo scolorisce |
| **Veleno Lunare** | passa una lama sull'altra | goccia chiara lungo il filo, poi vapore sottile sulle lame |

## Ninja con l'arco
- Tre tempi netti: ginocchio e mano alla faretra, arco che sale insieme al busto, tenuta con la corda tesa. La freccia parte in un fotogramma e il braccio dietro resta aperto.
- **Raccolta a terra**: un disco di righe curve si allarga sotto i piedi mentre l'arco si tende; allo scocco sparisce. È quello che fa capire da lontano che tipo di freccia arriva.
- La freccia è una punta luminosa piccola con una coda lunghissima e sottile: si deve seguire con gli occhi.
- Freccia Perforante: la perla di luce sta sul pugno che tiene l'arco. Raffica: cinque code che si aprono. Cielo di Frecce: colpo verso l'alto, mezzo secondo di vuoto, poi la caduta.

**Aggiunte dopo il secondo studio (25/12, 17:40)**
- La raccolta è uno spettacolo: disco di luce che gira sotto i piedi, anelli sottili che salgono, luce forte sul pugno dell'arco. Dura quanto serve per capire quale freccia arriva, poi si spegne di colpo allo scocco.
- La freccia è **grossa e luminosa** e ha una testa di luce, non un ago solo. Nella raffica ogni freccia ha la sua testa e si vedono tutte in fila.
- **L'arrivo conta quanto la partenza**: uno scoppio grande sul bersaglio, alto quanto il bersaglio, che resta 0,6 secondi e lascia a terra un alone. Il nostro era troppo piccolo.
- Passo leggero: mentre corre resta una luce sotto i piedi e una scia di tratti dietro, per tutta la durata. Vale per il Respiro del Vento.

## A cavallo
- Il cavaliere colpisce **di lato e in basso**, sporgendosi dalla sella: a destra, a sinistra, poi un giro della lama sopra la testa. Il cavallo non si ferma.
- La scia dell'arma è larga e chiara: si legge anche al galoppo.
- Partenza: sbuffo di polvere dietro gli zoccoli. Arrivo di carica: il cavallo si impenna, gli zoccoli cadono, anello a terra e onda nella direzione della corsa.
- Da fermo il cavallo sposta il peso e scuote la testa: un cavallo immobile sembra di legno.

## Eclissario
**Colpi e abilità: vedi il capitolo 39.**
- Due arti, due sagome diverse a colpo d'occhio.
- **Via dell'Ombra**: la luce sta sull'arma e ai piedi. Quando accende un potenziamento, un sole nero di punte sottili gli esplode sul petto per 0,3 secondi, poi l'aura resta bassa: disco a terra, vampa scura dietro la schiena, un segno sospeso sopra le spalle. L'aura non copre l'armatura.
- **Via della Luce** (dal 25/12, prima "dell'Eclissi"): magia bianca, con i colori scritti in `docs/CONTRATTI.md`. Anello dritto dietro il corpo, sempre acceso. Le magie nascono dalla mano libera: la spada resta giù. Fiamme attorno al corpo che partono da sole verso i nemici vicini.
- Contro il mago della nostra Sciamana: l'Eclissario cammina in avanti mentre lancia, non sta fermo.

## Pesca
- La persona sta sulla riva, di tre quarti, canna in avanti a due mani; galleggiante molto lontano, con un cerchio sull'acqua quando abbocca.
- Tre gesti bastano: lancio, attesa che respira, strappo. Il riquadro del gioco di abilità sta in alto a sinistra e non copre la persona: quello lo decide la parte B.

## Armature a ogni potenziamento
Vedi capitolo 33: il metallo si schiarisce e riflette di più a ogni grado (0, 5, 10, 15, 30, 40, 50, 65, 80, 100), la stoffa resta uguale, e da +7 c'è polvere luminosa attorno a tutto il corpo.
