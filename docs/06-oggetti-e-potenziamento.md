# 6. Oggetti, Fabbro, Incisioni e Frammenti d'Eco

Dati: `dati/oggetti.json`, `dati/potenziamento.json`, `dati/incisioni.json`, `dati/frammenti-eco.json`.

## 6.1 Il budget di potenza (la legge che evita gli errori degli altri)
Tutta la forza di un personaggio di livello 99 viene da qui. **La somma fa 100 e non cresce mai.**

| Fonte | Parte della forza |
|---|---|
| Livello, caratteristiche, grado delle abilità | 30% |
| Equipaggiamento e potenziamento | 35% |
| Incisioni | 12% |
| Frammenti d'Eco | 8% |
| Cavalcatura, famiglio, ricerche | 7% |
| Compagnia, titoli, Leggenda | 3% |
| Pozioni, piatti, tonici | 5% |

**Regola**: nessun sistema nuovo aggiunge forza permanente. Se un'idea ne porta, deve toglierla a una riga di questa tabella e Daniele deve approvarlo. È così che si tiene fuori l'alchimia e tutto quello che le somiglia.

## 6.2 L'equipaggiamento
**9 posti**: arma, mano secondaria (scudo, faretra o catalizzatore), elmo, armatura, stivali, bracciali, collana, orecchini, cintura. **5 posti solo per l'aspetto**: costume, acconciatura, aspetto arma, mantello, aspetto cavalcatura. Gli aspetti non danno mai statistiche e si possono nascondere.

**Rarità**
<!-- TABELLA:rarita -->
| Rarità | Colore | Statistiche base | Incisioni massime | Alla caduta |
|---|---|---|---|---|
| **Comune** | #E6E6E6 | x1,00 | 2 | 35% ne ha 1 |
| **Fine** | #5FB4FF | x1,05 | 3 | 1-2 |
| **Raro** | #B06CFF | x1,12 | 4 | 2-3 |
| **Leggendario** | #FF9A3C | x1,20 | 5 | 4, una delle quali unica |
<!-- /TABELLA -->

**Serie**: 16, una ogni 5-8 livelli, ognuna con aspetto suo. Arma, armatura ed elmo si riconoscono da lontano: chi incontri capisce quanto sei avanti.
<!-- TABELLA:serie -->
| Livello | Serie | Come si riconosce | Materiale per potenziarla |
|---|---|---|---|
| 1 | **del Viandante** | tela grezza, cuoio chiaro, ferro semplice | Zanna di Lupo |
| 5 | **del Borgo** | cuoio tinto, borchie di rame, cuciture rosse | Zanna di Lupo |
| 10 | **del Cacciatore** | pelliccia sulle spalle, denti intrecciati, ferro brunito | Zanna di Lupo |
| 15 | **dei Predoni** | cuoio nero, fibbie storte, bende rosse | Fibbia di Ferro Nero |
| 20 | **dei Tumuli** | bronzo antico con verderame, ossa incise | Fibbia di Ferro Nero |
| 26 | **delle Braci** | ferro scuro con crepe color brace, orli bruciati | Fibbia di Ferro Nero |
| 32 | **della Capitale** | Solenne: bianco, oro e cremisi. Umbrar: ardesia, viola e argento | Insegna Strappata |
| 38 | **del Confine** | piastre segnate dalla guerra, stemma del regno sul petto | Corno Intagliato |
| 45 | **di Sale** | lino bianco indurito, metallo chiaro, cristalli di sale | Carapace Vetroso |
| 52 | **di Vetro Nero** | ossidiana lucida e filo d'oro | Carapace Vetroso |
| 60 | **di Brina** | acciaio azzurro, pelliccia bianca, ghiaccio che non si scioglie | Pelo di Brina |
| 68 | **della Fornace** | basalto e rame rovente, giunture che brillano | Scoria Ardente |
| 75 | **dei Sussurri** | legno vivo, bronzo scuro, muschio, fili di luce verde | Linfa Nera |
| 82 | **di Selva Cremisi** | lacca rossa, foglie incise, corde intrecciate | Artiglio Cremisi |
| 90 | **Imperiale** | oro antico, avorio, meccanismi visibili | Ingranaggio Imperiale |
| 95 | **dell'Eclisse** | metà dorata e metà viola, un anello di luce che ruota sulla schiena | Ingranaggio Imperiale |
<!-- /TABELLA -->

- **Insieme**: 3 pezzi della stessa serie danno un piccolo bonus (+3% vita), 5 pezzi un effetto visibile leggero (+3% attacco). Dentro il 35% del budget.
- **Rari della Cripta** (livello 20): Lama del Re Sepolto, Spadone Ossidiano, Zanne della Cripta, Arco dei Tumuli, Scettro del Re Sepolto, Corazza Ossidiana, Corona Spezzata. Ogni dungeon ha i suoi rari con un aspetto unico.
- **Leggendari**: uno per tipo di arma e armatura ogni 25 livelli circa, con un'Incisione unica (esempio: "ogni quinta schivata lascia un'ombra che colpisce"). Servono pezzi da più attività e una missione propria.

## 6.3 Inventario
- 4 pagine da 5 x 9 caselle. Gli oggetti occupano spazio vero (spada 1x3, armatura 2x2): è una firma del genere e piace, ma c'è **Ordina** con un tocco e la borsa a parte per missioni e materiali (non occupano spazio).
- Scheda dell'oggetto con confronto automatico: verde meglio, rosso peggio, frase riassuntiva ("+6% attacco, -2% critico").
- Blocco con lucchetto per non vendere o potenziare per errore. **Non protegge** dall'oggetto perso quando ti batte un giocatore: per quello c'è il **Taschino Cucito**, 6 caselle sicure nella borsa (docs/11.6). Riacquisto dai PNG degli ultimi 20 oggetti venduti. **Vendi in blocco**: un tocco vende tutti gli oggetti comuni non bloccati, dopo aver mostrato l'elenco e il totale.
- **Livello e classe**: ogni oggetto ha un livello scritto sulla scheda e si indossa solo da quel livello in su; le armi e le armature sono della loro classe, i gioielli di tutti.
- **Dividere una pila**: tenendo premuto (o con Maiusc) si sceglie quanti pezzi separare.
- **Gettare a terra**: si trascina l'oggetto fuori dalla borsa e si conferma. Chiunque può raccoglierlo; gli oggetti bloccati non si gettano.
- **Codice del magazzino**: chi vuole ne mette uno; dopo un accesso da un dispositivo nuovo viene chiesto.
- **Magazzino**: 3 pagine gratis per account, altre 3 in Aurei. Mai a pagamento.
- Oggetti legati: solo quelli della storia. Tutto il resto si può scambiare, è la vita del mercato.

## 6.4 Il Fabbro: da +0 a +9
**Deciso da Daniele: se fallisce, l'oggetto scende di un grado. Non si rompe mai.**

<!-- TABELLA:potenziamento -->
| Passo | Riuscita | Aurei (oggetto fino al livello 15) | Materiali della zona | Schegge Mistiche | Cuore di Pietra | Statistiche dell'oggetto dopo |
|---|---|---|---|---|---|---|
| +0 → +1 | 100% | 300 | 1 | - | - | x1,05 |
| +1 → +2 | 95% | 600 | 1 | - | - | x1,10 |
| +2 → +3 | 90% | 1.000 | 2 | - | - | x1,16 |
| +3 → +4 | 80% | 3.000 | 2 | - | - | x1,23 |
| +4 → +5 | 70% | 7.000 | 3 | - | - | x1,31 |
| +5 → +6 | 60% | 15.000 | 3 | 1 | - | x1,40 |
| +6 → +7 | 45% | 30.000 | 4 | 1 | - | x1,52 |
| +7 → +8 | 35% | 45.000 | 5 | 2 | - | x1,66 |
| +8 → +9 | 25% | 75.000 | 6 | 3 | 1 | x1,85 |
<!-- /TABELLA -->

- **Cuore di Pietra**: per il +9 deve venire da una Pietra o da un boss di livello pari o superiore all'oggetto. I pezzi delle mappe aperte non aspettano un Cuore che non esiste ancora: basta il più alto che si trova. Oggi vuol dire le Braci (livello 26) con un Cuore di livello 25, finché una mappa nuova non ne dà di più (Daniele, 30/12/2026).
- **Costo per oggetti più alti**: Aurei x (livello oggetto / 15)², mai sotto il prezzo base.
- **Ardore della Forgia**: dal +6 in su, ogni fallimento di fila aggiunge +3% al tentativo dopo, fino a +15%. Si azzera quando riesce. Si vede: la forgia diventa più calda, il Fabbro si entusiasma.
- **Aiuti** (solo dal gioco): Sigillo del Fabbro (se fallisce non scende), Polvere di Brace (+10%), Fabbro della Spira (+10%, un tentativo a visita), Forgia della Compagnia (+5%). Insieme non superano mai il 90%.
- **Quanto costa davvero** (40.000 prove simulate): +5 in 7 tentativi circa, +7 in 16, +8 in 29, +9 in 68. Metà dei giocatori fa il +9 entro 43 tentativi, uno su dieci ne ha bisogno di più di 149. In tempo di gioco al livello 99: circa 2 ore di Aurei per un pezzo a +7, 14-15 ore per un +9.
- **Il gesto** (Daniele, 24/12/2026): si trascina l'oggetto dalla borsa e **lo si lascia sul Fabbro**, sulla persona nella scena. Si apre la finestra con riuscita e costo già scritti. Parlargli e scegliere il pezzo resta possibile, soprattutto sul telefono.
- **Il rito**: il Fabbro prende l'oggetto, la camera si avvicina, tre martellate, un attimo di silenzio, poi luce o fumo. 3 secondi in tutto, si può accelerare. A +8 e +9 l'annuncio compare nella chat della mappa.

**Aspetto**
| Grado | Che cosa si vede |
|---|---|
| +7 | bagliore leggero sull'arma e poche scintille |
| +8 | energia che scorre sulla lama, riflessi sull'armatura |
| +9 | aura pulsante nel colore del regno, fiammelle che salgono, cerchio di rune a terra; l'armatura prende la forma "incandescente" della bozza di Daniele (spalle con spuntoni di luce, orli che bruciano) |

L'aura non copre mai il volto e il corpo: bordo luminoso, centro trasparente. Si può abbassare per sé e per gli altri.

**Risveglio** (oggetti di livello 90 e oltre a +9): tre gradi, +6% l'uno, materiali dal raid settimanale, riesce sempre. Impegno di gruppo, nessun azzardo.

**Passaggio di mano**: quando trovi un'arma della serie dopo, il Fabbro può trasferire il potenziamento a -2 gradi (da +9 a +7) pagando in Aurei. Nessuno butta via il lavoro fatto.

## 6.5 Le Incisioni
Bonus casuali, da 1 a 5 per oggetto secondo la rarità. Mai due uguali sullo stesso pezzo.

<!-- TABELLA:incisioni -->
| Pezzo | Incisioni possibili (valore massimo al livello 99) |
|---|---|
| **Arma** | attacco +10%, critico +8%, perforazione +6%, danno abilità +8%, velocità abilità +10%, furto vita +4%, forte contro una famiglia +15% |
| **Mano secondaria** | difesa +8%, blocco +10%, danni da giocatori -6%, vita +600, resistenza ai controlli +15% |
| **Elmo** | vita +800, rigenerazione vita +20%, resistenza a un elemento +10%, velocità d'attacco +6%, forte contro una famiglia +8% |
| **Armatura** | vita +1.200, difesa +8%, danni da giocatori -8%, resistenza a un elemento +12%, riflesso +5% |
| **Stivali** | corsa +10%, schivata +6%, vita +500, mana +400, durata rallentamenti -20% |
| **Bracciali** | attacco +5%, critico +5%, danno abilità +5%, vita +500, forte contro una famiglia +8% |
| **Collana** | attacco +5%, danno critico +15%, mana +500, resistenza ai controlli +10%, aurei trovati +8% |
| **Orecchini** | corsa +6%, critico +6%, rigenerazione mana +20%, oggetti trovati +6%, forte contro una famiglia +8% |
| **Cintura** | vita +500, difesa +5%, resistenza a un elemento +10%, effetto pozioni +10%, tasche in più +4 |
<!-- /TABELLA -->

- **Valore**: al livello dell'oggetto vale massimo x (0,25 + 0,75 x livello/99). I rari escono tra il 45% e il 100% del massimo.
- **Pergamena dell'Incisione**: aggiunge una riga (60%, se fallisce si perde solo la pergamena). Dai mostri dal 15, dungeon, élite.
- **Pergamena del Rinnovo**: rifà tutte le righe. **Vedi il risultato e scegli** se tenere quelle vecchie o le nuove.
- **Cera del Sigillo**: blocca una riga durante il Rinnovo (due al massimo, la seconda costa 3 cere).
- **Protezione**: ogni 30 Rinnovi sullo stesso oggetto scegli tu una delle righe tra quelle possibili, a valore medio.
- **Tetti del personaggio**: attacco 35%, critico 45%, velocità d'attacco 50%, corsa 45%, danni da giocatori -25%, danni dai boss -30%. Scritti nella scheda personaggio: chi li raggiunge lo vede.

## 6.6 I Frammenti d'Eco
Pietre da incastonare nelle caselle: 1 fino al livello 24, 2 dal 25, 3 dal 55 (arma, mano secondaria, armatura).

<!-- TABELLA:frammenti -->
| Dove | Frammento | I | II | III | IV | V |
|---|---|---|---|---|---|---|
| Arma, mano secondaria | Eco della Furia (critico %) | 1 | 2 | 3 | 4,5 | 6 |
| Arma, mano secondaria | Eco della Punta (perforazione %) | 1 | 2 | 3 | 4 | 5 |
| Arma, mano secondaria | Eco del Cacciatore (contro i mostri %) | 2 | 3,5 | 5 | 7 | 9 |
| Arma, mano secondaria | Eco del Rivale (contro i giocatori %) | 1 | 2 | 3 | 4 | 5 |
| Arma, mano secondaria | Eco del Lampo (ricarica abilità -%) | 1,5 | 3 | 4,5 | 6 | 8 |
| Armatura | Eco della Quercia (vita) | 80 | 160 | 280 | 430 | 600 |
| Armatura | Eco del Fiume (mana) | 50 | 100 | 170 | 260 | 360 |
| Armatura | Eco del Muro (difesa %) | 1,5 | 2,5 | 4 | 5,5 | 7 |
| Armatura | Eco del Passo (corsa %) | 2 | 3 | 4 | 5 | 6 |
| Armatura | Eco dello Specchio (riflesso %) | 1 | 1,5 | 2 | 3 | 4 |
<!-- /TABELLA -->

- Inserimento 75%. Se fallisce si perde il frammento e la casella si incrina: il Fabbro la ripara in Aurei.
- **Tre uguali fanno sempre quello del grado dopo.** Si estraggono quando si vuole, tornano interi.
- **Polvere d'Eco** (dalla Fenditura, docs/09): si scambia dal Saggio con un frammento a scelta. Prezzo fisso e scritto, nessuna scadenza, nessun limite al giorno.
- **Non è alchimia**: niente scadenza, niente raccolta quotidiana, niente purezza casuale, niente set. Se qualcuno propone di aggiungerli, la risposta è no.

## 6.7 Pozioni e consumabili
Pozione Rossa (22% della vita tipica in 3 s) e Blu (30% del mana), attesa 8 s, quattro taglie. Tonici, infusi e piatti: uno per tipo alla volta. Nei duelli e nelle arene pozioni vietate o uguali per tutti. Portata massima 200 per tipo.

**Corno del Branco**: soffiandolo, i mostri vicini vengono tutti verso di te. Serve a radunare senza girare la radura. Si trova giocando, mai con soldi veri. Raggio e attesa: proposta in `docs/35`.

**Protezioni per quando si muore** (approvate da Daniele il 25/12/2026, regole in docs/11.6): Lacrima dell'Eco (esperienza), Anello del Giuramento (oggetti), Sale dell'Espiazione (Fama), Mantello del Viandante Senza Nome (nasconde il titolo). L'Anello e il Mantello hanno un posto tutto loro nella finestra del personaggio, `anello` e `mantello`: non si potenziano, non portano Incisioni e non danno forza.

## 6.8 Quando è fatto
- 100.000 potenziamenti simulati dal server danno le percentuali della tabella entro lo 0,5%.
- Ogni oggetto si vede addosso, con il suo aspetto, in meno di mezzo secondo da quando lo indossi, anche agli altri giocatori.
- Nessun oggetto si può duplicare: prova con disconnessione nel mezzo di scambio, potenziamento, deposito e raccolta.
