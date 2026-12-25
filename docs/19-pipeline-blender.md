# 19. La catena di lavoro Blender: dai disegni di Daniele ai modelli nel gioco

Personaggi, mostri, armi ed edifici sono **nostri** e si fanno in Blender **[D]**. Questo capitolo dice come arrivare a una qualità da tripla A lavorando da soli, con passi piccoli, cancelli severi e controlli automatici. L'obiettivo visivo e la scheda dei voti sono in `docs/18-direzione-artistica.md`.

## 19.1 Prima la verità: perché i primi tentativi sono stati bocciati
Nel progetto precedente i modelli nascevano da cilindri, sfere e cubi messi insieme dal codice, con colori piatti. Daniele li ha bocciati, e aveva ragione. I motivi veri:

| Errore | Regola nuova |
|---|---|
| Corpo costruito con forme semplici | si parte **sempre** da un'anatomia vera (sezione 19.3) |
| Dettagli fatti solo di geometria grossa | ogni pezzo ha una versione scolpita ad alta densità, e il dettaglio si **cuoce** nelle texture |
| Colori uniformi | ogni superficie ha colore, ruvidità, metallo, rilievo e segni d'uso |
| Pieghe assenti o disegnate | le stoffe si **simulano**, poi si fissa la forma migliore |
| Capelli come un casco | ciocche a strisce con trasparenza, almeno tre strati |
| Giudizio a memoria | ogni giro produce una **tavola affiancata** con il riferimento, stessa posa, stessa inquadratura, stessa luce |
| Mostrato troppo presto | niente arriva a Daniele sotto 85 su 100 |

**Regola d'oro: una forma semplice messa insieme dal codice può essere solo un segnaposto grigio, mai un modello finito.**

## 19.2 Gli strumenti (provati, dicembre 2026)
```bash
python3.13 -m venv .venv && . .venv/bin/activate
pip install "bpy==5.3.1" pillow numpy          # Blender come libreria, senza schermo
pip download anny==0.6.2 --no-deps -d base     # contiene il corpo CC0; il .whl si apre con unzip
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer ktx2-encoder sharp
```
- **Motore di scatto**: Cycles su CPU, senza riduzione del rumore (`use_denoising = False`). Uno scatto di controllo 620 x 900 a 24 campioni richiede circa 2 secondi su 4 processori: si può guardare a ogni passo, quindi **si guarda a ogni passo**.
- Quando esporta, la versione Python di Blender scrive due errori su Draco e MeshOptimizer mancanti: si ignorano, la compressione si fa dopo con glTF Transform.
- `use_nodes` avvisa che sparirà in Blender 6: per ora funziona.
- Le versioni si ricontrollano all'inizio del progetto.
- **Siti da sbloccare** nelle impostazioni di rete del progetto, se servono: blender.org (componenti aggiuntivi come MPFB), quaternius.com (animazioni CC0), polyhaven.com e ambientcg.com (texture CC0). Finché sono bloccati si lavora con quello che arriva da PyPI e npm e con texture generate da noi.

## 19.3 Il corpo di partenza
`strumenti/blender/base_umana.py` crea un corpo umano corretto (13.380 vertici, 26.756 triangoli) con scheletro da gioco a 53 ossa e pesi già messi. Dati CC0 del progetto MakeHuman/MPFB contenuti nel pacchetto `anny` (cartella `anny/data/mpfb2`, con la sua licenza dentro).

```bash
python -I strumenti/blender/base_umana.py base/anny/data/mpfb2 guerriero.blend --sesso m --muscoli 1 --eroe 1
python -I strumenti/blender/base_umana.py base/anny/data/mpfb2 sciamana.blend  --sesso f --muscoli 0.6 --peso 0.45
```
**Provato e guardato a occhio** (fronte, tre quarti, retro, più una posa con braccio alzato e ginocchio piegato): le proporzioni sono umane, mani, piedi, volto e orecchie sono giusti, le articolazioni si piegano bene, nessun vertice è senza peso. Con `--eroe 1` spalle, petto, dorso e braccia si avvicinano al guerriero di Daniele.

**Che cosa non è**: non è un personaggio. Mancano occhi (ci sono i fori), denti, capelli, ciglia, muscoli in rilievo, vene, pelle, vestiti. L'altezza è 1,74 m: il guerriero va portato a 1,86 m, la testa leggermente più piccola in proporzione (7,75 teste). Il resto della cartella contiene 900 e più forme per volto e corpo (mascella, zigomi, naso, collo, spalle): si usano per dare a ogni classe un viso proprio.

**Attenzione alle licenze**: lo stesso pacchetto contiene anche una topologia chiamata "smplx" non utilizzabile a fini commerciali. **Non va mai usata.** Solo la cartella `mpfb2`.

## 19.4 La strada di ogni modello
1. **Scheda**: immagini di riferimento ritagliate, misure in metri, elenco dei pezzi, materiali, cosa si deve riconoscere a 40 metri.
2. **Blocco**: forme grandi sul corpo vero. Si controlla solo la sagoma nera.
3. **Scultura** (alta densità, 2-6 milioni di triangoli): forme medie e piccole, pieghe, bordi, cuciture, colpi.
4. **Versione da gioco** (bassa densità): superficie pulita, spigoli dove il corpo si piega.
5. **Mappa UV**: densità costante 10 pixel per centimetro in alta, pezzi specchiati solo dove non si vedono.
6. **Cottura**: il dettaglio della scultura passa nelle texture (rilievo, ombre di contatto, curvatura, spessore, maschere).
7. **Texture**: materiali credibili più pittura.
8. **Ossa e pesi**, poi ossa secondarie per stoffe, capelli, nappe.
9. **Animazioni**.
10. **Livelli di dettaglio, esportazione, compressione, controlli automatici.**
11. **Nel motore**, con la luce vera del gioco.
12. **Tavola di confronto e revisore.**

### Come si scolpisce senza mano, solo con il codice
È il punto più difficile. Le tecniche che funzionano, in ordine di utilità:
- **Rilievo da disegno**: per fibbia, emblema a drago, ricami, incisioni della lama e piastre. Si prende il ritaglio della bozza, si ridisegna come mappa di altezza (bianco sporgente, nero incavato, 2048 pixel), si applica con *Displace* su una superficie molto suddivisa, si rifiniscono i bordi, si cuoce. È il modo migliore per avere ornamenti ricchi e fedeli.
- **Simulazione della stoffa**: gilet, tabarro, pantaloni e fasce cadono davvero sul corpo in posa, con vento leggero e cinghie che stringono. Si provano 6-10 varianti e si fissa la migliore.
- **Gusci**: la parte aderente si ricava dal corpo (copia della superficie, spessore, bordo doppio). Così calza perfettamente.
- **Curve con profilo**: bordi, cordoni intrecciati, cinghie, cornici. Il cordone rosso sono tre curve che si avvolgono.
- **Distribuzione lungo le curve** con i nodi di geometria: borchie, cuciture, lamelle, frange, tegole.
- **Somma di superfici e fusione** (*Remesh* a voxel) per unire muscoli e rocce, poi rilievo a più scale.
- **Consumo**: gli spigoli si rompono con rumore guidato dalla curvatura, mai uniforme.

Se dopo due giri un ornamento non è leggibile, non si aggiunge geometria: si migliora la mappa di altezza.

## 19.5 Il guerriero, pezzo per pezzo
Riferimento: `riferimenti/daniele/personaggio-concept.png` (fronte, retro, profilo, sei dettagli, due varianti). È **il primo modello del progetto** e la misura di tutti gli altri. Triangoli indicati per la qualità Ultra.

| Pezzo | Che cosa si vede nella bozza | Come si fa | Triangoli |
|---|---|---|---|
| **Volto** | uomo sui 25-30 anni, mascella squadrata, sopracciglia folte e inclinate, sguardo fermo, zigomi alti | forme del volto della base più ritocchi; occhi veri (sfera, iride incavata, cornea lucida), ciglia e sopracciglia a strisce; pelle proiettata dal ritaglio del viso e ridipinta senza ombre | 5.000 |
| **Capelli** | neri, corti, a ciuffi mossi verso l'alto, ciocche sulla fronte e davanti alle orecchie | 90-140 ciocche a strisce su 3 strati (base scura, volume, ciuffi sottili), texture con radice scura e riflesso freddo; niente punte tutte uguali | 6.000 |
| **Collo e gilet** | blu scuro vissuto, senza maniche, collo alto rigido aperto a V fino allo sterno, bordo di cuoio bruno con doppia impuntura, filo rosso, pannello rosso sotto le ascelle, ricami oro a volute, borchia rotonda sulla spallina | guscio dal busto, simulazione leggera, bordo a curva, ricami come rilievo da disegno con filo metallico | 4.500 |
| **Schiena** | emblema dorato di un drago attorcigliato con pietra rossa al centro, cinghie incrociate | rilievo da disegno, 30 cm, metallo oro antico, pietra rossa lucida. Drago **disegnato da noi** a partire dalla bozza | 1.500 |
| **Cintura** | due fasce di cuoio con borchie | curve con profilo, borchie distribuite, fori consumati | 1.500 |
| **Fibbia** | testa di belva in oro brunito, fauci aperte, zanne, criniera a fiamma, circa 22 cm | è il pezzo che si guarda di più: modello proprio di 300.000 triangoli dal ritaglio in dettaglio, poi cottura | 2.500 |
| **Fascia rossa** | stoffa e cordoni rossi intrecciati, nodo al fianco, nappe con capi dorati | tre curve attorcigliate più simulazione dei capi; nappe a strisce | 1.800 |
| **Falde** | ai fianchi, due strati: cuoio rosso-bruno con bordo e borchie sopra, lamelle blu con orlo metallico sotto | lamelle distribuite su curva, ognuna leggermente ruotata; attaccate a 2 ossa per lato | 4.000 |
| **Tabarro** | davanti: metà blu e metà rosso con ricami oro e orlo strappato; dietro: pannello rosso centrale e due blu con bordo oro | simulazione, orli strappati con trasparenza, spessore finto sul bordo; 3 catene di ossa davanti e 3 dietro | 3.000 |
| **Pantaloni** | neri, larghi, sbuffo sopra gli stivali, trama fitta con riga rossa laterale | simulazione con elastico alla caviglia, 12 pieghe principali leggibili | 3.500 |
| **Bracciali** | cuoio nero e rosso con cinghie, piastra metallica con muso di belva in rilievo, guanti senza dita | guscio dall'avambraccio, piastra come rilievo da disegno | 3.000 |
| **Schinieri e ginocchiere** | metallo scuro con costa centrale, ginocchiera a punta ornata in oro, cinghie di cuoio | superfici dure con smusso sottile (2-3 mm), ornamenti cotti | 4.000 |
| **Stivali** | cuoio nero, punta e tallone di metallo, suola spessa | guscio dal piede, piastre, usura sulla punta | 2.500 |
| **Sciabola** | lama larga e ricurva che si apre verso la punta, filo chiaro, banda centrale nera con intreccio oro inciso, guardia a croce dorata, impugnatura rossa e nera intrecciata, pomolo a punta | profilo disegnato dal ritaglio, lunghezza 1,10 m, larghezza massima 13 cm; intreccio come rilievo; filo lucido con graffi lungo il taglio | 2.500 |

**Totale circa 45.000 triangoli, più 8.000 per braccia, mani e petto scoperti: 53.000 in Ultra**, dentro il limite di 60.000. Gli altri livelli si ricavano da questo (sezione 19.12). Le parti del corpo coperte si tolgono (sezione 19.7).

**Materiali con i loro numeri**: pelle ruvidità 0,45-0,6 con velo caldo sui bordi; tela 0,85 con trama e velo di luce radente; cuoio 0,5-0,7 con spigoli lucidi; oro antico metallo 1, ruvidità 0,3-0,5, sporco scuro negli incavi; acciaio metallo 1, 0,25-0,45. Colori presi dalla bozza: blu #232F4E, rosso #7E1F1C, cuoio #4A2E20, nero caldo #1D1A19, oro #B08A45.

**Le due varianti della bozza**
- **Pesante blu e oro**: spalliere a testa di drago con spuntoni, petto e schiena a piastre blu con cornici oro, gonna lunga blu con orlo dorato, stessi bracciali più ricchi. È la serie della Capitale (Solenne) da alto livello.
- **Cremisi incandescente (+9)**: stessa armatura in nero e rosso con **crepe che emettono luce**, spuntoni trasparenti rossi sulle spalle, orli che bruciano, scintille. Si fa con una maschera di emissione e un materiale animato nel motore, non con un modello diverso. In Umbrar la luce è viola.

## 19.6 Proiezione dalla tavola di Daniele
La tavola ha fronte, retro e profilo: è il ponte più diretto tra la sua idea e il modello.
1. Camera ortografica allineata a ogni vista; il modello si mette nella stessa posa con le ossa.
2. Si proietta l'immagine sulla superficie e si cuoce il colore nelle UV, pesando ogni vista con l'angolo della superficie.
3. **Si toglie la luce dipinta**: si sottrae la parte sfocata di chiari e scuri e si tiene solo il colore, altrimenti le ombre restano stampate.
4. Le zone mai viste (interno braccia, sotto le falde) si riempiono con il materiale giusto.
5. **Limite onesto**: nella tavola la figura è alta circa 770 pixel, cioè 4 pixel per centimetro. Basta per colori e disposizione, non per la nitidezza. Per viso, fibbia, bracciale, stivali e sciabola si usano i ritagli in dettaglio della fascia bassa; trama, graffi e cuciture si aggiungono con materiali procedurali.

## 19.7 Equipaggiamento a pezzi
- **Uno scheletro solo** per tutti gli umani (53 ossa più le secondarie), due corpi (maschile e femminile), quattro corporature date dalle proporzioni delle ossa.
- **Nove zone del corpo** (testa, collo, busto, braccia, avambracci, mani, bacino, cosce, polpacci e piedi). Ogni vestito dichiara quali zone copre e quelle spariscono: niente pelle che buca la stoffa e triangoli risparmiati.
- **Agganci**: mano destra, mano sinistra, schiena, fianco sinistro, fianco destro, testa, petto, terreno. L'arma si fissa lì, con posizione da riposo e da combattimento.
- Ogni serie è formata da busto, elmo, stivali, bracciali più arma. Le cinture e i gioielli visibili sono dettagli piccoli.
- **Adattamento al corpo femminile**: trasferimento automatico delle forme e dei pesi dal maschile, poi correzione a mano di petto, vita e fianchi. Mai solo ridimensionare.
- Tinta: maschera a 3 canali (stoffa principale, secondaria, metallo) per i colori di regno e le tinture.

## 19.8 Cottura e texture
| Mappa | Contenuto | Formato |
|---|---|---|
| `_bc` | colore senza ombre, trasparenza dove serve | KTX2 ETC1S |
| `_n` | rilievo | KTX2 UASTC |
| `_orm` | ombre di contatto (R), ruvidità (G), metallo (B) | KTX2 ETC1S |
| `_e` | emissione (rune, crepe, +9), solo se serve | KTX2 ETC1S |
| `_m` | maschera tinta | KTX2 ETC1S |

- Cottura in Cycles con gabbia: distanza dei raggi 1-3 cm, pezzi separati per nome per evitare macchie, margine 16 pixel, 64 campioni per le ombre di contatto.
- **Tre letture**: da 10 metri si riconoscono i gruppi di colore, da 4 metri i materiali, da 1 metro i segni d'uso. Se a 10 metri è una macchia, si aumenta il contrasto tra i gruppi, non il dettaglio.
- Usura con una causa: spigoli lucidi dove si tocca, polvere in basso, sporco negli incavi, cuoio che si piega ai gomiti.
- Mai bianco sopra 0,85 né nero sotto 0,02 nel colore.

## 19.9 Capelli
Strisce curve con texture di ciocche (6-8 tipi generati da noi: si disegnano fili sottili su trasparente). Tre strati: cuffia scura, volume, ciuffi. Le direzioni della luce seguono una sfera morbida attorno alla testa, così la massa è unita. Taglio netto della trasparenza più antialias per i telefoni, trasparenza vera solo in Ultra. Ossa per 4-8 ciocche. Letture: articoli di 80.lv in `docs/28-fonti.md`.

## 19.10 Ossa, pesi, movimento secondario
- Massimo **4 influenze** per vertice, normalizzate. Prova obbligatoria con 12 pose estreme (accovacciato, braccia in alto, torsione, calcio, spaccata).
- Ossa di torsione per avambraccio e coscia. Correzione delle spalle con una forma aggiunta quando il braccio supera i 90 gradi.
- **Secondarie**: tabarro 6 catene da 3, falde 2 per lato, fascia e nappe 2 catene da 3, capelli 4-8, mantello 5 catene da 4. Nel motore si muovono con una simulazione semplice a molla con collisione su 6 capsule (cosce, polpacci, busto), solo entro 25 metri; più lontano restano ferme.
- Una stoffa ferma come cartone fa sembrare vecchio qualunque modello: questo passo non si salta.

## 19.11 Animazioni
**Da dove arrivano**: librerie CC0 di Quaternius (UAL1 e UAL2) e catture CMU riadattate (si possono usare nel gioco, non si rivendono come raccolta). Si riportano sul nostro scheletro e **si correggono sempre**: anticipo più marcato, peso, archi della lama, dita, sguardo. I colpi delle abilità si fanno a mano, posa per posa: anticipo, contatto, eccesso, ritorno.

**Comuni a tutti** (secondi): fermo 4,0 x2; fermo in guardia 2,0; camminata 1,0; corsa 0,70; corsa indietro e di lato 0,75; partenza 0,25; arresto 0,30; salto 0,9 in tre parti; caduta 0,5; schivata 0,34 in quattro direzioni; colpito 0,35 in quattro direzioni; barcollo 0,5; a terra e rialzarsi 0,8 + 0,9; morte 1,4 x2; raccolta 0,6; interazione 1,2; salire e scendere di sella 0,6; in sella: passo, galoppo, attacco 0,6; nuoto 1,1; seduto 3,0; 12 emote da 1,5-3.

| Classe | Attacco base (sequenza) | Proprie |
|---|---|---|
| **Guerriero**, spada e scudo | 0,45 / 0,45 / 0,60 / 0,55 / 0,80 | 10 abilità 0,7-1,4; due Arti Supreme 2,0; guardia con scudo |
| **Guerriero**, spadone | 0,55 / 0,55 / 0,75 / 0,65 / 0,95 | corsa con arma sulla spalla |
| **Ninja**, pugnali | 0,38 / 0,38 / 0,50 / 0,45 / 0,70 | corsa bassa, salto all'indietro, 5 abilità 0,4-0,9 |
| **Ninja**, arco | tende e scocca 0,55, tiro in corsa, nuova freccia 0,35 | mira in alto e in basso, 5 abilità 0,6-1,2 |
| **Eclissario**, Via della Lama Oscura | 0,45 / 0,45 / 0,60 / 0,55 / 0,80 | 5 abilità 0,6-1,3 |
| **Eclissario**, Via dell'Eclissi | le stesse, ma ogni fendente lancia una scheggia d'ombra fino a 11 m; versione in corsa | mano sinistra che lancia, 5 abilità 0,6-1,3 |
| **Sciamana** | 0,55 / 0,55 / 0,70 / 0,60 / 0,85 | passo leggero, canti da 0,8 con gesto delle mani, 10 abilità 0,7-1,3 |

- 30 fotogrammi al secondo, poi riduzione delle chiavi. Attacchi sul posto: lo spostamento lo decide il gioco.
- Ogni attacco ha **eventi scritti nel file**: `colpo`, `annullabile`, `scia_inizio`, `scia_fine`, `passo`, `suono`.
- Mostri: elenco minimo per famiglia in `docs/08-mostri-e-boss.md`. I quadrupedi condividono un solo scheletro con proporzioni diverse.
- Prova dei piedi: camera ferma di lato, riferimento a terra, scarto massimo 3 cm per passo.

## 19.12 Quanti triangoli e quante texture
| Cosa | Ultra | Alta | Media | Bassa |
|---|---|---|---|---|
| Personaggio completo, fino a 12 m | 60.000 | 35.000 | 15.000 | 8.000 |
| 12-25 m | 25.000 | 14.000 | 7.000 | 4.000 |
| 25-45 m | 9.000 | 5.000 | 2.500 | 1.500 |
| 45-60 m | 2.500 | 1.500 | 800 | 400 |
| Texture per serie | 2048 | 2048 | 1024 | 512 |
| Mostro normale vicino | 25.000 | 15.000 | 8.000 | 4.000 |
| Boss | 120.000 | 70.000 | 30.000 | 15.000 |
| Arma | 6.000 | 3.500 | 2.000 | 1.000 |
| Edificio grande vicino | 80.000 | 45.000 | 20.000 | 9.000 |
| Albero gigante vicino | 40.000 | 22.000 | 9.000 | 4.000 |
| Materiali per personaggio | 4 | 3 | 2 | 1-2 |

Il modello nasce una volta sola in Ultra; gli altri livelli si generano e si **guardano** uno per uno. Provato: la riduzione automatica a metà e a un quinto mantiene ossa e pesi, ma viso, mani e lama vanno protetti con una maschera.

## 19.13 Il villaggio: kit di costruzione
Riferimento: `riferimenti/daniele/villaggio-concept.png`. Griglia da 2 m, pezzi che si incastrano, tre materiali condivisi (legno, tetto, pietra) su texture 2048 ripetibili più una texture di dettagli. Mai un edificio unico in un solo blocco.

| Gruppo | Pezzi |
|---|---|
| **Tetto** | falda 2 m con tegole vere in rilievo (file concave e convesse), colmo, gronda con dischetti decorati, angolo che si alza, punta scolpita, grondone, travi sotto la gronda |
| **Struttura** | colonna tonda con base di pietra (3 altezze), trave, mensole incastrate a 2 e 3 ordini, architrave intagliato, capriata |
| **Pareti** | intonaco vissuto, tavole, finestra a graticcio con carta illuminata dietro, porta doppia, balaustra |
| **Basi** | zoccolo di pietra, gradini 3 larghezze, lastre, bordo consumato |
| **Portale a tre campate** | campata centrale alta 9 m e larga 7, due laterali più basse, quattro pilastri doppi, tre tetti, colmo con sculture agli estremi. È il punto focale della piazza: modello proprio |
| **Forgia** | casa aperta, focolare in pietra con fuoco, cappa, incudine su ceppo, vasca, rastrelliera, mantice, attrezzi appesi, legna |
| **Bancarella di stoffe** | tenda a righe stinta con frange, tre pertiche di tessuti colorati, banco con 12 rotoli, casse, giare |
| **Arredi** | stendardo rosso con emblema dorato su palo a croce, lanterna di pietra, lanterna di carta, staccionata, casse, botti, giare, pozzo, carretto, cuscini, ruote, sacchi, corde |

- Il legno ha venature che seguono il pezzo, estremità più scure, chiodi, crepe. Le tegole non sono allineate: 2% ruotate, 1% rotte, muschio a nord.
- I rilievi ripetuti (travi, bordi) stanno in una striscia di texture condivisa: dettaglio ricco con pochi triangoli.
- **Solenne e Umbrar** condividono la struttura e cambiano pendenza dei tetti, intagli, colori e luci.
- Ogni edificio ha una versione lontana a pezzo unico con texture cotta (massimo 600 triangoli) e la sua forma semplice per gli urti.

## 19.14 Natura
- **Albero gigante** (quello a sinistra nella bozza): tronco da 1,4 m che si divide basso, rami grossi leggibili, altezza 24 m, chioma a **nuvole separate** con cielo che si vede in mezzo. Rami costruiti con crescita guidata, foglie a strisce con 6-9 foglie ognuna, direzione della luce presa da una sfera attorno a ogni nuvola, tre strati (interno scuro, medio, punte chiare). Colore del vertice per il vento: tronco, ramo, foglia.
- Errori già fatti da non ripetere: chiome come palle lisce, strisce viste di taglio (sotto 0,35 si tagliano), retino a puntini, tronchi che restano soli quando la chioma sparisce, alberi che coprono il personaggio.
- **Pini dei pinnacoli**: contorti, piatti in cima, tre varianti, aggrappati alla roccia.
- **Pinnacoli**: 80-180 m, larghi alla base e stretti in alto, inclinati di 2-6 gradi, in gruppi di 3-5 di altezza diversa, pareti con fessure verticali, muschio a colate, alberi veri sulla cima e sulle sporgenze. Scultura con rumore a più scale più erosione, cottura, tre livelli. Quelli lontani hanno la foschia propria e non quella generale.
- **Rocce**: 12 forme, materiale unico con muschio dall'alto e terra dal basso così si fondono col terreno.
- **Erba e fiori**: 8 ciuffi, 3 altezze, colore preso dal terreno sotto.
- **Terreno**: 8 materiali da 2 m x 2 m a 1024 (terra battuta, erba corta, erba alta, ghiaia, roccia, fango, foglie, sabbia) mescolati con altezza, più una variazione larga che nasconde la ripetizione.

## 19.15 Cartelle, nomi, esportazione
```
art/
  riferimenti/          ritagli e schede
  sorgenti/<gruppo>/<nome>/<nome>.blend + ricetta.py      (la ricetta ricrea il modello da zero)
  uscite/<gruppo>/<nome>/<nome>_l0.glb ... _l3.glb
  tavole/<nome>/giro-01.png ...                            (affiancate al riferimento)
  schede/<nome>.json                                      (misure, budget, voti, licenze)
```
**Nomi**: `chr_guerriero_corpo`, `eqp_braci_busto_m`, `wpn_sciabola_sole`, `mob_lupo_grigio`, `bld_portale_centrale`, `prp_lanterna_pietra`, `nat_albero_gigante_a`. Minuscolo, senza accenti, livello alla fine. Unità: metri. Origine: a terra al centro (armi: nell'impugnatura). Fronte verso -Y in Blender, che diventa +Z nel motore. Trasformazioni applicate.

**Esportazione da Blender**: `export_format='GLB', use_selection=True, export_yup=True, export_influence_nb=4`, animazioni in un file a parte comune a tutti i corpi.

**Compressione** (provata su un corpo con ossa: da 2,49 MB a 0,44 MB, 53 ossa intatte, estensioni `KHR_texture_basisu`, `KHR_mesh_quantization`, `EXT_meshopt_compression`):
```js
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, resample, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { ktx2 } from 'ktx2-encoder/gltf-transform';
import sharp from 'sharp';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const [ingresso, uscita, rapporto = '1'] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(ingresso);
const imageDecoder = async (b) => {
  const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
};
const passi = [dedup(), weld(), resample(), prune()];
if (+rapporto < 1) passi.push(simplify({ simplifier: MeshoptSimplifier, ratio: +rapporto, error: 0.01 }));
passi.push(ktx2({ isUASTC: false, generateMipmap: true, imageDecoder }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await doc.transform(...passi);
await io.write(uscita, doc);
```
Per le mappe `_n` si usa `isUASTC: true` (più grandi ma senza macchie nei riflessi).

## 19.16 La tavola di confronto
A ogni giro lo stesso script produce, senza interventi a mano:
1. **Affiancata**: a sinistra il ritaglio della bozza, a destra il modello nella stessa posa, stessa altezza in pixel, sfondo e luce simili (chiave calda a sinistra, controluce).
2. **Sagoma nera** sovrapposta, con la percentuale di area che coincide (obiettivo 92% per il guerriero).
3. **Giro completo** in 8 viste, più argilla grigia senza texture, più fili.
4. **Tre distanze di gioco** (4, 10, 25 metri) dentro il motore, con la luce della mappa.
5. **Ingrandimenti** di viso, mani, fibbia, orli.

Chi costruisce scrive da solo i tre difetti peggiori **prima** di passare la tavola al revisore.

## 19.17 Controlli automatici su ogni GLB
Si blocca la consegna se uno fallisce: triangoli e materiali entro il budget del livello; tutti i livelli presenti; dimensioni in metri entro ±3% della scheda; origine e verso giusti; nessun vertice senza peso, massimo 4 influenze; nomi giusti e ossa previste; UV dentro i limiti, sovrapposizioni solo se dichiarate; texture a potenza di 2 e formato KTX2; nessuna faccia rovesciata; eventi presenti nelle animazioni; pose estreme senza pelle che esce dai vestiti (conteggio dei vertici del corpo fuori dal guscio); peso del file; riga in `CREDITS.md`; nessun nome vietato (`strumenti/controllo-nomi.mjs`); validatore glTF di Khronos senza errori.

## 19.18 La scala della qualità
| Gradino | Che cosa si consegna | Si passa se |
|---|---|---|
| **0 Scheda** | riferimenti, misure, pezzi | il revisore non trova dettagli dimenticati |
| **1 Blocco** | sagoma e proporzioni | la sagoma coincide al 92% e la classe si riconosce a 40 m |
| **2 Scultura** | argilla grigia | regge un ingrandimento a schermo intero senza colori |
| **3 Gioco** | bassa densità più cottura | a 4 m non si distingue dalla scultura |
| **4 Texture** | materiali finiti | affiancato alla bozza: 80 su 100 |
| **5 Motore** | dentro la mappa vera | 85 su 100 e prestazioni nei limiti |
| **6 Vivo** | animato, con stoffe e suoni | 85 su 100 in una sequenza di 10 secondi |

**Regole di tempo**: massimo 3 giri per gradino; ogni giro corregge al massimo i 3 difetti più gravi; si finisce un modello prima di aprirne un altro; il secondo personaggio inizia solo quando il guerriero è al gradino 6. Il primo eroe costerà molti giri, è normale: costruisce gli strumenti per tutti gli altri.

## 19.19 Se dopo 3 giri il voto resta sotto 85
Ci si ferma e si presenta a Daniele la tavola, il voto, i difetti rimasti e queste strade, con una raccomandazione. **Nessuna si imbocca senza il suo sì.**

| Strada | Pro | Contro |
|---|---|---|
| **A. Altri 3 giri** solo sui due difetti peggiori (consigliata la prima volta) | tutto nostro, nessun costo | tempo |
| **B. Forma di partenza da immagine** con un servizio che trasforma le sue tavole in 3D, poi pulizia, bassa densità, cottura, texture e ossa in Blender | recupera in fretta volumi e volto | un mese di abbonamento (Meshy Pro 20 dollari al mese; il piano gratuito **non** permette di scaricare modelli con texture) oppure crediti di un servizio già collegato; superfici sporche: il lavoro in Blender resta obbligatorio |
| **C. Cambiare soggetto** per coprire il punto debole (elmo, cappuccio, armatura pesante della bozza) | risultato alto subito | il volto si rimanda |
| **D. Un artista** per un solo modello eroe, con cessione completa dei diritti | massima qualità | costo, va scritto un contratto |

**Servizi da non usare**: quelli con piano gratuito solo non commerciale (Tripo gratuito), Hunyuan3D (licenza che esclude l'Unione Europea), TRELLIS 2 (serve una scheda da 24 GB). Condizioni e prezzi si rileggono sempre nel giorno in cui si decide. **Mai pacchetti di modelli comprati [D].**

## 19.20 Mostri: come si evitano le copie
- Lupo, orso, cinghiale e volpe hanno anatomia propria: si modellano su fotografie e misure reali, con muscoli e ossa visibili, pelo a strisce in tre strati su collo, schiena e coda.
- Una variante cambia **almeno due** cose tra sagoma, taglia, materiale, effetto e comportamento. Mai solo il colore.
- Primo mostro: **Lupo Grigio**. Deve far paura da vicino: cicatrici, denti, occhi che riflettono la luce, passo pesante.
- Boss: un modello unico, una sagoma riconoscibile in un secondo, una parte che si rompe.

## 19.21 Quando è fatto
- Il guerriero della bozza è nel gioco, vivo, al gradino 6, con 85 o più dal revisore, e Daniele dice "è lui".
- Da un'unica ricetta si ricrea ogni modello da zero con un comando, in meno di 10 minuti.
- Un pezzo di equipaggiamento nuovo si aggiunge senza toccare corpo, ossa e animazioni.
- Il Borgo di Lumeria, dalla stessa inquadratura della bozza, supera 85 e gira a 60 fotogrammi al secondo su un telefono medio.
- `CREDITS.md` elenca ogni cosa esterna con la sua licenza.
