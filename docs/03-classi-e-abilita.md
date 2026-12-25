# 3. Classi e abilità

Dati completi in `dati/classi.json`. Quattro classi, due Vie per classe, 5 abilità per Via (3 d'attacco e 2 di potenziamento, deciso da Daniele), più un'abilità di base e un'Arte Suprema.

## 3.1 Le classi
<!-- TABELLA:classi -->
| Classe | Ruolo | Armi | Vita | Mana | Caratteristiche | Vie (dottrine) |
|---|---|---|---|---|---|---|
| **Guerriero** | mischia, resiste e apre la strada | spada, spadone | x0,93 | x0,80 | Forza, Vitalità | Via della Lama / Via dello Scudo |
| **Ninja** | veloce, critico, da vicino o da lontano | pugnali, arco, spada | x0,86 | x0,90 | Destrezza, Forza | Via del Pugnale / Via dell'Arco |
| **Eclissario** | ombra e magia bianca, ruba vita e spezza le difese | spada | x0,83 | x1,00 | Forza, Intelligenza | Via dell'Ombra / Via della Luce |
| **Sciamana** | cura, potenzia i compagni, colpisce con fuoco e fulmini | campana, ventaglio | x0,76 | x1,35 | Intelligenza, Vitalità | Via della Fenice / Via del Fulmine |
<!-- /TABELLA -->

Ogni classe esiste in entrambi i regni con aspetto diverso: un Guerriero di Solenne porta oro e cremisi, uno di Umbrar ardesia e viola. Ogni classe ha due corpi, silhouette riconoscibile da 40 metri e un modo proprio di stare fermo, correre e festeggiare.

**Che cosa rende diversa ogni classe quando la giochi**
- **Guerriero**: peso. Colpi larghi, passo deciso, il colpo si sente nel terreno. Via della Lama: velocità e aree. Via dello Scudo: tiene i nemici su di sé e protegge.
- **Ninja**: ritmo. Entra, colpisce alle spalle, esce. Via del Pugnale: agguati e veleno. Via dell'Arco: distanza, precisione, terreno alto.
- **Eclissario**: prezzo. Usa la propria vita e il mana come arma. Via dell'Ombra: mischia che beve vita e spegne i potenziamenti altrui. Via della Luce: astri, fiamme pallide e raggi di luce che feriscono da lontano (non curano: quello è della Sciamana).
- **Sciamana**: scelta. Decide chi salvare e quando colpire. Via della Fenice: fuoco e potenziamenti al gruppo. Via del Fulmine: cure e catene di fulmini.

**Per chi viene dai classici**: ogni ruolo di abilità amato nel genere ha la sua erede (la rotazione con la spada, la carica, l'aura d'attacco, l'agguato, la pioggia di frecce, la lama che beve vita, la cura, la benedizione). La tabella delle corrispondenze, con che cosa cambia, è in docs/27.35. Quattro classi al lancio; altre Vie o classi solo dopo, e solo se non rompono l'equilibrio (docs/30).

## 3.2 La Via
- Si sceglie al livello 5 dal **Maestro delle Vie**, dopo averle provate entrambe per tre minuti in una sala d'allenamento con tutte le abilità sbloccate.
- Si può cambiare: gratis fino al livello 30, poi con un costo in Aurei e una missione breve. I libri letti si trasferiscono all'abilità corrispondente dell'altra Via (prima con prima, seconda con seconda), così nessuno perde mesi di lavoro per una scelta sbagliata.
- Fin dal livello 2 c'è l'abilità di base della classe, che resta sempre.

## 3.3 Punti, gradi e libri
4 punti al livello 5, poi 1 per livello e 5 in regalo dalla storia (10, 20, 30, 40, 50). Ogni abilità arriva a 10 con i punti, poi cresce di grado:

<!-- TABELLA:gradi -->
| Grado | Come si ottiene | Livello minimo | Potenza del danno |
|---|---|---|---|
| Livelli 1-10 | 1 punto abilità per livello | 5 | x1,00 → x1,36 |
| **C** (bronzo) | automatico quando metti il decimo punto | 11 | x1,50 → x1,73 mentre leggi |
| **B** (argento) | 10 letture riuscite di quell'abilità (7 volte su 10) | 25 | x1,75 → x2,07; scegli la variante |
| **A** (oro) | altre 10 letture riuscite (5 volte su 10) | 45 | x2,10 → x2,46; effetti ricchi |
| **S** (luce del regno) | 10 Pietre del Ricordo | 75 | x2,50; effetto unico e bordo animato |
<!-- /TABELLA -->

- **Una lettura può fallire** (Daniele, 25/12/2026). Un libro a lettura; riesce **7 volte su 10** verso il grado B e **5 su 10** verso il grado A. Il libro si consuma sempre; **i passi fatti e il grado non scendono mai**. In media servono 14 libri per B e altri 20 per A. La finestra dice la probabilità prima di leggere. Il caso lo decide il server.
- **L'attesa** tra due letture della stessa abilità è di 8 ore, anche se va male, e si salta con l'Incenso della Mente Lucida (solo dal gioco). Quanti giorni ne escono (in media, senza Incenso; le abilità si leggono in parallelo):

| Letture al giorno per abilità | Fino a B | Da B ad A | In tutto |
|---|---|---|---|
| 1 (una sessione al giorno) | 14 giorni (1 su 10 ne aspetta più di 18) | 20 giorni (1 su 10 più di 26) | circa 5 settimane |
| 2 (mattina e sera) | 7 giorni | 10 giorni | circa 2 settimane e mezza |
| 3 (il massimo, ogni 8 ore) | 4-5 giorni | 6-7 giorni | circa 11 giorni |

- Nel gioco di riferimento i libri falliscono sette volte su dieci e si aspetta un giorno: è uno dei punti più odiati. Qui riesce almeno una volta su due e non si torna mai indietro.
- **Le Pietre del Ricordo** (grado S) hanno il 50% di riuscita, costano 300 punti Fama e dopo 2 fallimenti la terza riesce per forza.
- **Dove si trovano i libri**: Pietre Mistiche (sempre uno, di una classe a caso tra tutte), mostri dal 15, dungeon, mercato. Libro generico scambiabile dal Saggio: 3 libri qualsiasi = 1 a scelta.
- **Si vede il grado**: C bronzo (più colore), B argento (scie e particelle), A oro (forme più ricche, suono più pieno), S con il bordo animato nel colore del regno. L'area colpita non cambia mai con il grado, così in PvP non ci sono sorprese.
- **La lettera del grado** sta piccola in un angolo dell'icona, una volta sola.

## 3.4 Tutte le abilità
Il danno è il totale dell'abilità al livello 1 in multipli dell'attacco; cresce con la potenza della tabella sopra. Il mana è in percentuale del massimo.

<!-- TABELLA:abilita -->
### Guerriero

Mischia, resiste e apre la strada. Armi: spada (portata 2,6 m, danno x0,80, 2,00 colpi al secondo), spadone (portata 3,0 m, danno x0,98, 1,75 colpi al secondo).

**Abilità di base (livello 2): Colpo Spaccaguardia**, cono 90°, 3 m, danno x1,6, ricarica 5 s.

#### Via della Lama (danno e velocità; colori: oro e acciaio)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Ruota della Tempesta** | cerchio attorno a sé, raggio 4 | x1,9 | 3 | 8 s | 7% | Gira con la lama e colpisce tutti attorno; all'ultimo giro attira i nemici di un metro. Ci si può muovere piano. | Occhio della Tempesta: raggio 5,5 e danno -12%<br>Tempesta Lunga: due giri in più, ricarica +2 s |
| **Carica del Leone** | linea 9 m, larga 2 | x1,8 | 1 | 10 s | 6% | Scatta in avanti e travolge chi trova: i mostri normali cadono, gli altri barcollano. | Balzo del Leone: due cariche con danno -30% l'una<br>Zanne del Leone: i nemici colpiti perdono il 10% di difesa per 5 s |
| **Fendente del Sole** | cono 100°, 5 m | x3,1 | 1 | 12 s | 9% | Alza la lama e la abbatte: una colonna di luce apre il terreno davanti. +20% contro chi è a terra, stordito o rallentato. | Sole Alto: colpisce anche una seconda fila fino a 8 m, danno -15%<br>Sole Rosso: lascia a terra una striscia di fuoco per 4 s |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Furia Guerriera** | sé | 60 s | 75 s | velocità attacco +10% / +15,5% / +17% / +20% / +24%<br>corsa +5% / +7,5% / +8,5% / +9,5% / +12%<br>difesa -10% / -10% / -8% / -6% / -5% | Colpisce e corre più veloce, ma si scopre. | Furia Fredda: niente perdita di difesa, velocità ridotta di un terzo<br>Furia Cieca: ogni uccisione allunga la furia di 2 s (massimo 90) |
| **Lama Ardente** | sé | 90 s | 90 s | attacco +8% / +12% / +17% / +19,5% / +24,5% | La lama si accende: più attacco, e i colpi base lasciano scie di fuoco. | Lama del Gruppo: metà effetto anche ai compagni entro 12 m<br>Lama Profonda: +6% critico finché dura |

**Arte Suprema (livello 70, ricarica 180 s):** Alba di Mille Lame: per 6 secondi ogni colpo ripete un'eco di luce al 50%.

#### Via dello Scudo (difesa e controllo; colori: bronzo e blu scuro)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Urlo di Guerra** | cerchio attorno a sé, raggio 5 | x1,65 | 1 | 14 s | 7% | Un'onda respinge i nemici e li provoca: i mostri attaccano te per 4 secondi e fanno il 10% di danno in meno per 6. | Urlo Profondo: attira invece di respingere<br>Urlo Fraterno: i compagni vicini prendono uno scudo pari al 6% della tua vita |
| **Pestone Sismico** | cerchio attorno a sé, raggio 4,5 | x2,5 | 1 | 10 s | 7% | Colpisce il terreno: rallenta del 40% per 3 secondi, con il 25% di probabilità di stordire 1 secondo. | Faglia: diventa una linea di 10 m davanti a te<br>Scossa Doppia: seconda onda dopo 1 s con metà danno |
| **Affondo Ruggente** | cono 90°, 4,5 m | x2,35 | 2 | 9 s | 7% | Un passo avanti di 3 metri e due colpi larghi che spezzano la guardia: il bersaglio perde il 15% di difesa per 5 secondi. | Affondo Largo: cono di 150°<br>Affondo Vitale: recuperi il 3% della vita per ogni nemico colpito (massimo 9%) |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Pelle di Bronzo** | sé | 90 s | 90 s | difesa +12% / +16% / +22% / +34% / +50% | La pelle prende il colore del bronzo. Dal grado A non si può essere gettati a terra. | Bronzo Vivo: riflette l'8% del danno in mischia<br>Bronzo Leggero: difesa ridotta di un quarto, corsa +8% |
| **Spirito Indomito** | sé | 12 s | 60 s | vita al secondo +1% / +1,1% / +1,4% / +2% / +2,6% | Per 12 secondi recupera vita ogni secondo, anche sotto attacco. | Ultimo Baluardo: si attiva da solo una volta quando scendi sotto il 15%<br>Spirito Condiviso: metà effetto ai compagni entro 10 m |

**Arte Suprema (livello 70, ricarica 180 s):** Muro dell'Impero: scudo gigante davanti, i compagni dietro subiscono -40% per 6 secondi.

### Ninja

Veloce, critico, da vicino o da lontano. Armi: pugnali (portata 2,2 m, danno x0,75, 2,50 colpi al secondo, colpo normale x0,80, abilità della Via del Pugnale x1,15), arco (portata 14,0 m, danno x0,91, 1,70 colpi al secondo), spada (portata 2,6 m, danno x0,75, 1,80 colpi al secondo, colpo normale x1,25).

**Abilità di base (livello 2): Lama Volante**, proiettile 9 m, danno x1,5, ricarica 5 s.

#### Via del Pugnale (agguati e colpi rapidi; colori: verde acqua e argento)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Lame Gemelle** | cono 85°, 3,5 m | x3,0 | 5 | 7 s | 6% | Cinque tagli velocissimi davanti a sé. | Lame Fitte: otto tagli, stesso danno, il critico conta di più<br>Lame Lunghe: portata 5 m, danno -10% |
| **Passo d'Ombra** | bersaglio entro 10 m | x1,35 | 1 | 9 s | 6% | Sparisce e riappare alle spalle del bersaglio colpendolo; da dietro il critico sale del 30%. | Ritorno: ripremi entro 3 s per tornare dov'eri<br>Doppio Passo: due cariche, danno -25% |
| **Pioggia di Lame** | cerchio attorno a sé, raggio 4,5 | x2,85 | 8 | 11 s | 8% | Un ventaglio di lame in tutte le direzioni. | Lame Ferme: le lame restano a terra 4 s e feriscono chi ci passa<br>Vento di Lame: ti sposti a corsa piena mentre la lanci |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Velo della Notte** | sé | 45 s | 60 s | critico +6% / +12,5% / +13,5% / +16% / +21%<br>corsa +8% / +15% / +15,5% / +17% / +21% | Più critico e più corsa. Per i primi 3 secondi i nemici non possono agganciarti come bersaglio. | Notte Lunga: non agganciabile per 5 s, bonus critico dimezzato<br>Notte Affilata: il primo colpo dal velo è sempre critico |
| **Veleno Lunare** | sé | 60 s | 75 s | attacco +6% / +10,5% / +11,5% / +13% / +17,5%<br>furto vita +2% / +4% / +4,5% / +5% / +7% | Le lame avvelenano: 2% dell'attacco al secondo per 5 secondi. | Veleno Denso: il veleno si somma fino a 3 volte<br>Veleno Sottile: riduce le cure ricevute dal bersaglio del 25% |

**Arte Suprema (livello 70, ricarica 180 s):** Danza della Luna Nuova: salti fra 6 nemici, non puoi essere colpito mentre salti.

#### Via dell'Arco (distanza e precisione; colori: blu notte e argento)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Freccia Perforante** | linea 16 m, larga 1 | x2,6 | 1 | 7 s | 6% | Una freccia pesante che attraversa i nemici e ignora il 20% della difesa. | Freccia Caricata: tienila premuta 1 s per +40% di danno<br>Freccia a Rampino: attira il primo colpito di 4 m |
| **Raffica** | ventaglio 45°, 14 m | x1,75 | 5 | 8 s | 6% | Cinque frecce a ventaglio. | Raffica Stretta: tutte le frecce su un bersaglio, danno -10%<br>Raffica in Salto: salti indietro di 5 m mentre tiri |
| **Cielo di Frecce** | area raggio 4 fino a 14 m | x2,45 | 6 | 14 s | 9% | Una nube di frecce cade per 3 secondi e rallenta del 25%. | Cielo Aperto: raggio 6, danno -20%<br>Cielo che Segue: l'area segue il bersaglio lentamente |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Occhio del Falco** | sé | 60 s | 75 s | critico +6% / +11,5% / +12,5% / +13,5% / +16,5%<br>attacco +4% / +7% / +7,5% / +8% / +10% | Più critico e più attacco, portata +2 m. | Occhio Fermo: se resti fermo 1 s il danno sale dell'8%<br>Occhio del Branco: segna un bersaglio, tutto il gruppo gli fa +5% |
| **Respiro del Vento** | sé, e metà effetto al gruppo entro 20 m | 60 s | 75 s | velocità attacco +8% / +13% / +15% / +17% / +20%<br>corsa +8% / +12% / +13,5% / +14,5% / +16% | Il vento porta braccia e gambe. | Vento Alto: una schivata in più finché dura<br>Vento di Squadra: effetto pieno al gruppo, durata dimezzata |

**Arte Suprema (livello 70, ricarica 180 s):** Pioggia dell'Equinozio: area di 8 m per 5 secondi, i nemici non possono curarsi.

### Eclissario

Ombra e magia bianca, ruba vita e spezza le difese. Armi: spada (portata 2,6 m, danno x0,80, 2,00 colpi al secondo).

**Abilità di base (livello 2): Morso d'Ombra**, cono 80°, 4 m, danno x1,6, ricarica 5 s.

#### Via dell'Ombra (mischia che consuma; colori: viola scuro e cremisi)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Artiglio Spettrale** | cono 110°, 5 m | x2,35 | 1 | 8 s | 7% | Un artiglio d'ombra si allunga dalla lama e brucia il 3% del mana dei nemici. | Artiglio Doppio: due artigli, il secondo con metà danno<br>Artiglio Affamato: recuperi il mana che bruci |
| **Balzo Infernale** | salto fino a 10 m, area raggio 3 | x1,75 | 1 | 11 s | 7% | Salta sul punto scelto e rallenta del 30% chi sta sotto. | Balzo Profondo: attira i nemici al centro<br>Balzo Rapido: ricarica -3 s, danno -20% |
| **Esplosione d'Ombra** | cerchio attorno a sé, raggio 4,5 | x2,15 | 1 | 10 s | 8% | L'ombra scoppia attorno: 25% di probabilità di togliere un potenziamento ai nemici. | Ombra Lenta: scoppia dopo 1 s ma toglie sempre un potenziamento<br>Ombra Larga: raggio 6, danno -12% |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Lama Vorace** | sé | 60 s | 75 s | attacco +7% / +12,5% / +14,5% / +17% / +18,5%<br>furto vita +3% / +5,5% / +6% / +7% / +7,5% | La lama beve quello che ferisce. | Fame Fredda: ruba mana invece di vita<br>Fame Rossa: sotto il 40% di vita il furto raddoppia |
| **Guscio d'Ombra** | sé | 60 s | 75 s | difesa +8% / +14,5% / +17,5% / +21,5% / +23%<br>riflesso +4% / +6% / +8% / +10% / +11% | Un guscio scuro para e restituisce una parte del danno. | Guscio Spinoso: riflesso raddoppiato, difesa dimezzata<br>Guscio Fragile: assorbe un colpo intero ogni 12 s |

**Arte Suprema (livello 70, ricarica 180 s):** Eclisse di Lame: per 8 secondi il danno che fai cura anche i compagni vicini.

#### Via della Luce (magia a distanza; colori: luce chiara su blu notte, bordo azzurro)

**Colpo base di questa Via: Schegge di luce**, portata 11 m, danno x0,81, 1,60 colpi al secondo. Dalla lama partono schegge di luce fino a 11 metri: chi segue questa Via combatte da lontano anche con il colpo base.

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Astro Bianco** | proiettile 15 m, scoppio raggio 2,5 | x1,8 | 1 | 6 s | 8% | Una sfera di magia bianca che scoppia sul primo nemico. | Astro Lento: attraversa tutti e scoppia in fondo<br>Tre Astri: tre sfere piccole che cercano il bersaglio |
| **Fiamma Pallida** | area raggio 3,5 fino a 14 m | x3,15 | 7 | 10 s | 9% | Un fuoco chiaro che ferisce. Metà del danno subito, l'altra metà come bruciatura in 6 secondi. | Fiamma Ferma: l'area resta a terra 5 s<br>Fiamma Avida: ogni nemico che brucia ti ridà l'1% di mana al secondo |
| **Riflessi Taglienti** | catena fino a 4 nemici, 14 m | x2,65 | 1 | 12 s | 9% | Schegge di luce rimbalzano da un nemico all'altro (-15% a ogni salto) e tolgono il 10% di difesa per 6 secondi. | Riflessi Fedeli: tornano sul primo bersaglio<br>Riflessi Abbaglianti: impediscono le abilità per 1 s (PvP 0,6 s) |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Velo di Perla** | sé | 60 s | 75 s | difesa +8% / +17% / +18% / +19,5% / +21%<br>vita al secondo +0,3% / +0,6% / +0,7% / +0,8% / +0,9% | Una luce di perla ti avvolge: difesa e un filo di vita. | Velo di Mana: un quinto del danno lo paga il mana<br>Velo Leggero: puoi lanciare le magie camminando a passo pieno |
| **Patto dell'Alba** | sé | 45 s | 60 s | attacco +10% / +20% / +21,5% / +23% / +24,5%<br>furto vita +2% / +5% / +5,5% / +6,5% / +7% | Paga il 5% della vita: la luce rende le tue magie molto più forti. | Patto Antico: costa il 10% e dura il doppio<br>Patto Lieve: non costa vita, bonus ridotto di un terzo |

**Arte Suprema (livello 70, ricarica 180 s):** Cuore di Stella: una sfera di luce attira tutti i nemici in 7 m e poi collassa.

### Sciamana

Cura, potenzia i compagni, colpisce con fuoco e fulmini. Armi: campana (portata 12,0 m, danno x1,31, 1,75 colpi al secondo), ventaglio (portata 8,0 m, danno x0,83, 1,90 colpi al secondo).

**Abilità di base (livello 2): Scintilla Sacra**, proiettile 10 m, danno x1,5, ricarica 5 s.

#### Via della Fenice (fuoco e potenziamenti per il gruppo; colori: arancio, rosso e oro)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Alito di Fuoco** | cono 60°, 7 m | x2,3 | 4 | 6 s | 6% | Un soffio di fuoco davanti a sé che lascia una bruciatura leggera per 4 secondi. | Alito Lungo: 10 m, cono 35°<br>Alito Vivo: ti muovi mentre soffi |
| **Furia di Brace** | cerchio attorno a sé, raggio 5 | x1,8 | 1 | 9 s | 7% | Le braci esplodono e respingono. | Braci Ferme: restano a terra 5 s<br>Braci Amiche: i compagni nell'area recuperano il 5% di vita |
| **Fenice Nascente** | linea 16 m, larga 3 | x3,0 | 1 | 12 s | 10% | Una fenice di fuoco attraversa il campo. | Fenice che Torna: ripassa indietro con metà danno<br>Fenice Protettrice: chi attraversa tra i compagni prende uno scudo del 6% |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Scudo di Giada** | sé e gruppo entro 15 m | 120 s | 20 s | difesa +8% / +17% / +19% / +22,5% / +24% | Piastre di giada girano attorno ai compagni. | Giada Viva: rigenera lo 0,4% di vita al secondo<br>Giada Dura: assorbe il primo controllo ogni 20 s |
| **Ardore della Fenice** | sé e gruppo entro 15 m | 120 s | 20 s | attacco +6% / +12,5% / +13,5% / +17,5% / +20% | Il fuoco sale sulle armi dei compagni. | Ardore Preciso: metà attacco, +6% critico<br>Ardore Rapido: metà attacco, +8% velocità d'attacco |

**Arte Suprema (livello 70, ricarica 180 s):** Rinascita: rialza un compagno caduto con il 40% di vita, o esplode se sei tu a cadere.

#### Via del Fulmine (cure e fulmini; colori: azzurro, bianco e oro chiaro)

| Attacco | Forma | Danno | Colpi | Ricarica | Mana | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|---|
| **Saetta Errante** | catena fino a 5 nemici, 13 m | x2,25 | 1 | 7 s | 6% | Un fulmine che salta da un nemico all'altro (-10% a ogni salto). | Saetta Fedele: può rimbalzare due volte sullo stesso nemico<br>Saetta Gentile: ogni salto cura dell'1% il compagno più ferito |
| **Tempesta** | area raggio 4,5 fino a 14 m | x2,15 | 5 | 13 s | 9% | Cinque fulmini in 3 secondi, ognuno con il 15% di probabilità di stordire 0,8 secondi. | Tempesta Mobile: segue il bersaglio<br>Tempesta Fitta: raggio 3, danno +20% |
| **Lancia di Luce** | proiettile 18 m | x2,2 | 1 | 8 s | 7% | Una lancia di luce su un solo nemico. | Lancia che Segna: il bersaglio subisce +8% da tutti per 5 s<br>Lancia Doppia: due lance, la seconda dopo 1 s |

| Potenziamento | Su chi | Durata | Ricarica | Effetto livello 1 / C / B / A / S | Cosa fa | Varianti al grado B (se ne sceglie una) |
|---|---|---|---|---|---|---|
| **Fonte di Vita** | sé o compagno entro 18 m | subito | 16 s | cura 18% / 24% / 30% / 35,5% / 46,5% della vita | Ridà subito una parte della vita massima e toglie un effetto negativo. In PvP cura il 40% in meno. | Fonte Larga: cura tutto il gruppo entro 12 m con metà effetto<br>Fonte Lunga: metà subito, il resto (+30%) in 8 s |
| **Ali di Seta** | sé e gruppo entro 15 m | 120 s | 20 s | velocità attacco +6% / +12% / +13,5% / +21% / +22,5%<br>corsa +8% / +14,5% / +15,5% / +22% / +22,5% | Ali leggere di seta e luce: tutti più veloci. | Ali Forti: +10 punti al ritmo di rigenerazione del mana<br>Ali Libere: toglie i rallentamenti quando la lanci |

**Arte Suprema (livello 70, ricarica 180 s):** Trono del Tuono: 6 secondi di fulmini attorno a te e cura del gruppo del 3% al secondo.
<!-- /TABELLA -->

**Come si sommano i potenziamenti**: i due della tua Via si sommano tra loro. Di quelli ricevuti dai compagni conta solo il più alto per ogni caratteristica, e si aggiunge ai tuoi. In totale mai oltre +75% per una caratteristica.

## 3.5 Le varianti
Al grado B ogni abilità ne propone due: se ne tiene una, si cambia gratis dal Maestro delle Vie. Con 5 abilità sono 32 combinazioni per Via: due Guerrieri della stessa Via possono giocare in modo diverso. Le varianti cambiano **come** si usa l'abilità, quasi mai quanto danno fa.

## 3.6 Altre abilità di personaggio
| Abilità | Da quando | Come cresce | Cosa dà |
|---|---|---|---|
| **Combo** | 30 e 50 | missione | quarto e quinto colpo della sequenza base |
| **Comando** | 20 | Trattato di Comando, sempre riuscito | ruoli del gruppo, Richiamo (docs/01) |
| **Maschere** (trasformazioni) | 45 | uccidendo la specie | per 5 minuti diventi un mostro già sconfitto 500 volte, con 2 sue mosse. Solo contro i mostri, mai in arena. Sono 12 maschere, collezione e divertimento |
| **Lingue** | 30 | parlando e facendo missioni a Porto Franco | capisci un po' alla volta la chat dell'altro regno; prima vedi rune |
| **Equitazione** | 25 | docs/14 | attacchi in sella |
| **Mestieri** | 10-30 | docs/14 | pesca, miniera, erbe, cucina |

Le abilità di resistenza (contro magie, frecce, agguati) che altrove diventano un secondo lavoro qui non esistono come libri: la difesa si gioca con schivata, posizione e Incisioni.

## 3.7 Preset
Tre pagine di abilità, varianti, caratteristiche ed equipaggiamento (caccia, gruppo, PvP). Si cambia con un tocco fuori dal combattimento. Con il preset si salva anche la disposizione dei pulsanti.

## 3.8 Come si costruisce un effetto (vale per tutte)
Ogni abilità ha 5 momenti: **preparazione** (0,15-0,4 s, il corpo carica), **colpo**, **impatto** (scintille, luce, piccola scossa, fermo immagine di 30-60 ms), **coda** (scia che si dissolve), **suono** a tre strati (gesto, materia, magia). Regole:
- Colore dell'abilità, mai bianco pieno. Bordo luminoso e centro trasparente: il personaggio si vede sempre.
- Simboli solo orientali e inventati da noi. Mai pentagrammi.
- Massimo 400 particelle vicine a schermo in qualità media, 80 in bassa. Le particelle dei compagni al 60%, regolabile fino a 0.
- Le abilità nemiche che si possono schivare hanno sempre il segnale a terra (docs/04).
- Tempo minimo per ogni abilità: scheda disegnata, blocco con forme semplici, animazione, effetto, suono, prova in PvP, revisore.

## 3.9 Quando è fatto
- Ogni abilità fa quello che dice la scheda e la prova automatica confronta danno, ricarica, area e durata con `dati/classi.json`.
- Le otto Vie, simulate 1 contro 1 con lo stesso equipaggiamento, vincono tra il 44% e il 56% delle volte contro la media delle altre.
- Da spento, ogni effetto si riconosce dalla sola forma in un'immagine in bianco e nero.
