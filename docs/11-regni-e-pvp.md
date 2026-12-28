# 11. Regni, guerra e PvP

Il PvP è al centro del gioco (deciso da Daniele). Valori in `dati/regole.json`, durata degli scontri controllata dallo strumento di bilanciamento.

## 11.0 Due regni, non tre
Deciso da Daniele. Due regni vogliono dire storie più chiare, code più brevi e gente ovunque, ma manca il terzo che si allea contro il più forte. Per questo ci sono: posti di guerra uguali, aiuto a chi è in meno, una **terza forza** guidata dal gioco che attacca chi è in vantaggio e nessun premio di forza al vincitore. Il bonus di regno vale solo contro l'altro regno e si annulla esattamente: Solenne riceve i danni divisi per 1,10, Umbrar li infligge moltiplicati per 1,10. Le cose che rendono il PvP spettacolare (rivali, serie, taglie, mosse finali) e i risultati delle simulazioni sono in docs/30.

## 11.1 Dove si può combattere tra giocatori
| Luogo | Regola |
|---|---|
| Villaggi, Porto Franco, zone di partenza | mai |
| Prati dei principianti (le zone di una mappa con i mostri più deboli, `libera: false`) | solo duelli accettati |
| Il resto delle mappe del proprio regno, anche la prima | dal livello 15: duelli, e modalità **Libera** tra compagni di regno (11.10) |
| Colline di Aurelia, Boschi di Nyxhal | i nemici dell'altro regno possono entrare come **incursori**; i difensori in casa hanno +5% difesa |
| Terre di Confine e mappe neutrali | aperto tra regni. Vietato attaccare chi ha 15 livelli meno di te |
| Arene, guerre, fortezze | regole proprie |

**Libera, approvata da Daniele il 25/12/2026** ("Dal 15, anche nella prima mappa"): vale fuori dalle zone sicure e dai prati dei principianti. Non puoi colpire un compagno di regno che ha **15 o più livelli meno di te**; lui può colpire te, e allora puoi rispondere. Chi è cattivo resta colpibile da tutti, tranne nelle zone sicure e nei prati. Nella prima mappa i prati sono la zona fino al livello 14; Cedrombra, Tumuli e Gola sono aperte. Numeri in `dati/regole.json`, `pvp.libera`.

**Un regno solo aperto** (Daniele, 25/12/2026): finché c'è solo Solenne la modalità Regno non avrebbe nessuno da colpire, quindi non si mostra e chi è nuovo parte in Pace. Onore, cattivi, Libera e oggetti persi valgono tra compagni di Solenne. I regni aperti stanno in `dati/regole.json`, `regni.aperti`.

## 11.2 Quanto dura uno scontro
A parità di livello ed equipaggiamento un duello dura in media **20 secondi** (otto su dieci tra 14 e 28), contando schivate, cure e controlli. Un colpo solo non toglie mai più del **25% della vita**: è una regola del server, così nessuno muore senza aver potuto reagire. Il danno tra giocatori si moltiplica per `0,26 − 0,0011 × (livello − 15)`. Numeri provati con `strumenti/duelli.mjs`, risultati in docs/30.9.

La forza conta, ma non decide: un personaggio con il 15% di forza in più contro un giocatore pari dovrebbe vincere circa 6-7 volte su 10. Nelle **arene di stagione** l'equipaggiamento è pareggiato.

## 11.3 Duelli e arene
- **Duello**: proposta con scommessa in Aurei (massimo 100.000), 3 round, si combatte dentro un cerchio di luce, chi guarda può applaudire. Alla fine si torna con vita piena.
- **Arene** (Maestra dei Duelli): 1 contro 1, 2 contro 2, 3 contro 3. Partita di 3 round da 90 secondi, poi il cerchio si stringe. Equipaggiamento pareggiato, pozioni vietate.
- **Classifica** per classe e per modo, 7 gradi (Ferro, Bronzo, Argento, Oro, Giada, Ossidiana, Eclisse), 10 partite di prova, abbinamento per abilità, stagioni di 12 settimane. Premi: aspetti, titoli, cornici, Fama.
- **Spettatori** con ritardo di 10 secondi e **replay** delle ultime 5 partite, utile anche per capire i propri errori.

## 11.4 Le Tre Torri (guerra di ogni sera)
Ore 20:30, 25 minuti, Terre di Confine. Torre dell'Alba, Torre del Vespro, Torre del Guado.
- Si conquista restando nel cerchio: più giocatori, più veloce, massimo 8 contano.
- Ogni torre dà 1 punto ogni 5 secondi; rompere una **Pietra Corrotta** vicino a una torre ne dà 25; portare una **fiaccola** da un campo a una torre 10.
- Rientro ogni 12 secondi dal campo base, più lento per il regno in vantaggio.
- **Equilibrio**: si entra fino a 80 per regno; se un regno ha il 30% in meno di presenti riceve fino a +15% vita e difesa.
- **Terza forza**: i Razziatori del Confine attaccano sempre le torri del regno in vantaggio.
- **Premio**: il regno che vince ha +8% esperienza nelle mappe neutrali fino al giorno dopo e la sua luce in cielo. Chi perde riceve comunque Fama e Aurei.

## 11.5 Assedio della Cittadella
Ogni due domeniche alle 21:00, 60 contro 60 (più riserve), 40 minuti. Tre fasi: le mura (arieti, scale, catapulte), il cortile (quattro fuochi da spegnere), il trono (una persona del regno deve restarci seduta 90 secondi). Il regno vincitore per due settimane decide la bandiera del Cuore dell'Impero, l'aspetto della Cittadella e un piccolo sconto dai PNG di quella mappa. Niente forza.

## 11.6 Fama
Da -20.000 a +20.000, nove titoli per regno.
| Fama | Solenne | Umbrar |
|---|---|---|
| +15.000 | Luce del Regno | Voce della Luna |
| +10.000 | Paladino | Guardiano del Velo |
| +5.000 | Difensore | Custode |
| +1.000 | Onorato | Rispettato |
| 0 | Cittadino | Cittadino |
| -1.000 | Inquieto | Inquieto |
| -5.000 | Violento | Violento |
| -10.000 | Rinnegato | Rinnegato |
| -15.000 | Nemico di Tutti | Nemico di Tutti |

- **Sale uccidendo tantissimi mostri** (Daniele, 24/12/2026): contano solo quelli vicini al tuo livello; élite, capi e Pietre valgono di più. **Un mostro del tuo livello o più alto dà 1 punto ogni 4, da 1 a 9 livelli più basso 1 ogni 6, più basso ancora niente**; chi è sotto zero sale più in fretta: 1 punto a mostro, o 1 ogni 2. Élite 10, Pietra 20, capo 50 (approvato da Daniele il 25/12/2026). In più, un poco: guerra, torri, dungeon la prima volta al giorno, rialzare e curare in guerra. **Non sale stando fermi**: il vecchio "+1 ogni 3 minuti" è tolto.
- **Scende uccidendo gli altri personaggi**: un compagno di regno che non si difende (-2.000), o **-3.000** se ha almeno 10 livelli meno di te; **aiutare** un altro a farlo, con colpi o cure negli ultimi 10 secondi (-1.000); insistere sullo stesso giocatore (dopo 3 uccisioni in un'ora niente premi e -200).
- **A cosa serve**: titolo, aspetti, Pietre del Ricordo, prezzi dei PNG (±5%).
- **Chi è cattivo può essere attaccato da tutti, anche da chi è in Pace** (Daniele, 24/12/2026), e chi lo batte non perde Fama. Le guardie lo attaccano a vista con Fama sotto -5.000. Lui può sempre difendersi.

**Che cosa si può perdere** (deciso da Daniele, 24/12/2026). Battuto da un altro giocatore puoi lasciare a terra **un** oggetto della borsa, uno solo: l'altro lo raccoglie. Mai quello che indossi.
- **Tutti**: una probabilità piccolissima, l'1%, e **solo se chi ti batte ha un livello più basso, uguale o al massimo 5 più del tuo**. Oltre, niente.
- **Chi è cattivo** (Fama da -1.000 in giù): 10% da Inquieto, 25% da Violento, 45% da Rinnegato, 70% da Nemico di Tutti. Rischia **sempre**: il limite dei 5 livelli non lo protegge.
- **Non cadono mai**: quello che si indossa, gli oggetti legati e di missione, le pozioni, gli Aurei, il magazzino. Di una pila cadono al massimo 20 pezzi.
- Lo stesso giocatore che ti batte di nuovo entro un'ora non fa cadere niente.
- **Chi raccoglie**: per 15 secondi solo chi ha vinto, per altri 15 il suo gruppo, poi tutti, anche chi ha perso.
- Battuti da un mostro, in duello, in arena o in guerra a orario: non si perdono oggetti.
- **Il lucchetto non protegge** (lo dice il suo testo). Protegge il **Taschino Cucito**: 6 caselle sicure, gratis, una cosa per casella. Non vale per chi è cattivo.
- **Protezioni**: **Anello del Giuramento** (si indossa: al posto della cosa persa si spezza lui, una volta sola, anche per i cattivi), **Lacrima dell'Eco** (contro i mostri, l'esperienza: docs/02.5), **Sale dell'Espiazione** (+500 Fama, solo sotto zero, uno al giorno, mai oltre zero). Si trovano e si fabbricano giocando, mai con soldi veri.
- **Dove si trovano oggi**: l'Anello dagli élite (1,6%, cioè 30 minuti di caccia); la Lacrima dalle Pietre (8,3%, cioè 15 minuti) e dal Saggio, al prezzo di 15 minuti di caccia del proprio livello. Sale e Mantello del Viandante ci sono ma nessuno li lascia ancora: mancano le probabilità di pesca, raccolte ed eventi (docs/29, 44).
- Tutti i numeri li ha approvati Daniele il 25/12/2026 (docs/35, 1). Stanno in `dati/regole.json`: `fama`, `pvp.oggettoPerso`, `protezioni`.

## 11.7 Contro le cattive abitudini
- Premi PvP nulli tra chi è nello stesso gruppo, Compagnia, indirizzo o si uccide a ripetizione.
- Chi viene ucciso 3 volte in 5 minuti nello stesso posto riceve l'offerta di rinascere altrove e 60 secondi in cui non può essere attaccato.
- Livelli molto diversi: il danno verso chi ha 10 o più livelli in meno si riduce del 5% per livello.
- Nessun bonus permanente al regno vincente: niente palla di neve.
- Alla creazione del personaggio il regno meno popolato offre un premio estetico.

## 11.8 Zona di Caccia all'Uomo (dal livello 50)
Mappa speciale aperta il venerdì e il sabato per un'ora: tutti contro tutti, nomi e regni nascosti, ognuno vede solo la classe. Ogni sconfitta vale 2 stelle, morendo perdi metà delle stelle, per salvarle devi raggiungere un'uscita e resistere 60 secondi. Equipaggiamento pareggiato. I tre migliori della settimana hanno una statua a Porto Franco.

## 11.9 Quando è fatto
- Le otto Vie stanno tra il 44% e il 56% di vittorie in arena con giocatori di pari abilità.
- 160 personaggi guidati da programmi combattono per una torre senza che il server superi i 50 ms per ciclo.
- Dieci persone vere giocano una sera alle Torri e chiedono quando si rifà.

## 11.10 Le modalità di combattimento
Richiesta di Daniele del 24/12/2026: la modalità pacifica, quella libera "che ti permette di uccidere tutti" e le zone sicure. I luoghi e il livello della Libera li ha approvati il 25/12/2026 (11.1). La Vendetta l'ha approvata il 28/12/2026: "puoi attaccare chi ti attacca per 5 minuti, basta che l'altro ti attacca anche 1 sola volta e fino a che muore o che passano i 5 minuti".

| Modalità | Chi puoi colpire |
|---|---|
| **Pace** | nessun giocatore, **tranne chi è cattivo** (Fama negativa oltre la soglia), i duelli e le arene |
| **Regno** | come Pace, più i giocatori dell'altro regno. Non si mostra finché è aperto un regno solo |
| **Vendetta** | come Regno, più chi ti ha attaccato, anche una volta sola: per 5 minuti dall'ultimo attacco o finché muore, per mano di chiunque. Uscire dal gioco e rientrare non salva chi ha attaccato. Chi si vendica non apre un conto contro di sé. I due lo leggono sullo schermo e vedono il nome rosso |
| **Compagnia** | come Regno, più la Compagnia con cui sei in guerra dichiarata |
| **Libera** | tutti, anche del tuo regno, tranne il gruppo e la tua Compagnia. Uccidere chi non si difende costa Fama (11.6) |

- Un pulsante accanto al ritratto mostra la modalità e la cambia. Su computer anche un tasto.
- Non si cambia durante uno scontro. Chi è in Libera lo vedono tutti (17.8).
- **La modalità non toglie le protezioni**: zone sicure, personaggi sotto il 15, differenza di livello, chi è appena rinato.
- **Essere in Pace non rende invulnerabili**: chi è in Libera o dell'altro regno può colpirti dove la mappa lo permette. Rispondere a chi ti attacca non costa mai Fama, e si può sempre, **in qualunque modalità**: solo contro chi ti ha colpito e per pochi secondi (`fama.siDifende` nei dati). Restano fuori il gruppo, le zone sicure e chi è sotto il livello minimo. Il danno restituito dall'armatura non conta come risposta, e i colpi di un duello finiscono con il duello.
- **Zone sicure**: entrando e uscendo compare una scritta breve ("Zona sicura", "Qui si combatte") e la minimappa segna il confine. Lo stesso per i **prati dei principianti** e per il punto in cui comincia a valere la Libera (a chi ha almeno il livello 15). Dentro non si colpisce e non si è colpiti, nemmeno i cattivi.
- **Guardie**: ai confini dei villaggi attaccano i cattivi e, nelle mappe di regno, gli incursori.
- **Mantello del Viandante Senza Nome**: si indossa e nasconde il titolo della Fama agli altri. Non toglie nessuna conseguenza: chi può colpirti ti vede rosso come prima. Si trova giocando, mai in vendita.
