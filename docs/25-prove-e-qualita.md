# 25. Prove, misure, qualità

## 25.1 Chi controlla che cosa
| Controllo | Chi | Quando |
|---|---|---|
| Formule, bottino, potenziamento, esperienza | prove automatiche | a ogni salvataggio |
| Dati (riferimenti, livelli scoperti, nomi vietati) | `bilanciamento.mjs`, `controllo-nomi.mjs`, `genera-tabelle.mjs --controlla` | a ogni salvataggio |
| Modelli (triangoli, texture, ossa, nomi) | controllo dei GLB (docs/19) | a ogni esportazione |
| Aspetto | agente `revisore`, fianco a fianco con il riferimento | prima di ogni consegna |
| Fluidità | scena di misura fissa | a ogni tappa e quando si tocca la grafica |
| Rete | client di prova con ritardo e perdita | a ogni tappa dalla 2 |
| Divertimento | persone vere | dalla tappa 1 |

**Regola**: se una prova fallisce si ripete solo quella finché non passa, poi una volta tutte. Una prova non si cancella né si salta per far diventare tutto verde.

## 25.2 Obiettivi misurabili
| Misura | Telefono medio (qualità media) | PC medio (alta) |
|---|---|---|
| Fotogrammi al secondo, mappa aperta con 20 giocatori e 40 mostri | 60, peggior 1% sopra 45 | 60 fissi, 120 se lo schermo li ha |
| Assedio da 120 | 30 | 60 |
| Tempo CPU per fotogramma | meno di 8 ms | meno di 5 ms |
| Chiamate di disegno | 100 al massimo | 250 al massimo (600 in ultra) |
| Triangoli visibili | 500.000 al massimo | 1,5 milioni (4 in ultra) |
| Memoria grafica | meno di 500 MB (texture 300) | meno di 1,2 GB (2 in ultra) |
| Primo avvio fino al gioco | meno di 15 s con 4G | meno di 8 s |
| Primo scaricamento | 3 MB per la prima schermata, 15 fino alla creazione, 60 dentro la Valle, il resto mentre giochi | uguale |
| Dal tocco al movimento | meno di 50 ms | meno di 35 ms |
| Batteria | almeno 3 ore di gioco | - |
| Traffico in arrivo | 4 KB al secondo a caccia, 12 in città, mai oltre 40 in assedio | uguale |

"Telefono medio" = un Android da circa 200-250 euro di due o tre anni fa. Il modello preciso di riferimento è quello di Daniele: chiederglielo una volta e scriverlo in `docs/STATO.md`. Nel cloud non c'è una scheda grafica vera: **le misure nel cloud servono solo a confrontare tra loro due versioni**, quelle vere si fanno sui dispositivi.

## 25.3 Scatti e video di prova
- Indirizzi con parametri per ricreare sempre la stessa inquadratura: posizione, camera, ora, tempo, qualità, classe, arma, grado, mostri fermi, interfaccia sì o no, rallentatore. Seme casuale fisso.
- **Inquadrature fisse** da rifare a ogni tappa: le due delle bozze, panorama della valle, combattimento da 6 metri, pietra che cade, notte, Umbrar, telefono in orizzontale. "Prima" e "dopo" sempre identici.
- Prima di dare uno scatto al revisore: niente davanti alla camera, nessuna scritta tagliata o coperta, nessun modello dentro un altro, personaggio riconoscibile, soggetto al centro, momento giusto dell'azione.
- Per i movimenti: sequenza di 8 fotogrammi di lato a camera ferma e un video di 5-10 secondi.

## 25.4 Bilanciamento
`node strumenti/bilanciamento.mjs` dopo ogni modifica ai dati, rapporto allegato alla modifica. Dalla tappa 2 si aggiungono personaggi guidati da programmi che giocano 24 ore simulate: ore per livello, Aurei, bottino, vittorie tra Vie. Scarto ammesso dal modello: 15%.

## 25.5 Rete e server
Ritardo 150 ms con variazione di 40 e perdita del 2%: il gioco resta piacevole. Prove di disconnessione nel mezzo di scambio, potenziamento, raccolta, cambio mappa, dungeon. 300 personaggi (poi 1.000, obiettivo di Daniele) e 600 mostri in una mappa per un'ora con passo del server sotto i 25 ms nel 95% dei casi e sotto i 50 nel 99%. Le otto prove di carico sono in docs/21.16. Ripristino da una copia di sicurezza provato ogni mese.

## 25.6 Prove con le persone
Quattro domande, sempre uguali: che cosa ti è piaciuto di più, dove ti sei annoiato, che cosa non hai capito, giocheresti ancora domani? Guardare in silenzio vale più di spiegare. Ogni risposta ripetuta da due persone diventa un lavoro.

## 25.7 Definizione di "fatto"
Una cosa è fatta quando: funziona, è provata, è misurata, è approvata dal revisore, è nei testi e nei dati, è scritta in `docs/STATO.md`, e Daniele l'ha vista. Altrimenti è "in corso", e si dice così.
