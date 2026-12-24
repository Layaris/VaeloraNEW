# Le immagini di riferimento

> **Queste due immagini sono la fonte di verità per la grafica.** Quando un testo e un'immagine dicono cose diverse, vince l'immagine. Quando un nostro risultato e un'immagine sono diversi, si cambia il nostro risultato.

Le ha date Daniele. Tutto quello che si costruisce (personaggi, edifici, luce, interfaccia) si giudica mettendolo **accanto** a queste, alla stessa grandezza, con `strumenti/confronto.py`.

| File | Che cos'è | Misure |
|---|---|---|
| `daniele/personaggio-concept.png` | tavola del Guerriero: fronte, retro, profilo, due varianti di armatura (pesante e incandescente, fronte e retro) e sei dettagli | 1536 x 1024 |
| `daniele/villaggio-concept.png` | il villaggio visto in gioco, con personaggio di spalle e interfaccia completa | 1672 x 941 |
| `daniele/tavola-obiettivo.png` | riassunto in una sola immagine, da tenere aperto mentre si lavora | 1600 x 906 |
| `daniele/dettagli/*.png` | 27 ritagli esatti delle due immagini, senza ritocchi né ingrandimenti | varie |
| `confronto-metin2/` | cartella separata per screenshot di grafica vecchia, solo come paragone (vedi il suo LEGGIMI) | - |

Daniele aveva caricato anche una terza immagine: è identica al villaggio, pixel per pixel, quindi non è ripetuta qui.

Le misure e i colori sotto sono presi dai pixel con uno script. Dove c'è scritto **stima** è una nostra interpretazione.

---

## 1. La tavola del personaggio

### 1.1 Impressione
Un guerriero orientale adulto, forte, calmo, pericoloso. Realistico-eroico: anatomia vera, un po' più larga del normale, volto da persona e non da manichino. Costume ricco, vissuto, a strati: si capisce di che materiale è ogni pezzo e come è allacciato. Niente fumetto, niente testa grande, niente forme semplici.

### 1.2 Luce
- Studio morbido su fondo neutro caldo, da `#5F4F44` in alto a `#856750` in basso, con chiarore dietro la figura.
- **Luce principale** calda, dall'alto a sinistra di chi guarda, morbida. **Due controluce** ai lati: un filo chiaro disegna il bordo di braccia, spalle e gambe e stacca la figura dal fondo.
- Contrasto alto ma leggibile: il nero non è mai pieno, dentro le ombre si vede ancora la materia.
- Questa è la luce da rifare nella **stanza di prova** dei modelli, prima di metterli nel mondo.

### 1.3 Proporzioni
| Misura | Valore |
|---|---|
| Altezza in teste (cranio-mento) | 7,6 in posa, circa 7,8 a gambe unite (stima) |
| Larghezza spalle, da deltoide a deltoide | 2,3 teste |
| Larghezza alla cintura | 1,3 teste |
| Rapporto spalle / vita | circa 1,8 |
| Lunghezza del bracciale | circa 1 testa |
| Volto | mandibola squadrata, zigomi alti, naso dritto, sopracciglia basse e folte, occhi scuri leggermente a mandorla, segno sottile di cicatrice sulla guancia a sinistra di chi guarda |
| Capelli | corti, neri, a ciocche appuntite spettinate, ciuffo sulla fronte, altezza extra sul cranio circa 1/6 di testa |

**Dove cade ogni pezzo** (0% = cima del cranio, 100% = suola, misurato sul retro):

| Pezzo | Da | A |
|---|---|---|
| Colletto alto | 11% | 13% |
| Linea delle spalle del gilet | 15% | - |
| Cintura di cuoio con fibbia | 31% | 36% |
| Corda rossa annodata | 37% | 40% |
| Falde di cuoio a lamelle sui fianchi | 38% | 50% |
| Bracciali | 32% | 45% |
| Teli rossi e blu ricamati | 40% | 65% (davanti fino al 75%) |
| Pantaloni a sbuffo | 38% | 75% |
| Ginocchiera e cinghie | 73% | 79% |
| Schiniere | 76% | 92% |
| Stivale | 92% | 100% |

### 1.4 Silhouette (riconoscibile tutta nera)
1. Triangolo rovesciato: spalle larghe e nude, vita stretta e fasciata.
2. Campana: falde e teli che si aprono dai fianchi, orli strappati.
3. Pantaloni a palloncino, poi gambe strette e piede largo corazzato.
4. Sciabola lunga che rompe il profilo verso il basso.
5. Ciocche a punta sulla testa.

### 1.5 Materiali, pezzo per pezzo
| Pezzo | Materia | Come risponde alla luce | Colore a schermo (medio / ombra / luce) | Colore di partenza del materiale (stima) |
|---|---|---|---|---|
| Pelle | pelle vera, vene e muscoli leggibili, leggera lucentezza da sudore su spalle e avambracci | morbida, bordo caldo nelle ombre, riflesso largo | `#C78A62` / `#9F6844` / `#DAA680` | `#C08A68` |
| Capelli | ciocche separate, punte fini | nero caldo, riflesso stretto marrone | `#1B1310` / `#0D0806` / `#352B25` | `#1C1512` |
| Gilet | stoffa pesante blu notte, trama visibile, usura sui bordi | opaca | `#353640` / `#1D1D23` / `#4D4E57` | `#2B3350` |
| Interno del gilet e bordi | stoffa rosso scuro | opaca, pieghe morbide | `#552118` / `#421811` / `#933B2E` | `#6E1F1A` |
| Ricami | filo d'oro in rilievo, motivi a onda e nuvola | brilla a tratti | `#84624B` / `#3D3940` / `#C29B6B` | `#B08A4E` |
| Fasce incrociate, cintura | cuoio marrone rossiccio, cuciture, borchie | mezzo lucido, graffi più chiari | `#48251A` / `#221411` / `#795139` | `#4A2A1C` |
| Corpetto, stivali | cuoio nero spesso | mezzo lucido, riflesso largo e morbido | `#211915` / `#0B0705` / `#6B4C34` | `#1E1A18` |
| Fibbia, borchie, bordi, placche | bronzo dorato antico, scuro nelle cavità | metallo, riflessi caldi e irregolari | `#442C1B` / `#100704` / `#DBC39E` | `#B08D57` metallo |
| Corda in vita | corda rossa intrecciata con fermagli dorati e frange | opaca | `#5E2D1E` / `#1C0A06` / `#8E4B30` | `#7A2A20` |
| Falde | cuoio a lamelle, chiodi, bordo metallico | mezzo lucido | `#562E22` / `#3A1E16` / `#6E4838` | `#5A3022` |
| Pannello rosso posteriore | stoffa pesante, orlo ricamato in oro | opaca, pieghe verticali | `#71251E` / `#4C1712` / `#893228` | `#7E2620` |
| Pannelli blu | stoffa pesante, orlo ricamato in oro | opaca | `#363742` / `#24242A` / `#454752` | `#2F3A5A` |
| Pantaloni | lana scura | del tutto opaca | `#362C29` / `#27201D` / `#443935` | `#2A2624` |
| Ferro di bracciali e schinieri | ferro brunito con rilievi dorati | metallo, graffi chiari sugli spigoli | `#4D372C` / `#1D110C` / `#AC8E74` | `#6E655C` metallo |
| Lama | acciaio lucido sui fili, campo nero brunito al centro | specchio morbido, graffi lungo il filo | `#977F6C` / `#29211C` / `#E7D9CF` | `#A39C95` metallo |

I colori a schermo hanno già la luce dentro. Nei materiali si parte dall'ultima colonna e si arriva ai colori a schermo **illuminando**, mai dipingendo le ombre sulla texture.

### 1.6 La sciabola
- Lunghezza totale circa 0,64 volte l'altezza del personaggio: 1,15-1,25 m per un uomo di 1,85 m.
- Lama 73% della lunghezza, elsa 27%. Impugnatura fasciata in cuoio nero con striscia rosso scuro.
- Larghezza della lama: 9% della lunghezza totale vicino alla guardia, 15% nel punto più largo, a due terzi verso la punta.
- Dorso dritto con un **gradino**, poi incavo curvo fino a una punta rialzata. Filo inferiore convesso verso la punta.
- Campo centrale nero con **intreccio dorato in rilievo**, attorno due fasce di acciaio chiaro.
- Guardia a quattro punte in bronzo, larga il 17% della lunghezza; pomolo sfaccettato.
- Se la sciabola in mano al personaggio e quella del riquadro non coincidono, vale quella del riquadro.

### 1.7 Le due varianti
| | Pesante (blu e oro) | Incandescente (rosso e nero) |
|---|---|---|
| Che cosa è nel gioco | serie d'armatura alta | aspetto di un equipaggiamento a **+9** |
| Spalle | due strati, teste di bestia dorate, punte corte | teste di bestia con **corna lunghe** che salgono fino all'altezza degli occhi; larghezza totale 41% dell'altezza |
| Petto | stoffa blu, bordi oro larghi, fermagli | cuoio nero a placche, bordi oro, colletto rosso |
| Falde e teli | blu con orlo oro a disegni, integri | neri e rossi, orlo strappato che **arde**, davanti scendono fino all'80% dell'altezza |
| Luce propria | nessuna | bordi, punte, lama e orli emettono da `#D25C37` a `#E2A67B`, più chiari sul filo; scintille piccole e poche |
| Volto e corpo | liberi | liberi: il bagliore sta sul contorno, mai davanti al viso |

Nel gioco l'incandescenza prende il colore del regno: cremisi e oro per Solenne, come nell'immagine; viola e azzurro ghiaccio per Umbrar.
I capelli blu delle varianti sono una possibilità di personalizzazione, non un obbligo.

---

## 2. Il villaggio

### 2.1 Impressione
Una mattina qualunque in un posto vero. Una piazza larga di terra battuta dove si cammina, gente al lavoro, legno vecchio, stoffe al sole, e dietro montagne che sembrano dipinte. Vicino è caldo e ruvido, lontano è azzurro e morbido. È questo contrasto che la rende bella.

### 2.2 Luce e aria
- **Sole** alto da destra, un po' alle spalle di chi guarda: altezza circa 50-60 gradi (stima dalla lunghezza dell'ombra del personaggio), colore bianco caldo.
- **Ombre** nette vicino all'oggetto e appena più morbide lontano, verso sinistra. Dentro l'ombra la terra passa da `#BE9A6F` a `#55493D`: circa **5 a 1** in luminosità vera.
- **Cielo** azzurro pieno `#5C8ACE` in alto, che schiarisce verso l'orizzonte `#98B2DD`; cumuli bianchi con bordo netto `#ADBEE0`-`#B5C4E2` e pancia grigio-azzurra `#5778A7`.
- **Foschia** azzurra solo da lontano: le montagne vanno verso `#5675A4`, la valle dietro il portale verso `#637EA4`. In primo piano aria pulita.
- **Luci calde accese anche di giorno**: fuoco della forgia (centro `#F8B342`, bordi `#DA5422`), lanterna di pietra (`#F8CC71`).
- Tonalità generale: luminosità media bassa (92 su 255), neri caldi, bianchi rari. Saturazione media moderata: ricco, non da cartone.

### 2.3 Colori e materiali
| Cosa | Medio | Ombra | Luce | Note |
|---|---|---|---|---|
| Terra battuta | `#BE9A6F` | `#A7845E` | `#CEA97D` | sassolini, impronte, solchi, chiazze d'erba ai bordi con passaggio irregolare |
| Terra in ombra | `#55493D` | `#3E3726` | `#615549` | - |
| Erba | `#6D722B` | `#52571C` | `#8D923E` | bassa, giallo-verde, rada verso la strada |
| Chiome | `#474D26` | `#262617` | `#747C4F` | foglie singole sui bordi, buchi di cielo, rami visibili |
| Tronchi | `#3E3631` | `#2E2922` | `#765747` | corteccia profonda, contorti |
| Legno del portale | `#483A36` | `#39302F` | `#56453E` | scuro, caldo, vecchio |
| Legno della casa a destra | `#3D3026` | `#211915` | `#5F5142` | travi a vista, grate alle finestre con carta `#605249` |
| Tegole | `#44413F` | `#211F1E` | `#6E6D6D` | grigio ardesia, a file curve, una per una, creste con figure |
| Pietra dei basamenti | `#B09574` | `#7D6B4D` | `#C8B4A1` | bordi consumati |
| Stendardi | `#752321` | `#651A1A` | `#7F2826` | emblema oro `#A96930`, orlo a due punte, legno grezzo |
| Tenda della bancarella | `#C9976B` | `#6E5541` | `#E0B687` | tela a righe, bordo smerlato |
| Stoffe appese | `#773E20`, `#252940`, `#284345` | - | - | rosso, blu, turchese con ricami |

### 2.4 Composizione (in percentuale dello schermo)
| Elemento | Orizzontale | Verticale |
|---|---|---|
| Personaggio | centro al 50% | dal 53,5% all'82%: occupa il **29% dell'altezza** |
| Forgia e casa a sinistra | 0-20% | 8-66% |
| Stendardo vicino | 22-27% | 21-45% |
| Albero gigante | 20-47% | esce dall'alto, base al 50% |
| Portale a tre campate | 47-71% | 26-52% |
| Pinnacoli | cime al 60% e al 74% | dal 3-6% al 30% |
| Casa a due piani | 72-100% | 0-62% |
| Bancarella delle stoffe | 79-100% | 32-76% |
| Cielo visibile | 42-73% | circa l'11% dell'immagine |
| Terreno libero | tutta la larghezza | dal 52% al 94%, circa il 40% dell'immagine |

- **Camera** (stima): dietro il personaggio a 6-7 m, alta circa 3 m, leggermente inclinata verso il basso, campo visivo verticale 50-55 gradi, orizzonte intorno al 40-45% dall'alto.
- **Tre piani** sempre presenti: vicino (forgia, bancarella) che incornicia, medio (piazza, persone, portale), lontano (montagne). La strada porta l'occhio al portale, il portale alle montagne.
- **Vuoto al centro**: lo spazio per muoversi e combattere resta sgombro.
- **Persone** a 6 distanze diverse, ognuna accanto al proprio mestiere.

### 2.5 Architettura
- Orientale classica, inventata da noi: tetti a doppia pendenza con angoli rialzati, creste con piccole figure, mensole di legno a incastro, colonne su basi di pietra.
- Il **portale** ha tre campate: quella centrale alta e larga con tetto proprio, due laterali più basse; pilastri grossi su blocchi di pietra, pannelli intagliati.
- La **forgia** è aperta davanti: piano di pietra con fuoco vivo, incudine, casse, attrezzi, camino, tettoia di assi accanto, gradino di pietra verso la piazza.
- Cose piccole che la rendono viva: lanterna di pietra, staccionata bassa, vasi, casse, legna, rotoli di stoffa, una piccola pagoda sul pendio.

---

## 3. L'interfaccia

Misure in percentuale di larghezza (L) e altezza (A) dello schermo. Tutta l'interfaccia copre circa il 15% dell'immagine: il mondo resta protagonista.

| Elemento | Posizione | Grandezza | Aspetto |
|---|---|---|---|
| Ritratto | centro a 4,1% L, 6% A | diametro 9,8% A | cerchio di metallo scuro con quattro punte, fondo grigio |
| Livello | sull'angolo basso sinistro del ritratto | diametro 3,3% A | disco nero, numero chiaro |
| Barra vita | 7,2-23,3% L, 3,1-4,7% A | - | rosso `#6D0503`-`#810E0C`, numeri al centro "3125 / 3125" |
| Barra mana | 7,2-23,1% L, 5,4-6,8% A | - | blu `#004392`-`#0968B4` |
| Cornice delle barre | finisce a punta a 24,7% L | - | metallo scuro lavorato |
| Potenziamenti attivi | sotto le barre, da 7,4% L | 2,6% A l'uno, passo 1,7% L | quadretti con bordo |
| Minimappa | centro a 94% L, 10,8% A | diametro 19,6% A | anello di metallo con quattro gemme, cono di vista chiaro, freccia bianca e oro |
| Pulsanti della minimappa | sul bordo destro | 2,6-3,4% A | chiudi, avvicina, allontana |
| Targa del luogo | 89,5-98,8% L, 20,9-23,5% A | - | fondo quasi nero `#0E0C0A`, "Villaggio Centrale CH1"; sotto le coordinate |
| Chat | 0,7-28,6% L, 83,4-94,2% A | - | fondo scuro semitrasparente, schede Tutti, Gruppo, Gilda, Commercio, riga per scrivere |
| Barra in basso | tutta la larghezza, dal 94,4% A | 5,6% A | metallo scuro `#191715` con filo sottile chiaro |
| Ruota delle azioni | centro a 34% L | 4,3% L | bussola di metallo |
| Sei abilità | 36,5-62,6% L, 91,4-98,5% A | 7,1% A l'una, passo 4,4% L | cornice doppia con angoli lavorati; numero in basso a destra |
| Pozioni | 63,1-69,4% L | 5,4% A l'una | boccetta rossa e blu, quantità in basso a destra |
| Pulsanti a destra | 84,9-98% L | 4,5% A l'uno, passo 3,3% L | cerchi scuri, icona color osso `#CBB79E`: personaggio, gruppo, borsa, missioni, impostazioni |

- **Icone delle abilità**: dipinte, un gesto o un'arma al centro, energia attorno, un solo colore dominante (rosso `#680B08`, oro `#704A1E`, blu `#1B58AE`, ciano `#315062`, blu-viola `#2B407B`), centro luminoso e angoli scuri.
- **Nomi**: gialli `#EAD35D` per i mercanti, bianchi `#E2E1D6` per gli altri, bordo nero, simbolo del mestiere sopra il nome.
- Sul telefono cambia la disposizione (docs/17), non lo stile.

---

## 4. Che cosa è vincolante e che cosa no

**Vincolante**
- Livello di dettaglio, realismo e ricchezza dei materiali.
- Proporzioni, silhouette e pezzi del costume del Guerriero.
- Luce del villaggio, colori, foschia azzurra, montagne a pinnacolo, alberi enormi, portale, forgia, bancarella, stendardi.
- Stile e disposizione dell'interfaccia su PC.
- Camera e grandezza del personaggio sullo schermo.

**Non vincolante o da non copiare** (difetti e casualità dell'immagine)
- **Scritte illeggibili** sopra due persone e vicino al portale: nel gioco ogni nome è scritto bene.
- Lettere sparse sulle icone delle abilità (S, X) e numeri ripetuti: sui nostri pulsanti c'è un solo numero e un solo grado.
- Punti colorati a caso nella minimappa: da noi ogni segno ha un significato.
- La spada dritta e i capelli raccolti del personaggio nel villaggio: per il costume vale la tavola del personaggio.
- Colpo d'occhio con emblemi generici sugli stendardi: si usa il simbolo del regno (sole con criniera, luna con palco).
- Il nome "Villaggio Centrale": da noi è **Borgo di Lumeria**. "Gilda" diventa **Compagnia**.
- Piccoli errori di prospettiva e di simmetria.
- Il blu e il rosso del costume base non sono i colori dei regni: quelli arrivano con serie della capitale, mantello, stendardo e aura.

---

## 5. I ritagli e come usarli

| Ritaglio | A che cosa serve |
|---|---|
| `fronte`, `retro`, `profilo` | sfondo di lavoro in Blender per le tre viste; controllo di silhouette e posizioni |
| `volto` | scultura del viso, capelli, sopracciglia, cicatrice |
| `petto-e-bordi`, `fibbia`, `bracciale`, `stivale` | scultura ad alto dettaglio e materiali |
| `sciabola` | arma del Guerriero, unica versione valida |
| `variante-pesante-fronte`, `variante-pesante-retro` | seconda serie di armatura |
| `variante-incandescente-fronte`, `variante-incandescente-retro` | aspetto a +9: dove nasce la luce e quanto è forte |
| `forgia`, `casa-destra`, `portale`, `bancarella-stoffe`, `stendardo` | modelli del Borgo |
| `albero-grande`, `montagne-e-cielo`, `terreno` | vegetazione, sfondo, cielo, suolo |
| `personaggio-di-spalle` | camera di gioco: grandezza, ombra a terra, stacco dal fondo |
| `hud-ritratto-e-barre`, `hud-minimappa`, `hud-chat`, `hud-barra-abilita`, `hud-pulsanti` | interfaccia |

In `forgia`, `albero-grande` e `casa-destra` un angolo è coperto dall'interfaccia dell'immagine originale: non è parte del soggetto.

**Metodo**
1. Si apre il ritaglio, si scrive in cinque righe che cosa si vede (forma, materia, colore, luce, usura).
2. Si costruisce il pezzo.
3. Si fotografa il nostro con la stessa inquadratura e una luce simile.
4. Si compone la tavola: `python3 strumenti/confronto.py riferimenti/daniele/dettagli/fibbia.png nostra-fibbia.png confronto-fibbia.png --titolo "Fibbia, giro 1"`.
5. Il revisore dà il voto con la scheda di docs/18. Sotto 85 si rifà.

Queste immagini servono da guida per costruire modelli nostri. Non si usano come texture intere né come sfondi dentro il gioco: al massimo si proiettano piccole zone (ricami, usura) come base da ridipingere.
