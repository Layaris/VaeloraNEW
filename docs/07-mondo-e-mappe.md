# 7. Il mondo e le mappe

Dati in `dati/mappe.json`. Dodici mappe da costruire: le prime due di ogni regno sono gemelle (stessi livelli e distanze, arte, luce e personaggi propri), le altre sono comuni.

## 7.1 La storia in dieci righe
Secoli fa l'Impero Antico provò a fermare il tempo nel giorno dell'Eclisse. Il cielo si spezzò e l'Impero sparì, diviso in frammenti sospesi lassù. Chi rimase si divise: chi adorò il sole fondò **Solenne**, chi seguì la luna fondò **Umbrar**. Adesso i frammenti ricadono: sono le **Pietre Mistiche**. Dove toccano terra gli animali impazziscono, i morti si alzano, gli uomini sentono sussurri. I due regni si accusano a vicenda. In mezzo ci sono le **Terre di Confine**, tre torri e un'unica città che non ha scelto: **Porto Franco**. Il giocatore scoprirà che le pietre non sono armi del nemico: sono un messaggio.

## 7.2 Tutte le mappe
<!-- TABELLA:mappe -->
| Mappa | Livelli | Lato | Ambiente | Centro | PvP | Dungeon | Pietre |
|---|---|---|---|---|---|---|---|
| **Valle di Lumeria**<br>solenne | 1-26 | 1024 m | valle verde con fiume e lago, pinnacoli di roccia con pini, alberi giganti, campi, rovine | Borgo di Lumeria | mai sotto il livello 15; dal 15 duelli e modalità Libera, fuori dalle zone sicure e dai prati dei principianti | Cripta di Lumeria | 5, 10, 15, 20, 25 |
| **Colline di Aurelia**<br>solenne | 24-36 | 1024 m | colline di grano, acquedotti, vigne, strada lastricata verso la capitale bianca e oro | Aurelia (capitale di Solenne) o Nyxhal (capitale di Umbrar) | dal livello 25: i nemici dell'altro regno possono entrare come incursori | Miniere Cieche, Rocca dei Disertori | 25, 30, 35 |
| **Terre di Confine**<br>neutrale | 32-46 | 1280 m | guadi, brughiera, fortezze rotte, trincee, foreste bruciate a metà | due accampamenti di regno agli estremi opposti | sempre aperto tra i due regni; tre torri da conquistare | Miniere Cieche | 35, 40, 45 |
| **Porto Franco**<br>neutrale | 1-100 | 384 m | città di mare con moli, lanterne, mercato su due livelli | mercato dei giocatori, Casa delle Aste, pescatori, viaggi | vietato | Difesa del Faro | - |
| **Piane di Cenere**<br>neutrale | 43-58 | 1280 m | deserto di sabbia nera e sale bianco, rovine sepolte, tempeste | Oasi dei Velati | aperto tra regni | Nido della Tessitrice, Spira del Vespro | 45, 50, 55 |
| **Vette di Brina**<br>neutrale | 56-70 | 1280 m | montagne, laghi ghiacciati, monastero abbandonato, aurora | Rifugio del Passo | aperto tra regni | Spira del Vespro | 55, 60, 65, 70 |
| **Terre di Brace**<br>neutrale | 66-79 | 1280 m | vulcani, fiumi di lava, ponti di basalto, forge antiche | Forte Cenerino | aperto tra regni | Forgia del Titano | 65, 70, 75 |
| **Bosco dei Sussurri**<br>neutrale | 75-86 | 1280 m | foresta altissima e buia, nebbia bassa, funghi luminosi, luce a lame | Eremo delle Lucciole | aperto tra regni | Catacombe del Re Eclissato | 75, 80, 85 |
| **Selva Cremisi**<br>neutrale | 84-93 | 1280 m | aceri rossi, templi, foglie che cadono sempre, luna rossa di notte | Tempio delle Mille Foglie | aperto tra regni | Catacombe del Re Eclissato | 85, 90 |
| **Cuore dell'Impero Antico**<br>neutrale | 92-100 | 1536 m | capitale sospesa fra giorno e notte: metà dorata, metà viola, macchine antiche, cielo con l'eclisse | Campo della Tregua | aperto tra regni; al centro la Cittadella (assedio settimanale) | Trono dell'Eclisse | 90, 95 |
<!-- /TABELLA -->

## 7.3 I due regni, a colpo d'occhio
| | Solenne | Umbrar |
|---|---|---|
| Luce | mattino pieno, ombre nitide, cielo azzurro con cumuli | crepuscolo perenne, lanterne, foschia, luna grande |
| Natura | pinnacoli con pini, alberi enormi, campi, fiume | faggi d'argento, felci, laghi neri, fiori che brillano |
| Case | legno caldo, tetti curvi scuri, stoffe rosse | legno scuro, tetti ripidi, stoffe viola, vetri azzurri |
| Simbolo | sole con criniera di leone | luna con palco di cervo |
| Musica | archi, flauto traverso di bambù, tamburi | arpa, voci basse, campane |

## 7.4 Borgo di Lumeria (la prima cosa bella del gioco)
È il villaggio dell'immagine `riferimenti/daniele/villaggio-concept.png`. Deve essere **riconoscibile come quella**: piazza in terra battuta con chiazze d'erba, grande portale a tre campate in fondo, alberi enormi, casa della forgia a sinistra, casa a due piani a destra, bancarella con stoffe, stendardi rossi con emblema dorato, montagne a pinnacolo nella foschia blu.

| Persona | Che cosa fa | Dove |
|---|---|---|
| **Fabbro** | potenzia, ripara caselle, trasferisce gradi | forgia aperta con fuoco, a sinistra |
| **Mercante Generale** | pozioni, pergamene, oggetti comuni | bancone sotto il grande albero |
| **Maestro delle Armi** (come nell'immagine) e **Mercante d'Armature** | serie base di ogni livello | a destra, vicino al portale |
| **Mercante di Stoffe** | tinture, mantelli, aspetti in Aurei | bancarella a destra |
| **Saggio** | ricerche, libri, storia delle pietre | padiglione con pergamene |
| **Maestro delle Vie** | Via, varianti, azzeramenti, sala d'allenamento | cortile con manichini |
| **Capitano della Guardia** | cacce, mercenari, segnalazioni | accanto al portale |
| **Maestra dei Duelli** | arene, tornei, classifiche | pedana a sinistra del portale |
| **Magazziniere** (nei dati `custode`) | deposito, posta | edificio con casse |
| **Stalliere** | cavalcatura | recinto fuori dal portale |
| **Viaggiatrice** | spostamenti tra città | carro coperto |
| **Oste** | piatti, voci, ricerca gruppo | locanda con lanterne |

Le stesse funzioni ci sono in ogni città, sempre disposte con lo stesso senso: Fabbro e mercanti vicino all'arrivo, massimo 40 metri tra le cose più usate. Nomi e funzioni si vedono sopra la testa a grandezza fissa.

**Vita del villaggio**: 15-20 abitanti con orari (di giorno lavorano, la sera alla locanda), bambini che corrono, un cane, panni al vento, fumo, colpi di martello che si sentono da lontano e battono il tempo.

## 7.5 Come si disegna una mappa
1. **Tre distanze**: qualcosa da toccare entro 15 m, una meta visibile tra 60 e 150 m, un simbolo all'orizzonte (pinnacolo, torre, albero gigante) che ti dice sempre dove sei.
2. **Otto-dodici luoghi con un nome** per mappa, ognuno con una storia che si capisce guardando.
3. **Mostri a macchie**, non sparsi: 30-40 zone da 5-8 mostri, distanza tra zone 40-60 m, con sentieri liberi per passare.
4. **Livelli che salgono allontanandosi** dal villaggio. Confini naturali, mai muri invisibili.
5. **Un segreto ogni 5 minuti di cammino**: grotta, tesoro, pesce raro, panorama con seduta.
6. **Sentieri larghi 4-6 m** e punti di ritorno ogni 300 m circa.
7. Prima con blocchi semplici da percorrere, poi l'arte. Mai il contrario.

## 7.6 Giorno, notte, tempo
- Un giorno dura 96 minuti: 60 di luce, 12 di tramonto, 18 di notte, 6 di alba. Uguale per tutti (orologio del server).
- La notte non è mai buia al punto di non vedere: luna, lanterne, bordo luminoso su personaggi e mostri. Alcuni mostri cambiano (lupi neri più attivi).
- Tempo: sereno, nuvoloso, pioggia, nebbia, temporale, neve, tempesta di sabbia secondo la mappa. Solo effetti piccoli sul gioco (la pioggia spegne il fuoco a terra, la nebbia accorcia la vista dei mostri).

## 7.7 Spostarsi
- A piedi, in sella (dal 25), **Viaggiatrice** tra città (costo 40 Aurei x livello), **pergamena del ritorno**, 6 segnalibri personali per mappa (si torna con 8 secondi di canto e 10 minuti di attesa).
- **Minimappa** rotonda in alto a destra che si allarga con un tocco a tutto schermo. **Toccando un punto il personaggio ci va da solo**, seguendo i sentieri. Filtri: persone, mostri, pietre, vene, compagni, missioni.
- Nebbia sulle zone mai visitate; scoprirle tutte dà esperienza e un titolo.
- Il passaggio tra mappe è un luogo vero (valico, portale) con meno di 4 secondi di attesa e il gruppo che ti segue se accetta.

## 7.8 Quando è fatto
- La panoramica della mappa, scattata dallo stesso punto della bozza, ottiene 85 o più dal revisore.
- Si attraversa la mappa a cavallo senza scatti e senza vedere pezzi che appaiono a meno di 80 m.
- 10 persone su 10 trovano il Fabbro in meno di 30 secondi alla prima visita.
