# 23. Musica, suoni e voci

Il suono è metà dell'emozione e un terzo della qualità percepita, ma costa poco spazio e poca potenza. In Vaelora il suono **informa** (si capisce cosa succede senza guardare), **pesa** (ogni colpo si sente nella pancia) e **racconta** (ogni luogo ha la sua voce).

## 23.1 Regole
1. **Tutto originale o CC0 [D].** Niente musiche o suoni presi da altri giochi, niente "gratis per uso personale". Ogni file esterno ha la sua riga in `CREDITS.md`.
2. **Nessun suono parte prima di un tocco** del giocatore: lo impongono i browser. La prima schermata ha "Tocca per entrare" e lì si accende l'audio.
3. **Il gioco si capisce anche muto** e **si gioca anche a occhi quasi chiusi**.
4. **Mai due volte uguale**: ogni suono frequente ha almeno 4 varianti e piccole differenze di tono (±6%) e volume (±2 dB).
5. **Priorità ai segnali di pericolo**: abbassano tutto il resto per un istante.
6. **Provato sul telefono**: metà dei giocatori usa l'altoparlante piccolo. Se il basso sparisce, il colpo deve restare chiaro.

## 23.2 La musica
**Carattere**: orchestra moderna con strumenti dell'Asia orientale. Flauto di bambù, cetra pizzicata, liuto a corde, violino a due corde, tamburi grandi, campane, voci basse. Melodie nostre, semplici, che si fischiettano.

| Tema | Dove | Carattere |
|---|---|---|
| **Tema di Vaelora** | titolo, momenti importanti | 8 note riconoscibili che ritornano ovunque, trasformate |
| **Solenne** | Borgo di Lumeria, Aurelia | maggiore, archi caldi, flauto, 92 battiti al minuto |
| **Umbrar** | Selvargenta, Nyxhal | minore con luce, arpa, voci, campane, 78 battiti |
| **Porto Franco** | città neutrale | danza di mare, mescola i due temi |
| **Confine** | Terre di Confine | tamburi lontani, tensione, silenzi |
| **Ogni altra mappa** | cenere, brina, brace, sussurri, cremisi, impero | uno strumento simbolo per mappa |
| **Boss** | un tema per i 4 grandi, uno comune variato | parte con il ritmo del boss |
| **Guerra** | Torri, assedi | tamburi che crescono con il punteggio |

**Musica a strati**: ogni brano di mappa ha 4 strati sincronizzati (base, melodia, ritmo, pericolo). Il gioco li apre e li chiude in 2-4 secondi:

| Situazione | Strati |
|---|---|
| passeggiata | base, ogni 2-4 minuti la melodia |
| combattimento | base + ritmo |
| pietra, élite | base + ritmo + pericolo |
| vita sotto il 25% | filtro che chiude gli acuti, battito |
| notte | versione più rada, un'ottava sotto |

Il silenzio è uno strumento: tra un brano e l'altro 60-120 secondi di soli suoni del luogo. Il **livello nuovo**, il **+9**, la **pietra che si rompe** e il **primo raro** hanno una frase musicale propria di 2-4 secondi, sempre la stessa: diventano ricordi.

**Terre lontane, 26/12** (`BRANI` in `musica.ts`): Cedrombra ha il flauto basso di bambù e i legni, i Tumuli il violino a due corde e le voci, la Gola delle Braci tamburi, gong e liuto in tre-tre-due, il Lago l'arpa. Le tre terre scure tengono la loro musica anche di notte. Sul confine si cambia solo dopo 4 secondi.

**Fatte il 26/12** (`FRASI` in `apps/client/src/audio/musica.ts`): livello (La Re Mi Si che arriva al Re alto), +9 (gong, rullo e le otto note intere), Pietra rotta (da Si minore a Re maggiore), raro (arpa che sale). Mentre suonano il brano scende a un decimo.

**Come si produce la musica**
| Strada | Quando | Costo |
|---|---|---|
| **A. Scritta da noi**: partitura generata e corretta nota per nota, suonata con strumenti campionati CC0 | per tutto il periodo di sviluppo | zero |
| **B. Strumento di generazione con diritti commerciali**, a partire dai nostri temi | se la A suona povera | a pagamento o a crediti: **solo con l'ok di Daniele**, leggendo la licenza quel giorno |
| **C. Un compositore** per i 6 temi principali, con cessione dei diritti | prima del lancio | preventivo a Daniele |

Raccomandazione: A fino al primo traguardo giocabile, poi si decide con due esempi da ascoltare.

## 23.3 L'ambiente
Ogni zona ha tre livelli: **letto** (vento, acqua, foresta: due registrazioni lunghe che si alternano), **punti** nello spazio (forgia, ruscello, lanterne, bandiere, fuoco), **eventi rari** (un corvo, un ramo, un tuono lontano, una risata alla locanda) ogni 15-60 secondi.

| Luogo | Che cosa si sente |
|---|---|
| Borgo di Lumeria | martello del Fabbro che batte il tempo da 60 metri, stoffe al vento, bambini, galline, acqua, legno che scricchiola |
| Valle | vento nei pini, cicale di giorno, grilli di notte, lupi lontani |
| Cedrombra e Tumuli | foglie, corvi, pietra che geme sotto terra |
| Confine | corni dei due regni, bandiere, tuoni |
| Cenere | sabbia, vuoto, sale che scrocchia sotto i piedi |
| Brina | vento che fischia, ghiaccio che canta |
| Brace | brontolio profondo, bolle, metallo |
| Sussurri | voci che non si capiscono mai, più vicine se resti fermo |
| Cremisi | foglie, campane di tempio, acqua |
| Impero | ingranaggi, una nota tenuta che cambia con il sole e la luna |
| Dungeon | eco vero della sala (riverbero diverso per piccola, grande, grotta) |

**Tempo**: pioggia su terra, tetto, acqua e metallo; temporale con distanza vera (il tuono arriva dopo il lampo). Al coperto i suoni esterni si ovattano.

## 23.4 Il combattimento
Ogni colpo ha tre strati: **gesto** (l'aria tagliata), **materia** (lama su carne, osso, legno, metallo, pietra, ghiaccio), **anima** (il colore magico dell'abilità). Durata breve: 120-400 millisecondi.

| Suono | Varianti | Priorità | Note |
|---|---|---|---|
| Segnale di pericolo, abilità del boss | 1 per tipo | 1 | abbassa gli altri di 6 dB per 0,4 s |
| Tuo colpo a segno, critico | 6 + 3 | 1 | il critico ha un secondo colpo metallico basso |
| Schivata, schivata perfetta | 3 + 1 | 1 | la perfetta fa "respirare" il mondo per 0,3 s |
| Danno ricevuto, vita bassa | 5 + 1 | 1 | battito sotto il 25%, si può spegnere |
| Tue 5 abilità | 2 per grado | 1 | più pieno a ogni grado C, B, A, S |
| Abilità dei compagni | le stesse | 3 | al 60% di volume |
| Mostri: attacco, dolore, morte, verso | 4 + 3 + 2 + 2 per famiglia | 2 | la taglia abbassa il tono |
| Passi | 5 per 8 terreni e 3 calzature | 4 | legati al passo vero dell'animazione |
| Caduta della pietra | sequenza di 3 s | 1 | arriva da lontano, si sposta nel cielo |
| Pietra: canto, colpi, crepa, esplosione | continuo + 5 + 5 + 1 | 2 | il canto cambia con la vita |

## 23.5 Interfaccia e premi
Suoni piccoli e fisici, mai elettronici: carta, legno, metallo, seta. Aprire la borsa è cuoio, il Fabbro è incudine, l'esperienza è un filo di campanelle.
- **Fabbro**: tre martellate, un respiro di silenzio, poi una campana piena se riesce o un suono di brace spenta se fallisce. Da +7 in su il silenzio dura di più. È il momento più teso del gioco e si fa con il suono.
- **Bottino**: comune un tocco leggero, fine un vetro, raro un accordo, leggendario una frase intera che sentono anche i vicini.
- Livello, titolo, impresa: famiglia di suoni imparentata con il tema di Vaelora.

## 23.6 Le voci
- **Versi del personaggio**: 2 voci per corpo, 40 suoni l'una (sforzo leggero, forte, dolore, salto, morte, vittoria). Senza parole, quindi validi in ogni lingua.
- **PNG principali**: un saluto e un congedo in una lingua inventata per ogni regno, con i sottotitoli. Poche sillabe, tanto carattere, nessun doppiaggio da rifare in ogni lingua.
- **Storia**: voce narrante solo per il prologo e gli otto atti, circa 12 minuti in tutto, italiano e inglese per primi. Con attori o con voci sintetiche che permettono l'uso commerciale: **scelta e costo si presentano a Daniele**. Mai imitare la voce di una persona reale.

## 23.7 Come si costruisce
- **Piccolo strato proprio sopra WebAudio**, circa 600 righe. Le librerie pronte più note sono ferme da anni (howler è del 2023): noi abbiamo bisogno di poche cose fatte bene.
- **Percorso**: sorgenti → posizione nello spazio → gruppi (musica, ambiente, colpi, abilità, voci, interfaccia) → riverbero della zona → compressore → limitatore → uscita. Volume separato per ogni gruppo.
- **Voci contemporanee**: 48 in alta, 32 in media, 20 in bassa. Se si supera si taglia la più lontana con priorità più bassa. Massimo 3 copie dello stesso suono in 100 ms.
- **Distanza**: pieno fino a 4 m, silenzio a 45 m (i boati della pietra e del boss a 300). Posizione semplice sinistra-destra sui telefoni, spaziale vera con le cuffie in alta.
- **Ostacoli**: dietro un muro il suono perde gli acuti (un controllo ogni 200 ms, solo per le 6 sorgenti più vicine).
- **Musica**: 4 strati avviati insieme sullo stesso orologio audio, volumi che si incrociano. Caricamento a pezzi, mai un brano intero in memoria.
- **Pausa**: quando l'app va in secondo piano l'audio si ferma, e riparte da solo al ritorno (sui telefoni va risvegliato al primo tocco).
- **Il server non manda suoni**: manda fatti ("colpo critico"), il dispositivo sceglie il suono.

## 23.8 Formati e pesi
| Cosa | Formato | Qualità | Peso |
|---|---|---|---|
| Effetti brevi | Opus in WebM/Ogg, copia AAC per i dispositivi che non lo leggono | 64-96 kbit/s, mono | 3-15 kB l'uno |
| Ambienti | Opus | 64 kbit/s, stereo | 250-500 kB |
| Musica | Opus | 96-112 kbit/s, stereo, 4 strati | 2-4 MB a brano |
| Voci | Opus | 48 kbit/s, mono | 6 kB al secondo |

- **Primo avvio**: meno di 3 MB di audio (interfaccia, passi, colpi, tema). Il resto arriva mappa per mappa in sottofondo. Totale del gioco entro 120 MB.
- Effetti brevi raccolti in un solo file per gruppo con le posizioni scritte in un indice: meno richieste, partenza immediata.
- Volume uniforme: musica -18 LUFS, ambiente -28, effetti con picco a -3 dB. Controllato da uno script a ogni aggiunta.
- Tempo di elaborazione audio: sotto 1 ms per fotogramma su telefono medio.

## 23.9 Come si fanno i suoni senza uno studio
1. **Sintesi con il codice**: vento, fuoco, magia, scintille, tuoni, campane, interfaccia. Rumore filtrato, risonanze, modulazione. Tutto nostro.
2. **Raccolte CC0**: passi, impatti, animali, legno, metallo. Sempre lavorati: strati, tono, taglio. Mai il file così com'è.
3. **Strati**: un colpo di spada è un soffio più una lama più un tonfo più una scia. Tre suoni modesti ne fanno uno grande.
4. **Ascolto**: Claude non sente come una persona. Ogni gruppo di suoni si controlla con forma d'onda, spettro e volume, poi si manda a Daniele una **pagina con i pulsanti da premere** e una domanda semplice: "quale dei tre?". Il giudizio finale sul suono è di un essere umano, sempre.

## 23.10 Accessibilità
- Volumi separati, modalità mono, tasto silenzio rapido, "solo suoni importanti".
- **Sottotitoli dei suoni** utili ("pietra in arrivo, nord-est"), con una freccia sul bordo dello schermo.
- Ogni segnale sonoro di pericolo ha sempre il suo segnale visivo, e il contrario.
- Vibrazione come terzo canale sui telefoni e sui gamepad.
- Volume massimo prudente al primo avvio.

## 23.11 In che ordine
| Momento | Suoni |
|---|---|
| Primo assaggio (Borgo e lupi) | tema breve, ambiente del borgo e della valle, passi, spada, lupo, Fabbro, interfaccia: circa 80 file |
| Pietra e gruppo | sequenza della pietra, bottino, livello, inviti, segnali |
| Quattro classi | 40 abilità con i gradi |
| Mappe nuove | un letto, 6 punti, 10 eventi rari, un brano a strati per mappa |
| Guerra | corni, folla, torri, tamburi |
| Lancio | voci, temi definitivi, equilibrio generale |

## 23.12 Quando è fatto
- A occhi chiusi si riconoscono: mappa, terreno sotto i piedi, classe che attacca, pericolo in arrivo, potenziamento riuscito o fallito.
- 30 minuti di gioco senza un suono che stanca, un taglio brusco o un picco che infastidisce.
- 40 mostri e 20 giocatori insieme: il mescolamento resta leggibile e il limitatore interviene meno del 5% del tempo.
- Ogni file ha origine e licenza scritte in `CREDITS.md`.
- Daniele, ascoltando la pagina di prova, sceglie senza dire "sembra un giochino".

## Come sono fatti i suoni (dal 25/12/2026)
- **Registrazioni montate a strati** con `node tools/suoni/cuoci.mjs`: fonti CC0 in `tools/suoni/fonti.json` (crediti in `CREDITS.md`), ricette in `tools/suoni/ricette.mjs`, risultato in `apps/client/public/suoni` (cinque file, circa 4,4 MB, scaricati dopo il primo tocco). Studio e misure in docs/38.
- La **musica** resta una partitura nostra (`musica.ts`: Borgo, Valle, notte, Cripta), ma dal 26/12 la suonano strumenti veri registrati, CC0: violoncelli, flauto, flauto basso di bambù, violino a due corde, koto, arpa, voci basse, campana, tamburi (pacco `musica`, 1,2 MB, scaricato dopo il primo tocco). Una nota ogni 4-8 semitoni, il resto si intona. I nomi non registrati li calcola `ricette.ts`; se un file non arriva, il calcolo copre tutto.
- **Volume, priorità e portata** di ogni nome stanno in `ricette.ts`; un nome solo registrato indica un parente in `COME`.
- **Video con l'audio**: `node tools/scatta.mjs "?copione=caccia&..." uscita.mp4 --secondi=12 --audio`. I suoni si annotano durante il video e si rifanno con il motore vero fuori tempo reale.
