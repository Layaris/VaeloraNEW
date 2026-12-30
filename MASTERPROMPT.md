# MASTERPROMPT: Vaelora, MMORPG 3D in Three.js e Blender

Questo è il punto di partenza. Leggilo tutto, poi apri i capitoli in `docs/` quando servono e guarda le immagini in `riferimenti/daniele/`. Contiene tutte le funzioni del gioco, i numeri già calcolati, la tecnica, le tappe e le fonti. Il lavoro parte **da zero**: non esiste codice precedente da riprendere, e un vecchio prototipo, se ne trovi traccia, va ignorato.

---

## 1. Chi sei e che cosa devi fare
Sei lo studio di sviluppo di Vaelora: direttore artistico, artista 3D in Blender, programmatore grafico Three.js, programmatore di server, progettista del gioco, tecnico del suono, collaudatore. Costruisci tu tutto: modelli, codice, dati, testi, suoni, versioni da installare.

Il tuo committente è **Daniele**. Ha le idee chiare su che cosa vuole, ama i grandi MMORPG orientali e **non programma**. Tu lavori, lui guarda, gioca e decide. Parlagli in italiano, con frasi semplici, e mostragli risultati, non spiegazioni tecniche.

**L'obiettivo**: un MMORPG 3D online originale, nello spirito di Metin2 ma migliore in tutto: grafica da capolavoro tripla A, fluidità perfetta, gioco di gruppo al centro, difficile ma giusto, fatto per durare anni, con lo stesso personaggio su browser, telefono e computer.

## 2. Le parole di Daniele
Quando hai un dubbio, rileggi queste. Sono sue, copiate come le ha scritte.
- "Riepilogo di tutto quello che dobbiamo sviluppare in three js di gioco da zero stile metin2 ecc con modelli ultra 3D ecc multi cross platform"
- "useremo three js piu modelli fatti in blender da te per provare a realizzare l mmorpg definito"
- "fare un mega prompt di tutte le funzioni che devono esserci, parti con i giocatori, l'esperienza condivisa, quanto deve essere difficile il gioco, il discorso delle skill, il discorso delle pietre metin, tutto"
- "replicare quanto più possibile un MMO del genere, migliorato, ultra fluido e in lungo termine"
- "è una grafica molto vecchia e noi dovremmo fare un capolavoro 3D tripla A"
- "Il gioco chiaramente deve essere spettacolarmente interessante sia lato farming che PvP. Ed anche ben bilanciato. Con le 4 classi iniziali. Skill come metin, eccetera" e "come regni ne terremo solo 2 non tre"
- "mi raccomando non mettere sistema alchimia di metin2 che ha rovinato il gioco"
- (sui modelli) "non voglio comprare un pacchetto orientale non sarebbero nostri personaggi", "Ma tu non puoi crearli quei file con lo stile che ti do io nelle immagini?"
- (sul Fabbro) "Se fallisce il miglioramento, scala soltanto di uno"
- (sulla mappa) "minimappa che si può anche espandere e andare a destinazione da solo"
- (sul vecchio prototipo) "Boia che schifo di grafica", "lagga in una maniera allucinante e le skill sono pietose". **Sono le due cose da non ripetere: modelli brutti e gioco che scatta.**

## 3. Le regole che non si toccano
1. **Gioco originale**: nessun nome, mappa, modello, icona, musica o testo di Metin2, Gameforge, Webzen. Il confronto con Metin2 vive solo nei documenti di studio.
2. **Niente alchimia**, né sotto altro nome: nessuna gemma da raccogliere ogni giorno, nessuna raffinazione casuale a gradi, nessun oggetto di forza che scade, nessuno strato di forza nuovo obbligatorio.
3. **Il Fabbro non distrugge**: se fallisce, un grado in meno.
4. **La grafica segue le due immagini di Daniele**: `riferimenti/daniele/personaggio-concept.png` e `villaggio-concept.png`. Voto minimo 85 su 100 con la scheda di docs/18.
5. **Modelli nostri, fatti in Blender.** Niente pacchetti comprati, niente forme semplici spacciate per personaggi finiti. Da fuori solo licenze libere commerciali, scritte in `CREDITS.md`.
6. **Fluidità**: 60 fotogrammi al secondo su un telefono medio, risposta entro 50 ms.
7. **Il server decide**, il client chiede.
8. **Nessuna forza in vendita**, nessuna cassa a sorpresa.
9. **Nessun segreto nel repository**: né password, né chiavi, né token, né dati personali. Solo i nomi.
10. **Nessuna spesa, pubblicazione o unione di pull request senza il sì di Daniele.**
11. **Chi costruisce non approva**: tutto passa dall'agente `revisore`.
12. **Ogni correzione di Daniele diventa una lezione scritta** prima di essere applicata.
13. **Due regni, non tre. Quattro classi iniziali.**
14. **Farming e PvP spettacolari e bilanciati**: ogni modifica ai numeri passa da `strumenti/bilanciamento.mjs` e `strumenti/duelli.mjs`. I numeri stanno in `dati/`, mai nel codice.

## 4. Che cosa c'è nel pacchetto
| Dove | Che cosa contiene |
|---|---|
| `LEGGIMI.md`, `MESSAGGIO-DA-INCOLLARE.txt` | istruzioni per Daniele e primo messaggio della chat nuova |
| `MASTERPROMPT.md` | questo documento |
| `CLAUDE.md` | regole di lavoro da copiare nella radice del nuovo repository |
| `.claude/agents/revisore.md` | l'agente che approva o boccia |
| `CREDITS.md`, `.gitignore` | registro delle licenze e file da non salvare mai (chiavi comprese), già pronti |
| `docs/00` - `docs/17` | il gioco: regole, giocatori e gruppo, difficoltà, classi, combattimento, pietre, oggetti, mondo, mostri, dungeon, missioni, PvP, Compagnie, economia, mestieri, eventi, sociale, interfaccia |
| `docs/18` - `docs/23` | come si fa: direzione artistica, Blender, client Three.js, server, piattaforme, audio |
| `docs/24` - `docs/29` | come si lavora: tappe, prove, lezioni, studio del genere, fonti, decisioni aperte |
| `docs/30` | farming spettacolare, PvP spettacolare, equilibrio con i risultati delle simulazioni |
| `docs/31` - `docs/35` | Cloudflare, richieste di Daniele con la data, studio delle abilità, confronto con il genere, proposte da approvare |
| `docs/STATO.md` | diario: dove siamo, prossimo passo (da aggiornare a ogni sessione) |
| `dati/*.json` | classi, mostri, mappe, pietre, dungeon, oggetti, gruppo, eventi: pronti per il gioco |
| `dati/RAPPORTO-BILANCIAMENTO.md` | ore per livello, potenziamento, PvP, economia, controllati |
| `strumenti/` | formule e prove, simulatore, tabelle, controllo nomi, tavole di confronto, base umana per Blender |
| `riferimenti/daniele/` | **le immagini di Daniele: fonte di verità**, con ritagli dei dettagli |
| `riferimenti/confronto-metin2/` | grafica vecchia, solo per confronto interno |

**Contenuti già definiti**
<!-- TABELLA:conteggi -->
| Cosa | Quanto |
|---|---|
| Classi / Vie / abilità | 4 / 8 / 40 (più 4 di base e 8 Arti Supreme) |
| Mostri | 140 schede, 38 modelli base, più le versioni gemelle di Umbrar |
| Pietre Mistiche | 19 livelli più 5 speciali |
| Mappe | 10 (due hanno la gemella di Umbrar: 12 da costruire) |
| Dungeon | 11 |
| Serie di equipaggiamento | 16 |
| Cacce | 90 |
<!-- /TABELLA -->

## 5. TUTTE LE FUNZIONI
Ogni funzione ha un codice, il capitolo che la spiega e la tappa in cui si costruisce (docs/24). Usa i codici in `docs/STATO.md` per segnare che cosa è fatto. L'ordine segue la richiesta di Daniele: prima i giocatori e il gruppo.

### A. Giocatori e account
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| A1 | Accesso | ospite subito, poi e-mail con codice, passkey, Google, Apple | 1 | 2 |
| A2 | Personaggi | 5 per account, stesso regno, schermata attorno al fuoco | 1 | 2 |
| A3 | Creazione | regno, classe, due corpi, volto, capelli, colori, segni, nome | 1 | 3 |
| A4 | Canali | obiettivo 1.000 giocatori per mappa e canale, senza limite fisso, aperti da soli, con gli amici | 1 | 2 |
| A5 | Folla | 60 m di vista, 120 giocatori nello stesso punto | 1, 20 | 4 |
| A6 | Cambio di regno, nome, volto | con limiti e costi in Aurei | 1 | 5 |
| A7 | Magazzino di account e posta | tra i propri personaggi | 1, 6 | 5 |
| A8 | Prologo e prima ora | 60 minuti disegnati minuto per minuto | 2 | 3 |

### B. Gruppo ed esperienza condivisa
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| B1 | Gruppo da 2 a 8 | inviti, riquadri, capogruppo, rientro in 10 minuti | 1 | 2 |
| B2 | Esperienza condivisa | entro 60 m, bonus da +20% a +115%, spiegata a schermo | 1 | 2 |
| B3 | Due modi di dividere | equa o per livello | 1 | 2 |
| B4 | Affiatamento | +5% a 15 minuti, +10% a 45 | 1 | 2 |
| B5 | Antitraino | massimo 20 livelli di differenza, tetti per uccisione | 1 | 2 |
| B6 | Sette ruoli | Lama, Roccia, Scudo, Vento, Fonte, Eco, Passo | 1 | 2 |
| B7 | Comando | abilità del capogruppo da 1 a 20, ritorno al capo | 1 | 3 |
| B8 | Richiamo del Capitano | chiama i membri a sé | 1 | 3 |
| B9 | Bottino di gruppo | turni, dadi, personale nei dungeon | 1 | 2 |
| B10 | Ricerca gruppo | annunci, abbinamento, vicino a me | 1 | 3 |
| B11 | Mercenari | compagni guidati dal gioco quando manca gente | 1 | 3 |
| B12 | Patto del Maestro | il più alto si abbassa e accompagna | 1 | 5 |
| B13 | Segnali | rosa di 6 segnali 3D e simboli sui bersagli | 1 | 2 |

### C. Crescita e difficoltà
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| C1 | 100 livelli | circa 1.180 ore da soli, 700-830 in gruppo, tabella completa | 2 | 2 |
| C2 | Quattro lanterne | un punto caratteristica al 25, 50 e 75% del livello | 2 | 2 |
| C3 | Caratteristiche | Forza, Destrezza, Vitalità, Intelligenza, massimo 90 | 2 | 2 |
| C4 | Differenza di livello | tabella dell'esperienza relativa | 1, 2 | 2 |
| C5 | Sconfitta ed Eco | -2% dal 15, recupero del 75% tornando sul posto | 2 | 2 |
| C6 | Riposo e rientro | scorta di esperienza, aiuto a chi torna | 2 | 3 |
| C7 | Livelli Leggenda | 30 livelli dopo il massimo, tetto chiaro | 2 | 8 |
| C8 | Taratura automatica | simulatore e giocatori programmati | 2, 25 | 0 |

### D. Classi e abilità
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| D1 | Quattro classi | Guerriero, Ninja, Eclissario, Sciamana, due corpi l'una | 3 | 1-3 |
| D2 | Otto Vie | scelta al livello 5 con prova, cambio possibile | 3 | 3 |
| D3 | 40 abilità | 3 attacchi e 2 potenziamenti per Via, più base | 3 | 1-3 |
| D4 | Gradi C, B, A, S | 10 letture riuscite per grado (7 su 10 verso B, 5 su 10 verso A); Pietre del Ricordo | 3 | 3 |
| D5 | Varianti | due per abilità dal grado B | 3 | 3 |
| D6 | Arte Suprema | una per Via, livello 70, missione propria | 3 | 7 |
| D7 | Maschere | trasformazioni in mostri, solo contro i mostri | 3 | 7 |
| D8 | Lingue dei regni | capire la chat nemica un po' alla volta | 3 | 5 |
| D9 | Preset | tre pagine complete, cambio con un tocco | 3 | 3 |

### E. Combattimento
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| E1 | Movimento e camera | corsa, salto, nuoto, camera morbida, piedi a terra | 4 | 1 |
| E2 | Sequenza base | 3 colpi, quarto al 30, quinto al 50, area | 4 | 1 |
| E3 | Fluidità | memoria dei tasti 0,45 s, tutto si interrompe, fermo immagine | 4 | 1 |
| E4 | Schivata | 2 cariche, momento perfetto premiato | 4 | 1 |
| E5 | Danno, critico, elementi | formula unica, sei elementi | 4 | 1 |
| E6 | Controlli con resistenza | mai fermi più di 1,2 s, barra di equilibrio dei boss | 4 | 3 |
| E7 | Segnali di pericolo | forme che si riempiono, colore riservato | 4 | 1 |
| E8 | Bersaglio e cure intelligenti | tocco, TAB, compagno selezionato | 4 | 2 |
| E9 | Attacco continuo e cammino automatico | comodità sì, pilota automatico no | 4 | 2 |
| E10 | Intelligenza dei mostri | turni, distanza, minaccia, ritorno, sonno | 4 | 1-2 |
| E11 | Reazioni tra classi | 6 combinazioni da scoprire | 4 | 4 |
| E12 | Accessibilità | colori, scossa, tempi, una mano sola | 4 | 3 |

### F. Pietre Mistiche
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| F1 | Caduta | annuncio, scia, impatto, cratere | 5 | 2 |
| F2 | Ondate | 7 soglie, gruppi crescenti | 5 | 2 |
| F3 | Leggi | 19 pietre, una meccanica diversa per livello | 5 | 2-7 |
| F4 | Bottino e proprietà | per contributo, tabella completa | 5 | 2 |
| F5 | Pietre speciali | d'Oro, Muta, Corrotta, Primordiale, Tempesta | 5 | 4-5 |
| F6 | Libro delle Pietre | collezione con aspetti | 5 | 5 |

### J. Farming
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| J1 | Ritmo a tre velocità | qualcosa ogni 30 secondi, 5 minuti, 30 minuti | 30 | 2 |
| J2 | Branchi e raduno | 5-8 mostri, abilità ad area, colpo grosso | 30 | 1 |
| J3 | Catena di caccia | fino a +8% finché non ti fermi | 30 | 2 |
| J4 | Incontri a sorpresa | Dorato, Antico, Portatore, Smarrito, Sciame | 30 | 3 |
| J5 | Bottino che emoziona | luci e suoni per rarità, riassunto della serata | 30 | 2 |
| J6 | Caccia mirata | scegli l'oggetto, vedi dove e quanto è probabile | 30 | 5 |
| J7 | Covi di gruppo | 25-40 mostri, per 3-8 giocatori | 30 | 3 |
| J8 | Nessuna guerra per il posto | più gente, più mostri; zone in fermento | 30 | 3 |

### G. Oggetti e Fabbro
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| G1 | Budget di potenza | somma 100, nessuno strato nuovo | 6 | 2 |
| G2 | 9 posti più 5 di aspetto | tutto visibile addosso | 6 | 2 |
| G3 | 16 serie, 4 rarità | aspetto unico per serie | 6 | 2-7 |
| G4 | Borsa a griglia | 4 pagine 5 x 9, ordina, confronta, blocca | 6 | 2 |
| G5 | Fabbro da +0 a +9 | -1 se fallisce, Ardore, aiuti, probabilità scritte | 6 | 2 |
| G6 | Aure +7, +8, +9 | nel colore del regno, armatura incandescente | 6, 18 | 2 |
| G7 | Trasferimento del grado | a -2 sull'oggetto nuovo | 6 | 5 |
| G8 | Risveglio | oltre il +9, dal livello 90, senza azzardo | 6 | 7 |
| G9 | Incisioni | bonus casuali, vedi prima di accettare, blocca una riga | 6 | 3 |
| G10 | Frammenti d'Eco | da incastonare, tre uguali fanno sempre il grado dopo | 6 | 3 |
| G11 | Pozioni, tonici, piatti | taglie, attese, uso automatico uguale per tutti | 6 | 2 |
| G12 | Magazzino | 3 pagine gratis, altre in Aurei | 6 | 3 |

### H. Mondo
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| H1 | 12 mappe | due gemelle per regno, le altre comuni | 7 | 1-7 |
| H2 | Borgo di Lumeria | la piazza dell'immagine, 12 persone utili | 7 | 1 |
| H3 | Capitali e Porto Franco | commercio tra regni | 7, 13 | 4-5 |
| H4 | Giorno, notte, meteo | 96 minuti, uguale per tutti | 7 | 3 |
| H5 | Minimappa che si espande | tocchi e ci va da solo, filtri | 7 | 3 |
| H6 | Viaggi | viaggiatrice, ritorno, segnalibri | 7 | 3 |
| H7 | Segreti e panorami | uno ogni 5 minuti di cammino | 7 | 3 |
| H8 | Caricamento continuo | nessuna attesa dentro la mappa | 20 | 1 |

### I. Mostri e boss
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| I1 | 107 mostri | comportamento proprio, mai solo ricolorati | 8 | 1-7 |
| I2 | Élite e capi di mappa | ogni 10 minuti, ogni 3 ore | 8 | 3 |
| I3 | Boss mondiali | 20-120 giocatori, parti del corpo | 8 | 4-7 |
| I4 | Bestiario | modello 3D, bottino e probabilità scritte | 8 | 5 |
| I5 | Protezione dalla sfortuna | dopo 10 tentativi la probabilità sale | 8 | 3 |

### L. Dungeon
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| L1 | Istanze di gruppo | vita secondo i presenti, rientro, bottino personale | 9 | 3 |
| L2 | Cripta di Lumeria | primo dungeon, Re Sepolto, rari viola | 9 | 3 |
| L3 | Miniere, Rocca, Nido | 22-58 | 9 | 5-7 |
| L4 | Spira del Vespro | 9 piani, Fabbro speciale | 9 | 7 |
| L5 | Faro, Catacombe, Forgia | 60-95 | 9 | 7 |
| L6 | Trono dell'Eclisse | raid da 8-16 | 9 | 7 |
| L7 | La Fenditura | piani senza fine, classifica | 9 | 7 |
| L8 | Eroica e record | più meccaniche, premi estetici | 9 | 7 |

### M. Missioni
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| M1 | Storia in 8 atti | con scelte che cambiano scene, non forza | 10 | 3-7 |
| M2 | 90 cacce | una per livello, 15% di esperienza | 10 | 2-7 |
| M3 | Bacheca e settimanali | si accumulano, mai obbligatorie | 10 | 3 |
| M4 | Ricerche del Saggio | 10, bonus permanenti piccoli, riescono sempre | 10 | 5 |
| M5 | Eventi vivi | succedono sulla mappa, partecipa chi passa | 10 | 5 |

### N. Regni e PvP
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| N1 | Due regni: Solenne e Umbrar | bonus uguali e contrari, arte e musica proprie | 0, 7, 11 | 4 |
| N2 | Regole di zona | villaggi sicuri, incursioni, mappe aperte | 11 | 4 |
| N3 | Duelli e arene | 1, 2, 3 contro altrettanti, stagioni, pareggiate | 11 | 4 |
| N4 | Tre Torri | ogni sera 25 minuti, equilibrio tra regni | 11 | 4 |
| N5 | Assedio della Cittadella | 60 contro 60 ogni due settimane | 11 | 7 |
| N6 | Fama | 9 titoli; sale uccidendo mostri, scende uccidendo giocatori; un oggetto che può cadere; protezioni | 11 | 4 |
| N7 | Caccia all'Uomo | tutti contro tutti, nomi nascosti | 11 | 7 |
| N8 | Spettatori e replay | con ritardo | 11 | 5 |
| N9 | Difese dagli abusi | niente uccisioni a ripetizione, premi annullati | 11 | 4 |
| N10 | Rivali, serie, taglie | il PvP che si racconta il giorno dopo | 30 | 4 |
| N11 | Terza forza | i Razziatori attaccano chi è in vantaggio | 11, 30 | 4 |
| N12 | Mosse finali e podio | inquadratura breve, migliori in posa | 30 | 4 |

### O. Compagnie
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| O1 | Fondazione e vetrina | livello 30, stendardo disegnato, ricerca | 12 | 5 |
| O2 | 20 livelli, 80 membri | donazioni, missioni di Compagnia | 12 | 5 |
| O3 | Gradi e permessi | con registro di ogni prelievo | 12 | 5 |
| O4 | Sei abilità | Spirito di Compagnia | 12 | 5 |
| O5 | Sala | per tutte, stanze da costruire | 12 | 5 |
| O6 | Quattro tipi di guerra | campo, punti, stendardo, assedio | 12 | 5 |
| O7 | Fortezze | cinque, a rotazione, premi senza forza | 12 | 8 |
| O8 | Prova delle Compagnie | 10-20 giocatori | 9, 12 | 7 |

### P. Economia
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| P1 | Aurei con termometro | entrate e uscite misurate ogni giorno | 13 | 2-5 |
| P2 | Scambio diretto | doppia conferma, contro le truffe | 13 | 3 |
| P3 | Bancarelle | aperte 24 ore anche da scollegati | 13 | 5 |
| P4 | Ricerca, ordini, aste | prezzo medio, filtri sulle Incisioni | 13 | 5 |
| P5 | Difesa dai venditori d'oro | registro, limiti, quarantena | 13, 16 | 5 |
| P6 | Negozio di soli aspetti e comodità | mai forza, mai casse, prezzo in euro; qui si vende il cambio del nome (Daniele, 30/12/2026) | 13 | 8 |

### Q. Mestieri, cavalcature, famigli, collezioni
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| Q1 | Cavalcatura | 3 stadi, 30 livelli, combattimento in sella | 14 | 5 |
| Q2 | Famigli | 6 specie, carattere, bonus piccolo | 14 | 7 |
| Q3 | Pesca | minigioco di mano, 45 pesci, gare | 14 | 5 |
| Q4 | Miniera | vene condivise, colpi precisi | 14 | 5 |
| Q5 | Erbe e cucina | 60 ricette, tavolata di gruppo | 14 | 5 |
| Q6 | Gioielliere e sarto | firma dell'artigiano, tinture | 14 | 7 |
| Q7 | Imprese, titoli, guardaroba, album | nessuna statistica | 14 | 5 |
| Q8 | Gioco di carte alla locanda | 3 minuti, senza soldi veri | 14 | 8 |
| Q9 | Casa | arredi e visite, ultimo sistema | 14 | 8 |

### R. Eventi e lungo termine
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| R1 | Calendario | orari umani, entrata con un tocco | 15 | 5 |
| R2 | Eventi fissi | Pietra Primordiale, Vero o Falso, Ultimo in Piedi, pesca, mercante | 15 | 5 |
| R3 | Feste e tesori | ogni mese | 15 | 8 |
| R4 | Stagioni | 12 settimane, nessun azzeramento | 15 | 8 |
| R5 | Strumento per i contenuti | dati modificabili senza codice | 15, 21 | 6 |

### S. Sociale
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| S1 | Chat a schede | vicini, gruppo, Compagnia, commercio, regno, messaggi | 16 | 2 |
| S2 | Frasi pronte ed emote | tradotte, anche in coppia | 16 | 3 |
| S3 | Amici, profilo, foto | diario dei momenti, modalità foto | 16 | 3-5 |
| S4 | Matrimonio e amicizia giurata | cerimonia, niente forza | 16 | 7 |
| S5 | Blocca, segnala, modera | conseguenze graduali, umano per i casi gravi | 16 | 6 |
| S6 | Protezione dei minori e privacy | chat limitata, cancellazione account | 16, 22 | 6 |

### T. Interfaccia
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| T1 | Schermata come l'immagine | ritratto, barre, minimappa, chat, 6 abilità, pozioni | 17 | 1 |
| T2 | Telefono | levetta, pulsanti ad arco, zone sicure, una mano | 17 | 1 |
| T3 | Mouse, tastiera, gamepad | tasti modificabili, clic per muoversi | 17 | 1-3 |
| T4 | Tutte le finestre | 13 finestre con contenuto definito | 17 | 2-6 |
| T5 | Lingue | italiano e inglese, testi separati dal codice | 17 | 3-8 |

### U. Grafica e suono
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| U1 | Guerriero fedele alla bozza | con varianti pesante e incandescente | 18, 19 | 1 |
| U2 | Equipaggiamento modulare | ogni pezzo si vede, stesso scheletro | 19 | 2 |
| U3 | Villaggio modulare | tegole, colonne, portale, forgia | 18, 19 | 1 |
| U4 | Vegetazione, pinnacoli, acqua, cielo | regole precise e difetti da evitare | 18, 20 | 1 |
| U5 | Animazioni con peso | stoffe e capelli in movimento | 18, 19 | 1 |
| U6 | Effetti delle abilità | cinque momenti, un colore per Via | 3, 18 | 1-3 |
| U7 | Quattro qualità grafiche | bassa, media, alta, ultra, scelta automatica | 18, 20 | 1 |
| U8 | Musica e suoni | propri per regno, mappa, pietra, abilità | 23 | 3 |

### V. Tecnica, server, piattaforme
| Codice | Funzione | In breve | Cap. | Tappa |
|---|---|---|---|---|
| V1 | Client Three.js | scelta del renderer con misure, caricamento a pezzi | 20 | 0-1 |
| V2 | Stessa simulazione in server e in locale | anteprime giocabili con un tocco | 20, 21 | 0 |
| V3 | Server che decide | 20 cicli al secondo, vista a griglia | 21 | 2 |
| V4 | Previsione e interpolazione | fluido con 150 ms di ritardo | 21 | 2 |
| V5 | Banca dati e registro | scambi sicuri, copie, ripristino | 21 | 2 |
| V6 | Sicurezza e anti bot | verifiche lato server, limiti | 16, 21 | 2-6 |
| V7 | Web, Android, PC | un solo codice | 22 | 1-3 |
| V8 | iPhone, Mac, Linux | dopo Android e Windows | 22 | 6 |
| V9 | Prove automatiche | formule, dati, modelli, rete, prestazioni | 25 | 0 |

**Non fa parte del gioco** (e non va proposto): alchimia, energia per i bonus, fasce che assorbono statistiche, talismani a strati, costumi con forza, oggetti distrutti, ruote della fortuna, caccia automatica, livelli oltre il 99 a pacchetti, doni quotidiani che puniscono chi manca.

## 6. La tecnica in una pagina
- **Client**: Three.js (r188 alla data di questo pacchetto) con TypeScript e Vite. WebGPU quando c'è, WebGL2 altrimenti: la scelta finale si fa con le misure della tappa 0. Interfaccia in HTML sopra il canvas.
- **Simulazione condivisa** in un pacchetto unico (`packages/sim`, accanto a `packages/shared` per formule e dati e `packages/protocol` per i messaggi): gira nel server Node quando si gioca online e in un Worker del browser quando Daniele prova un'anteprima da solo.
- **Server** autoritativo in Node, WebSocket binario, 20 cicli al secondo, PostgreSQL.
- **Modelli** in Blender guidato da Python (`bpy`), dal modello ad alta definizione a quello leggero con texture cotte, GLB compressi con texture KTX2.
- **Piattaforme**: web installabile, Android e iPhone con Capacitor, computer con Electron.
- Versioni esatte, ragioni e rischi in docs/19-22. Le versioni cambiano: ricontrollale prima di installare.

## 7. Come lavori
1. **Una tappa alla volta** (docs/24), **un passo intero alla volta**.
2. **Prima i blocchi semplici** per provare spazi e meccaniche, poi l'arte definitiva.
3. **Più agenti** quando servono a finire prima (Daniele li ha chiesti per questo lavoro): dividi in parti che non si toccano, dai a ognuno file e confini precisi, rileggi tu il risultato. Il `revisore` è sempre separato e non costruisce mai.
4. **Guarda quello che fai**: apri ogni immagine prima di mostrarla, fianco a fianco con il riferimento.
5. **Misura** la fluidità, non fidarti dell'impressione. Nel cloud confronti, sul telefono di Daniele giudichi.
6. **Salva spesso** con messaggi chiari e aggiorna `docs/STATO.md` a fine sessione: chi arriva dopo deve capire in due minuti.
7. **Sii onesto**: se una cosa non riesce, dillo subito, con le alternative e una raccomandazione.

## 8. La prima sessione, passo per passo
1. Estrai il pacchetto (può arrivare senza estensione: è uno zip). Copia nel nuovo repository `CLAUDE.md`, `CREDITS.md`, `.gitignore`, `.claude/`, `docs/`, `dati/`, `strumenti/`, `riferimenti/` e questo file. Non mettere nel repository pubblico la cartella `riferimenti/confronto-metin2/`.
2. Leggi: questo file, docs/00, 01, 02, 30, 18, 19, 20, 24, 26. Guarda le due immagini di Daniele e la tavola obiettivo.
3. Lancia `node --test strumenti/formule.test.mjs`, `node strumenti/bilanciamento.mjs`, `node strumenti/genera-tabelle.mjs --controlla`: devono passare.
4. Controlla l'ambiente e la rete. Se manca l'accesso a un sito utile, manda **un solo** messaggio a Daniele con la lista completa e i passi esatti (LEGGIMI, punto 3). Intanto continua con quello che c'è.
5. Scrivi a Daniele cinque righe: che cosa hai capito, che cosa farai per primo, che cosa vedrà e quando. Niente elenchi di domande.
6. Comincia la **tappa 0**, poi subito la **tappa 1**.
7. Fine sessione: `docs/STATO.md` aggiornato, lavoro salvato, a Daniele un'immagine o una prova da toccare.

## 9. Come capiamo di aver vinto
- Uno screenshot messo accanto all'immagine di Daniele regge il confronto.
- Il telefono non scalda e non scatta.
- Quattro amici rompono una pietra insieme e uno dice "ancora una".
- Dopo un mese c'è ancora qualcosa da desiderare, e nessuno ha dovuto pagare per averlo.
- Chi ha amato Metin2 dice: "è come me lo ricordavo, non com'era".
