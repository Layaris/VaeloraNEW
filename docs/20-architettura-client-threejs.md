# 20. Architettura del client (Three.js)

Il client è la parte che si vede e si tocca: disegna il mondo, legge i comandi, anticipa i movimenti e mostra quello che il server ha deciso. Questo capitolo dice com'è fatto, con quali pacchetti, con quali limiti. Il server è in docs/21, le piattaforme in docs/22, la direzione artistica in docs/18, i modelli in docs/19, le misure in docs/25.

**Tre obiettivi, in ordine**: 60 fotogrammi al secondo su un telefono medio, immagine da tripla A su PC, un solo codice per tutti.

## 20.1 Le cartelle
Un solo repository, gestito con gli spazi di lavoro di npm.

```
vaelora/
├─ apps/
│  ├─ client/        il gioco: Vite + TypeScript + Three.js + interfaccia HTML
│  │  └─ src/ { avvio, grafica, mondo, personaggi, effetti, interfaccia, comandi, audio, rete, prove }
│  ├─ server/        il server che decide tutto (docs/21)
│  ├─ mobile/        Android e iOS con Capacitor: solo configurazione e ponti nativi
│  └─ desktop/       Windows, macOS, Linux con Electron: solo configurazione e ponti nativi
├─ packages/
│  ├─ shared/        formule, tipi, costanti, lettura dei dati (parte da strumenti/formule.mjs)
│  ├─ sim/           LA SIMULAZIONE: mondo, mostri, combattimento, gruppi, bottino. Niente grafica, niente rete, niente orologio di sistema
│  └─ protocol/      messaggi tra client e server, codifica binaria, numero di versione
├─ content/          i dati del gioco (nasce da dati/ di questo pacchetto) + testi per lingua
├─ art/              sorgenti Blender e texture originali, script di esportazione (docs/19)
├─ tools/            bilanciamento, tabelle, controlli, scatti, tavole di confronto
└─ docs/             questi documenti
```

**Regole di dipendenza** (controllate da una prova automatica): `sim` usa solo `shared` e `content`; `client` e `server` usano `sim`, `shared`, `protocol`; `mobile` e `desktop` impacchettano il risultato di `client` e non contengono regole di gioco. Nessuno importa da `apps/`.

## 20.2 Pacchetti e versioni
Verificati su npm il 24/12/2026. **Ricontrollare con `npm view <pacchetto> version` prima di installare**, poi bloccare le versioni esatte e aggiornare una volta al mese, un pacchetto alla volta, con gli scatti di confronto.

| A cosa serve | Pacchetto | Versione | Licenza |
|---|---|---|---|
| Motore 3D | `three` con `@types/three` | 0.188.0 (21/12/2026) | MIT |
| Costruzione e avvio rapido | `vite` | 8.4.6 | MIT |
| Linguaggio | `typescript` | 7.1.2 | Apache-2.0 |
| Collisioni nel client | `three-mesh-bvh` | 0.10.1 | MIT |
| Fisica (solo se serve davvero) | `@dimforge/rapier3d-compat` | 0.21.0 | Apache-2.0 |
| Percorsi dei mostri e cammino automatico | `recast-navigation` | 0.44.0 | MIT |
| Istanze con selezione e dettaglio per distanza | `@three.ez/instanced-mesh` | 0.3.16 | MIT |
| Scritte nitide nel mondo | `troika-three-text` | 0.54.0 | MIT |
| Ottimizzazione dei modelli | `@gltf-transform/core`, `/functions`, `/extensions`, `/cli` | 4.5.1 | MIT |
| Compressione della geometria | `meshoptimizer` | 1.3.0 | MIT |
| Texture KTX2 senza programmi esterni | `ktx2-encoder` | 0.6.0 | MIT |
| Stato dell'interfaccia | `zustand` | 5.1.1 | MIT |
| Messaggi rari (borsa, chat, Compagnia) | `msgpackr` | 2.1.4 | MIT |
| Installabile dal browser | `vite-plugin-pwa` | 2.0.0 | MIT |
| Prove | `vitest` 5.1.2, `playwright` 1.66.1 | | MIT, Apache-2.0 |

- **Audio**: Web Audio diretto con un piccolo gestore nostro (docs/23). `howler` 2.2.4 esiste ma è fermo al 2023: solo come riserva.
- **Camera e levetta**: scritte da noi. `camera-controls` 3.1.2 e `nipplejs` 1.0.4 vanno bene per i primi giorni, ma la sensazione del gioco è troppo importante per lasciarla a un pacchetto.
- **Regola**: ogni pacchetto nuovo deve far risparmiare almeno due giorni di lavoro, avere licenza libera e meno di 100 KB compressi, oppure caricarsi solo quando serve. Riga in `CREDITS.md`.
- **Non usiamo un motore già fatto sopra Three.js** (React Three Fiber, editor, sistemi a entità di terzi): il ciclo di gioco deve essere nostro e senza sorprese nella memoria.

## 20.3 Il renderer: la scelta e i rischi
**Direzione**: `WebGPURenderer` (da `three/webgpu`) con materiali e effetti scritti in **TSL** (`three/tsl`), che si traducono da soli in WebGPU e in WebGL2. **La decisione finale si prende con le misure della tappa 0**, non per gusto.

**Fatti raccolti il 24/12/2026**
- La documentazione di Three.js dice ancora che `WebGPURenderer` è sperimentale, "anche se la sua maturità è molto migliorata".
- Se il dispositivo non ha WebGPU passa da solo a WebGL2. Si può forzare con `forceWebGL: true` per le prove.
- L'avvio è **asincrono**: prima di disegnare si aspetta `await renderer.init()`.
- Con `WebGPURenderer` **non funzionano** `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` ed `EffectComposer`. Tutto si scrive in TSL e con `RenderPipeline` (il vecchio nome era `PostProcessing`).
- `PCFSoftShadowMap` è stato tolto da `WebGPURenderer` nella r186: si usa `PCFShadowMap`, altrimenti compare un avviso.
- `Clock` è superato dalla r183: si usa `Timer`.
- `SunLight` (in `three/addons/lights/SunLight.js`) è il sole con ombre a cascata già pronte, adatto agli esterni grandi. Con `WebGPURenderer` va prima registrato: `SunLight.registerNode(SunLightNode)`. Nelle sale chiuse si usano `DirectionalLight` o `SpotLight`.
- In una prova pubblica con 4.000 oggetti separati (r183) il vecchio `WebGLRenderer` costava 4,5 ms di processore per fotogramma e 32 ms per il primo; `WebGPURenderer` 9,7 ms e 167 ms; `WebGPURenderer` forzato su WebGL2 10,3 ms e 344 ms. **Conclusione pratica**: pochi disegni, tutto a istanze, e i materiali si preparano durante il caricamento.
- WebGPU c'è in Chrome e Edge dalla 113, Chrome per Android dalla 121 (Android 12 o superiore, chip Qualcomm e ARM), Safari 26, Firefox 141 su Windows e 145 su Mac con chip Apple. **Dentro le app (WebView Android e WKWebView iOS) non è confermato**: si prova sul dispositivo vero.

**Che cosa si misura nella tappa 0** (stessa scena: 1 mappa di prova da 128 m, 20 personaggi animati, 40 mostri, erba, 1 effetto grande): fotogrammi medi e peggiori, millisecondi di processore e scheda, primo fotogramma, memoria, temperatura dopo 10 minuti. Su: telefono di Daniele, browser del suo PC, app Android.

| Esito | Scelta |
|---|---|
| WebGPU va almeno come WebGL2 sui telefoni e il passaggio automatico è pulito | `WebGPURenderer` ovunque, WebGL2 come rete di sicurezza |
| WebGPU va bene su PC ma sui telefoni il ripiego WebGL2 è lento | `WebGPURenderer` su PC; sui telefoni `WebGLRenderer` con gli stessi materiali TSL tramite `WebGLNodesHandler` (`three/addons/tsl/WebGLNodesHandler.js`), da provare subito |
| Errori gravi non aggirabili | `WebGLRenderer` ovunque, effetti finali semplici, nuovo esame a ogni versione di Three.js |

**Misura del 24/12/2026 e scelta** (`tools/prova-renderer`, 100 personaggi con 53 ossa, 3.000 oggetti, ombre; nel cloud, senza scheda grafica: valgono solo i millisecondi di processore, da confermare sul telefono di Daniele)

| Modo | Processore, metà dei fotogrammi | 95% | Primo fotogramma |
|---|---|---|---|
| `WebGLRenderer` | 3,5 ms | 4,7 ms | 116-130 ms |
| `WebGPURenderer` | 3,3 ms | 6,8 ms | 177 ms, con un errore all'avvio |
| `WebGPURenderer` in ripiego WebGL2 | 5,8 ms | 7,1 ms | 210 ms |

**Scelta: `WebGLRenderer` ovunque.** Su WebGPU non si guadagna, sul ripiego WebGL2 (dove finiscono molti telefoni) si perde il 65%, e il programma da scaricare è più piccolo. I materiali speciali si scrivono in GLSL con `onBeforeCompile`. Si riesamina se una misura su dispositivi veri dice altro.

Per poter cambiare idea senza riscrivere il gioco, tutto passa da un solo modulo `grafica/` con poche funzioni (`avvia`, `disegna`, `prepara`, `cambiaQualita`, `misura`). Fuori da quel modulo nessuno sa quale renderer è acceso.

## 20.4 L'idea chiave: una simulazione sola, tre posti dove gira
`packages/sim` è il gioco senza immagini: riceve comandi, fa avanzare il mondo di 50 millisecondi, restituisce eventi e fotografie dello stato. **Lo stesso identico codice** gira in tre posti:

| Dove | Quando | Trasporto |
|---|---|---|
| **Server Node** | gioco vero, online | WebSocket binario |
| **Web Worker nel browser** | anteprime giocabili, modalità di prova, tutorial senza rete | messaggi tra filo principale e Worker |
| **Prove automatiche** | migliaia di partite simulate in pochi secondi | chiamata diretta |

Il client parla sempre con un'interfaccia `Trasporto` (`invia(comando)`, `allaRicezione(evento)`), quindi non sa se dall'altra parte c'è un server o un Worker. In più, i personaggi guidati da programmi permettono di provare **gruppi, esperienza condivisa e guerre** fin dal primo giorno, anche senza altre persone.

**Perché conta per Daniele**: ogni tappa può diventare una **pagina privata giocabile** che lui apre con un tocco dal telefono, senza installare nulla. Limiti delle pagine private da rispettare (`npm run anteprima` li controlla e si rifiuta di pubblicare se non tornano):
- massimo 256 file, 32 MiB l'uno, 64 MiB in tutto;
- nessun collegamento a siti esterni e nessun WebSocket: quindi simulazione nel Worker, caratteri e librerie dentro il pacchetto;
- audio e schermo intero partono solo dopo un tocco: la prima schermata è un pulsante "Entra".
- **Da verificare nella tappa 0** dentro una pagina privata: Worker, WebAssembly (serve a KTX2, meshopt e fisica) e WebGPU. Piani di riserva: simulazione nello stesso filo, texture WebP al posto di KTX2, WebGL2.

**Regole della simulazione**: deterministica (generatore casuale con seme, mai `Math.random`), tempo passato da fuori (mai `Date.now`), nessun accesso a schermo, disco o rete, numeri arrotondati come nel protocollo, stato salvabile e ricaricabile. Una partita registrata come elenco di comandi si può rivedere identica: serve per le prove, per i replay e per capire gli errori.

## 20.5 Il ciclo di gioco
| Cosa | Ritmo |
|---|---|
| Simulazione del mondo (server o Worker) | 20 volte al secondo, passo fisso di 50 ms |
| Movimento del proprio personaggio | passi fissi da 1/60 di secondo, 3 per ogni passo del server, rifatti uguali dal server |
| Fotografie dello stato dal server | 10 al secondo, 20 per chi è entro 20 m o in combattimento |
| Disegno | quello dello schermo (60, 90, 120), con limite scelto dal giocatore |
| Interfaccia | massimo 10 al secondo, tranne barre e ricariche |

**Un fotogramma, nell'ordine**
1. Leggi i comandi (tastiera, mouse, tocco, gamepad) e trasformali in *intenzioni*.
2. Avanza il proprio personaggio a passi fissi (previsione, docs/21) e manda i comandi raccolti.
3. Applica i messaggi arrivati. Massimo 2 ms: il resto al fotogramma dopo.
4. Calcola le posizioni da mostrare: il proprio personaggio interpolato tra due passi, gli altri 100 ms nel passato.
5. Animazioni, piedi a terra, camera (sempre per ultima, dopo i personaggi).
6. Effetti, suoni, nomi, interfaccia.
7. Disegna.
8. Lavori a pezzetti nel tempo che resta: caricamenti, pulizie, mai oltre 2 ms.

Se la scheda resta indietro si salta il disegno, mai la simulazione. Se la pagina va in secondo piano il gioco online continua sul server; al ritorno si riceve una fotografia completa invece di recuperare tutto.

**Bilancio di un fotogramma su telefono medio (16,6 ms)**: comandi e rete 1, simulazione locale 1, animazioni 2,5, effetti e nomi 1, preparazione del disegno 4, interfaccia 1, margine 2; scheda grafica entro 12 in parallelo. Valori di partenza da correggere con le misure.

## 20.6 La scena
```
Scena
├─ Cielo e luce       cielo, sole (SunLight), luna, luce d'ambiente da mappa, nebbia
├─ Mondo              pezzi di terreno da 64 m, ognuno con edifici, rocce, piante, erba
│  └─ Orizzonte       pinnacoli e sagome lontane, senza ombre
├─ Vivi               giocatori, mostri, PNG, famigli (radici riusate)
├─ Effetti            una sola radice, tutto preso da riserve
├─ Scritte            nomi, numeri del danno, fumetti (un solo gruppo)
└─ Segnali            cerchi di pericolo, bersagli, sentieri
```
- Le cose ferme hanno `matrixAutoUpdate = false`. Livelli separati (`layers`) per ombre, riflessi, minimappa, ritratti.
- Unità: 1 = 1 metro. Y in alto. Fronte dei modelli verso +Z, uguale per tutti e controllato in esportazione.
- Collisioni: nel client `three-mesh-bvh` su una mesh semplificata del mondo (camera, piedi, cammino). Nel server la stessa mesh ridotta a mappa delle altezze, celle camminabili e rete di navigazione, generate dallo stesso strumento.

## 20.7 Terreno e caricamento a zone
- Mappe da 1.024 a 1.536 m, divise in **pezzi da 64 m**. Ogni pezzo: griglia di altezze, 4 pesi dei materiali (terra battuta, erba, roccia, sentiero, più varianti di mappa), elenco di oggetti con posizione, celle camminabili.
- **La mappa si disegna in Blender e in file di dati**, non a caso: gli strumenti generano la base, poi si correggono a mano i luoghi importanti. I generatori di Three.js (`TerrainGenerator`, `ForestGenerator`, `TreeGenerator`) si possono provare per idee, il risultato finale è nostro.
- **Quattro dettagli** per pezzo (griglia da 65, 33, 17 e 9 punti per lato) con gonne ai bordi per non lasciare fessure.
- **Materiale del terreno**: massimo 4 strati visibili insieme, mescolati per altezza (la sabbia riempie le fughe tra i sassi), proiezione su tre assi solo sulle pareti ripide, macchie grandi di colore per rompere la ripetizione, dettagli dipinti (impronte, foglie, crepe) in una mappa a parte.
- **Caricamento**: anello pieno attorno al giocatore (raggio secondo la qualità), anello ridotto più lontano, sagome oltre. Si carica in anticipo nella direzione di marcia. La costruzione della geometria avviene in un Worker, il passaggio alla scheda a pezzetti (massimo 2 ms per fotogramma).
- **Passaggio tra dettagli** con dissolvenza a retino breve (0,3 s), mai uno scatto. Niente deve apparire dal nulla a meno di 80 m.
- **Cambio mappa**: meno di 4 secondi, dietro a un passaggio vero (valico, portale) e a un'illustrazione con un consiglio.

## 20.8 Il gestore degli asset
- Un file `content/asset.json` generato elenca ogni asset: nome, versione, peso, dipendenze, livelli di dettaglio, pacchetto di appartenenza. Nessun percorso scritto a mano nel codice.
- **Formato unico**: `.glb` con geometria compressa (meshopt) e texture **KTX2**. Le texture KTX2 occupano in memoria da 4 a 8 volte meno delle PNG: è la differenza tra girare e non girare su un telefono. UASTC per normali e volti, ETC1S per il resto.
- **Priorità**: 1 sicurezza (terreno e collisioni sotto i piedi), 2 il proprio personaggio, 3 chi è vicino, 4 edifici, 5 decorazioni, 6 lontano. Le richieste si annullano se non servono più.
- **Riferimenti contati**: ogni asset sa chi lo usa. A zero, resta 60 secondi e poi si libera davvero (20.16).
- **Segnaposto dignitosi**: mentre un equipaggiamento arriva si vede la versione base della stessa forma, mai un personaggio invisibile o a T.
- **Nomi**: `per_guerriero_m_corpo_lod0`, `mos_lupo_grigio`, `edi_forgia_lumeria`, `eff_ruota_tempesta`. Minuscolo, italiano, senza spazi.

## 20.9 Meno disegni possibile
Sui telefoni il limite sono i disegni separati (circa 100) prima ancora dei triangoli.
1. **Istanze** per alberi, rocce, erba, staccionate, lanterne, casse (`InstancedMesh` o `@three.ez/instanced-mesh` quando serve scartare quelle fuori campo).
2. **`BatchedMesh`** per pezzi diversi con lo stesso materiale: tetti, colonne, muri di un villaggio in pochi disegni.
3. **Atlanti**: massimo 3 materiali per edificio, 1-2 per personaggio, texture condivise per tema.
4. **Scarto**: fuori campo, troppo lontano (soglia per tipo), nascosto (celle di visibilità calcolate prima per villaggi e dungeon).
5. **Sagome piatte** (impostor) per alberi oltre 100-150 m, con luce corretta. La classe `Impostor` di Three.js è sperimentale: provarla, altrimenti farle con Blender.
6. **Luci**: sul telefono al massimo 3 luci dinamiche. Le lanterne lontane sono solo materiale che brilla e un alone. Su PC ultra `ClusteredLighting` permette molte luci vere nelle città di notte.
7. **Controllo automatico**: ogni scena di prova ha un tetto di disegni; superarlo fa fallire la prova.

## 20.10 Personaggi: vestirsi a pezzi
- Uno **scheletro comune** per tutti gli umani (stessi nomi delle ossa, proporzioni diverse per corpo), così animazioni ed equipaggiamento si condividono.
- Il corpo è diviso in zone (testa, busto, mani, gambe, piedi). Ogni pezzo indossato nasconde le zone che copre: niente pelle che buca la stoffa.
- **Attacchi fissi** per armi, scudo, faretra, stendardo, famiglio sulla spalla, aura.
- **Combinazione**: quando un personaggio è completo, i suoi pezzi si uniscono in una sola mesh con un solo materiale (atlante composto in un Worker): da 8 disegni a 1-2. Si rifà solo quando cambia vestito, massimo una ogni 100 ms.
- **Colori e tinture** con maschere nel materiale, non con texture nuove.
- **Aure +7, +8, +9**: strato separato sopra l'arma e l'armatura (bordo luminoso, centro trasparente), regolabile e spento per i lontani.
- **Ritratti e anteprime** 3D nell'interfaccia: disegnati in una piccola immagine a parte e tenuti in memoria, non ricalcolati ogni fotogramma.

## 20.11 Animazione
- `AnimationMixer` per personaggio con **strati**: base (fermo, passo, corsa, sella), azione (attacchi, abilità) sul busto o su tutto il corpo, reazioni sommate sopra (colpito, respiro, inclinazione in curva con `AnimationUtils.makeClipAdditive`), espressioni del volto.
- **Macchina a stati** descritta in dati, non nel codice. Passaggi 80-150 ms; il passaggio dalla corsa all'attacco è immediato (0-50 ms), perché conta più la risposta della transizione perfetta.
- **Radice ferma**: gli spostamenti li decide la simulazione, le animazioni non muovono il personaggio. Le animazioni con spostamento portano la curva di distanza, che la simulazione usa.
- **Eventi dentro le animazioni**: passo, inizio colpo, momento dell'impatto, fine. Suoni ed effetti partono da lì.
- **Piedi a terra**: correzione a due ossa per gambe su pendii e gradini, bacino che si abbassa, piede bloccato quando appoggia. Mani sull'impugnatura con la stessa tecnica. Entro 25 m.
- **Movimento secondario**: capelli, mantello, fasce e tabarro con catene di ossa a molla (leggere, calcolate da noi) e vento. Tessuto vero solo come animazione preparata in Blender.
- **Dettaglio dell'animazione per distanza**:

| Distanza | Aggiornamento | Che cosa si toglie |
|---|---|---|
| 0-15 m e bersaglio | ogni fotogramma | niente |
| 15-30 m | 30 al secondo | volto, dita, correzione dei piedi |
| 30-60 m | 15 al secondo, sfalsati | movimento secondario, metà delle ossa |
| oltre 60 m | texture di animazione | tutto: istanze |

- **Folla**: per eserciti, stormi e assedi le animazioni si salvano in una texture (posizione dei vertici per fotogramma) e si disegnano centinaia di figure in pochi disegni. Serve per reggere 120 personaggi nello stesso punto a 30 fotogrammi su telefono medio (docs/01). Le figure in texture hanno 3 tagli di armatura per regno, colori veri e nome.

## 20.12 Materiali comuni
Una piccola libreria di materiali TSL, 12 in tutto, usata da ogni modello. Niente materiali inventati al volo: meno varietà di shader vuol dire meno attese e aspetto coerente.

| Materiale | Particolarità |
|---|---|
| Metallo lavorato | rugosità variabile, graffi, oro caldo, riflesso dell'ambiente |
| Legno laccato | strato lucido sopra, venature, polvere negli angoli |
| Tegola e pietra | umidità con la pioggia, muschio in alto |
| Stoffa e seta | riflesso morbido ai bordi, trama fine, ricamo in rilievo |
| Cuoio | pori, bordi consumati |
| Pelle | luce che filtra (approssimata), rossore, sudore leggero |
| Capelli | ciocche a schede, riflesso allungato, punta che si dissolve |
| Pelliccia | schede corte più gusci solo su ultra |
| Fogliame | 20.13 |
| Terreno | 20.7 |
| Acqua e ghiaccio | 20.14 |
| Magia (rune, aure, pietre) | bordo luminoso, flusso di rumore, colore da parametro |

Ogni materiale ha una versione per i telefoni con meno letture di texture, stessa apparenza da 5 metri.

## 20.13 Piante, chiome ed erba: le regole
Nate da difetti già visti e corretti, valgono per ogni variante nuova.
1. Le chiome sono fatte di **schede con grappoli di foglie** distribuite nel guscio esterno, attorno a una massa interna scura **più piccola**: niente palle lisce.
2. Le **normali** delle foglie seguono una forma morbida attorno alla chioma (trasferite in Blender): luce dolce, non schede piatte.
3. Le schede viste quasi di taglio si **tagliano di netto** (soglia 0,35), niente retino a puntini sul bordo contro il cielo.
4. Luce che attraversa le foglie controsole, colore più caldo.
5. **Vento** in tre scale (tronco, rami, foglie) con un'unica direzione globale che cambia con il tempo atmosferico, uguale per erba, stoffe, fumo e bandiere.
6. Un albero intero sparisce morbidamente se la sua base è a meno di 4 m dalla camera; la vegetazione tra camera e personaggio si apre. Mai tronchi soli in primo piano.
7. **Erba** a ciuffi (3-7 lame per ciuffo), colore preso dal terreno sotto, punte più chiare, si piega al passaggio di personaggi, colpi e pietre che cadono. Densità e distanza secondo la qualità, mai un bordo netto dove finisce: si fonde nel colore del suolo.
8. La trasparenza è a ritaglio, mai sfumata, tranne per effetti: costa molto meno.
9. Prima della consegna si ingrandisce ogni bordo di chioma contro il cielo.

## 20.14 Cielo, luce, ombre, acqua
- **Luce**: un sole vero, luce d'ambiente dalla mappa del cielo (aggiornata ogni 10 secondi, non ogni fotogramma), più **luce rimbalzata preparata**: sonde di luce sulla griglia della mappa (`LightProbeGrid` di Three.js o calcolate in Blender) e zone scure degli edifici già dipinte nelle texture. È quello che toglie l'aria "da videogioco piatto".
- **Colori finali**: tonalità cinematografica (AgX o ACES, si sceglie con uno scatto affiancato alla bozza) più una tabella colore per mappa e ora.
- **Ombre**: `SunLight` con cascate, `PCFShadowMap`, texel agganciati per non farle tremare, dissolvenza tra le cascate spenta sulle foglie se crea retini. Ombre lontane: solo edifici e alberi. Sotto i personaggi lontani, un'ombra morbida disegnata.
- **Cielo**: azzurro pieno già poco sopra l'orizzonte, cumuli con bordo netto e pancia grigia, sole e luna nostri, stelle, aurora in Vette di Brina. Nuvole con volume solo su ultra.
- **Nebbia** per altezza e distanza, colorata dal cielo. I pinnacoli lontani hanno una foschia propria più leggera, altrimenti sembrano cristalli.
- **Acqua**: due normali in movimento, colore per profondità, schiuma alle rive e attorno agli oggetti, onde agli incontri con i personaggi, riflesso del cielo ovunque, riflesso della scena da alta in su. Basi utili: `WaterMesh` e `Water2Mesh`.
- **Pioggia, neve, sabbia**: volume di particelle attorno alla camera, suolo che si bagna o si imbianca con un valore globale nei materiali, gocce sulla camera solo in modalità foto.

## 20.15 Gli effetti
- **Tutto è in riserva**: particelle, scie, segni a terra, luci brevi, numeri. Durante il combattimento non si crea e non si distrugge niente.
- **Particelle** in un solo sistema TSL: calcolo sulla scheda con WebGPU, formule senza stato (posizione da tempo e seme) in WebGL2. Un disegno per texture, massimo 4 atlanti: scintille, fumo, foglie e petali, energia.
- **Scie** delle armi: nastro generato dalla punta e dalla base della lama, 12-20 segmenti, colore dell'abilità, bordo che si consuma.
- **Segni a terra**: disegnati sul terreno con il materiale del suolo o con piani che seguono le altezze; durano poco e hanno un tetto (30 su telefono).
- **Distorsione dell'aria** solo da alta in su e solo per le Arti Supreme e le esplosioni delle pietre.
- **Particelle morbide** dove toccano il terreno (`SoftParticles` di Three.js) da media in su.
- **Ogni effetto è descritto in dati** (`content/effetti/*.json`): strati, tempi, colori, riferimenti alle texture, livello di qualità minimo per ogni strato. Una pagina interna permette di guardarlo, rallentarlo e ritoccarlo.
- **Regole di colore e leggibilità** in docs/03 e docs/04: mai bianco pieno, centro trasparente, personaggio sempre visibile.

## 20.16 Memoria e pulizia
- Three.js **non libera da solo** la memoria della scheda: geometrie, materiali, texture e bersagli di disegno vanno liberati con `dispose()`. Lo fa solo il gestore degli asset, mai il codice di gioco.
- Nessuna creazione di oggetti nei cicli per fotogramma (vettori e matrici riusati). Controllo con il profilatore: raccolta della memoria sotto 1 ms al secondo.
- **Prova delle 20 mappe**: entrare e uscire 20 volte dalla stessa mappa, `renderer.info.memory` torna uguale entro il 2%.
- Tetti di memoria per qualità (tabella sotto); vicino al tetto si abbassano le texture lontane, non si aspetta l'errore.
- Se il telefono toglie la scheda alla pagina (contesto perso), il gioco si riprende da solo con una schermata breve, senza uscire dal mondo.

## 20.17 La catena finale dell'immagine
Con `WebGPURenderer` si usa `RenderPipeline` e i nodi di `three/addons/tsl/display/`.

| Passo | Bassa | Media | Alta | Ultra |
|---|---|---|---|---|
| Bordi scalettati | FXAA | SMAA | TRAA | TRAA o TAAU |
| Ombre di contatto (GTAO) | - | - | metà risoluzione | piena |
| Riflessi della scena (SSR) | - | - | solo acqua | acqua, laccati, ghiaccio |
| Luce rimbalzata dallo schermo (SSGI) | - | - | - | a scelta |
| Bagliore (Bloom) | solo aloni disegnati | un quarto di risoluzione | metà | piena |
| Raggi di luce (Godrays) | - | - | alba, tramonto, bosco | sempre dove serve |
| Tabella colore e tonalità | sì | sì | sì | sì |
| Nitidezza | - | leggera | leggera | leggera |
| Sfocato di profondità | - | - | solo scene e modalità foto | scene e modalità foto |
| Ingrandimento quando la scala è sotto 1 | semplice | FSR1 | TAAU | a scelta |

Niente sfocatura di movimento, niente grana, niente aberrazione dei colori durante il gioco. Con TRAA e TAAU l'antialias del renderer (MSAA) va spento.

## 20.18 I quattro livelli di qualità
**Valori di partenza, da correggere con le misure della tappa 0 e della tappa 1.** Al primo avvio una prova di 3 secondi propone il livello; sul browser del telefono si parte da Bassa e si sale, mai il contrario.

| | **Bassa** | **Media** (riferimento) | **Alta** | **Ultra** |
|---|---|---|---|---|
| Per chi | telefoni economici o vecchi | **telefono medio** | telefono di punta, PC medio | PC con scheda dedicata |
| Obiettivo | 30 stabili, 60 se possibile | **60** | 60 | 60-120 |
| Densità massima di pixel | 1,0 | 1,5 | 2,0 | nativa, massimo 2,0 |
| Scala dinamica | 0,60-1,0 | 0,70-1,0 | 0,75-1,0 | 0,85-1,0 |
| Disegni per fotogramma | 60 | 100 | 250 | 600 |
| Triangoli visibili | 200.000 | 500.000 | 1.500.000 | 4.000.000 |
| Triangoli del personaggio vicino (gli altri modelli in docs/19.12) | 8.000 | 15.000 | 35.000 | 60.000 |
| Personaggi in dettaglio pieno | 8 | 20 | 40 | 80 |
| Texture dei personaggi | 512 | 1.024 | 2.048 | 2.048 |
| Texture in memoria | 150 MB | 300 MB | 700 MB | 1.500 MB |
| Filtro anisotropo | 1 | 4 | 8 | 16 |
| Ombre | 1 cascata da 1.024, fino a 25 m, solo personaggi vicini ed edifici | 2 cascate da 1.024, 60 m | 3 cascate da 2.048, 120 m | 4 cascate da 2.048, 200 m |
| Luci dinamiche | 1 | 3 | 6 | molte (`ClusteredLighting`) |
| Particelle vicine | 80 | 400 | 1.200 | 3.000 |
| Erba | dipinta sul terreno | 25 m, 8.000 ciuffi | 45 m, 40.000 | 80 m, 120.000 |
| Vista (oltre: sagome) | 250 m | 400 m | 700 m | 1.200 m |
| Riflessi dell'acqua | cielo | cielo e schiuma | scena | scena, onde ricche |
| Aure e stoffe degli altri | solo +9, semplici | sì, ridotte | sì | sì |

I pinnacoli e le sagome all'orizzonte si vedono **sempre**, a ogni livello: fanno il carattere del gioco. Ogni voce si può cambiare a mano nelle impostazioni, con l'effetto visibile subito.

## 20.19 Risoluzione dinamica e calore
- Ogni mezzo secondo si guarda il tempo medio: sopra il 90% del bilancio la scala scende di 0,05, sotto il 70% sale. Il testo e l'interfaccia restano sempre a risoluzione piena.
- Se dopo 60 secondi siamo ancora al minimo, si scende di un gradino in quest'ordine: ombre, erba, particelle, distanza. Una sola riga informa il giocatore.
- **Telefono caldo**: dopo 10 minuti si confronta con l'inizio; se le prestazioni calano oltre il 15% si abbassa il limite a 45 o 30 stabili. Meglio 30 regolari che 60 a singhiozzo.
- **Risparmio batteria**: limite a 30, luminosità degli effetti ridotta, un tocco per attivarlo.

## 20.20 Niente scatti: preparare prima
Il primo uso di un materiale costa molto (nella prova citata, da 32 a 344 ms). Quindi:
1. Durante il caricamento si compilano **tutti** i materiali della mappa con `await renderer.compileAsync(scena, camera, null, avanzamento)`: la barra di caricamento dice la verità.
2. Si disegna una volta, fuori schermo, ogni effetto della classe del giocatore, dei compagni e dei mostri della zona, più la caduta di una Pietra Mistica.
3. Le varianti di materiale sono contate: massimo 60 programmi per mappa. Un controllo segnala quelli nuovi comparsi durante il gioco.
4. Le texture si passano alla scheda prima di servire, a pezzetti.
5. **Prova**: nei primi 5 minuti in una zona mai vista, nessun fotogramma oltre 50 ms.

## 20.21 Interfaccia, comandi, lingue
- **Interfaccia**: HTML e CSS sopra il canvas (docs/17), componenti nostri leggeri, stato in `zustand`. L'interfaccia **legge** lo stato e manda intenzioni, non cambia mai il gioco direttamente. Animazioni solo con `transform` e `opacity`. Finestre create alla prima apertura e poi tenute.
- **Nomi, barre e numeri** nel mondo: un solo gruppo a istanze, grandezza fissa sullo schermo, regole anti-sovrapposizione, massimo 40 nomi.
- **Comandi**: ogni dispositivo produce le stesse *azioni* (`muovi`, `attacca`, `abilita1`, `schiva`...). Il gioco non sa se arrivano da pollice, tasto o gamepad. Tasti modificabili, disposizioni salvate nell'account, memoria dei tasti di 0,45 s (docs/04).
- **Lingue**: ogni testo ha una chiave, i file stanno in `content/testi/it.json`, `en.json` e così via, con plurali e formato dei numeri del sistema. Nessuna frase scritta nel codice. L'italiano è l'originale; una prova segnala chiavi mancanti e testi troppo lunghi.

## 20.22 Strumenti di prova e scatti
Attivi solo nelle versioni di sviluppo, con parametri nell'indirizzo, così ogni scatto si può rifare identico:

| Parametro | Che cosa fa |
|---|---|
| `scena=villaggio` | apre una scena di prova (villaggio, pietra, personaggio, erba, cripta, folla...) |
| `classe=guerriero&corpo=m&regno=solenne&serie=capitale&piu=0` | personaggio pronto, aura spenta con `piu=0` |
| `pos=432,693&giro=30&alza=12&dist=7` | posizione e camera fisse |
| `cam=bozza-villaggio` | inquadratura identica all'immagine di Daniele |
| `ora=10.5&tempo=sereno` | ora del giorno e tempo atmosferico |
| `mostri=0` oppure `mostri=calmi` | senza mostri, o fermi ai loro posti |
| `lento=0.25` | rallentatore (i numeri del danno seguono il tempo del gioco) |
| `seme=7` | stesso caso ogni volta |
| `interfaccia=0`, `nomi=0`, `fps=0` | toglie quello che disturba lo scatto |
| `qualita=ultra&renderer=webgl` | livello e renderer forzati |
| `ferma=120` | si ferma al fotogramma 120 e scrive `window.PRONTO = true` |

- **Scatti nel cloud**: `tools/scatta.mjs` con Playwright e Chromium. WebGPU funziona senza schermo solo su `http://localhost` con le opzioni `--enable-unsafe-webgpu --enable-unsafe-swiftshader`; è disegnato dal processore, quindi lento: va bene per giudicare l'immagine, **mai per misurare la velocità**. Le prestazioni si misurano solo su dispositivi veri.
- **Tavole di confronto**: ogni scatto importante si monta accanto alla bozza di Daniele, stessa inquadratura, prima di mandarlo al revisore.
- **Pannello interno** (tasto F8): fotogrammi, disegni, triangoli, memoria, programmi, ritardo di rete, entità. In sviluppo si può aggiungere l'`Inspector` di Three.js.
- **Spegni uno alla volta**: ogni effetto ha un interruttore nel pannello. Prima di correggere un difetto visivo se ne trova la causa spegnendo un pezzo alla volta.

## 20.23 Regole del codice
1. TypeScript rigoroso, niente `any` non giustificato. File sotto le 400 righe, un compito per file.
2. **Nessun numero di gioco nel codice**: sta in `content/`. Nessun testo nel codice: sta nei file di lingua.
3. Nomi del dominio in italiano (`Pietra`, `Compagnia`), termini tecnici in inglese quando sono quelli di Three.js.
4. Funzioni pure in `shared` e `sim`, con prova accanto.
5. Commenti che spiegano il perché, non il cosa.
6. Niente eccezioni silenziose: gli errori arrivano al registro con versione, dispositivo e ultimo stato (senza dati personali).
7. `tools/controllo-nomi` e `tools/genera-tabelle --controlla` girano a ogni consegna.
8. Un cambiamento alla volta, con scatto prima e dopo quando tocca l'immagine.

## 20.24 Rischi e piani di riserva
| Rischio | Segnale | Piano |
|---|---|---|
| WebGPU non disponibile nelle app | la prova nella tappa 0 lo dice | WebGL2 dentro le app, WebGPU nel browser e su PC |
| Three.js cambia ogni mese | qualcosa si rompe dopo l'aggiornamento | versioni bloccate, aggiornamento mensile su ramo a parte con scatti di confronto |
| Troppi disegni nelle città | oltre il tetto nella scena di prova | unire edifici, meno materiali, meno folla |
| Memoria su iPhone | chiusura improvvisa della pagina | tetti più bassi su iOS, texture 1.024, pulizia aggressiva |
| Primo caricamento lungo | oltre 15 secondi con rete da telefono | pacchetti più piccoli, prologo in una zona ridotta (docs/22) |
| Il look non raggiunge la bozza | voto del revisore sotto 85 | si lavora su una scena sola finché passa, prima di allargare il mondo |

## Quando è fatto
- La scena di prova della tappa 0 gira su telefono di Daniele, browser del PC e app Android; le misure sono in `docs/25` e la scelta del renderer è scritta con i numeri.
- La stessa partita registrata dà lo stesso risultato in Node, nel Worker e nelle prove.
- Un'anteprima giocabile si apre come pagina privata dal telefono in meno di 15 secondi e pesa meno di 64 MiB.
- Telefono medio, qualità Media, valle con 20 personaggi e 40 mostri: 60 fotogrammi di media, il peggior 1% sopra 45, dopo 10 minuti di gioco.
- 120 personaggi nello stesso punto: almeno 30 fotogrammi su telefono medio.
- Nessun fotogramma oltre 50 ms nei primi 5 minuti in una zona nuova.
- 20 cambi di mappa senza crescita di memoria oltre il 2%.
- Ogni scatto si può rifare identico con il suo indirizzo.
